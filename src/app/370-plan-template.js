  /* ================= v2.30: the plan drawing on the company template =================
     The template is company property: it is not inside the app. The admin puts the prepared template (the "seed", made once
     from the AutoCAD template by tools/dxf-seed) on Google Drive and its link in Administration; each phone downloads it
     once (the Android app), or loads the file (Load template file). It is kept on the phone. dxftpl.js fills a copy. */
  const SEED_KEY = '~dxfseed';
  /** v2.32: the Drive id of the admin's template: from the company list, else the one the online sheet names. */
  const seedId = () => (S.cloud && S.team && S.team.src && S.cloud.src === S.team.src.url && S.cloud.dxfSeed) || driveId(pol().dxfSeed || '') || ''; // ((stage 11, templates) the online sheet's first, as the CEF template's: sheet v2.43.7 names the newest published one (its Settings row); else the list's link)
  const viaSheet = () => !!(S.team && S.team.src && S.team.src.url);
  const seedStale = () => { const i = S.dxfSeed, id = seedId(); return !!(i && id && (i.from !== 'drive' || (i.id && i.id !== id))); }; // ((stage 11, templates) a template loaded from a file on this phone counts as older than the one the admin shares: users have no template of their own)
  let seedBusy = null; // the background download, while it runs
  // v2.31: the company template is the default as soon as the admin shares one (or one is on the phone); Simple only when chosen
  const dxfMode = () => (S.exp.dxfMode === 'simple' || (S.exp.dxfMode !== 'tpl' && !S.dxfSeed && !seedId() && !tplTestFor('geo') && !projTpl(S.project)) ? 'simple' : 'tpl'); // ((stage 11, templates) or the testing template on this admin phone)
  function seedOk(text) { return typeof text === 'string' && /\bSECTION\b/.test(text.slice(0, 4000)) && /@@\w+@@/.test(text) && /\nGEO\r?\n/.test(text); }
  async function storeSeed(text, name, from, id, info) { // ((stage 11, templates) info: the online sheet's answer (who published it, when, its client); info.look: its look, else read from it)
    if (!seedOk(text)) throw new Error('This is not the prepared G-eSAA plan template (no @@ fields or no GEO sheet). Use the seed made from your AutoCAD template, e.g. G-eSAA_seed….dxf, not the template itself.');
    const look = info && info.look !== undefined ? info.look : await tplLookOfText(text); // ((stage 11, templates) a template made from a client's file carries its look: the plan follows it, as on the testing one)
    await dbPut('packs', { k: SEED_KEY, text });
    S.dxfSeed = { name: String(name || 'template.dxf').slice(0, 80), size: text.length, at: new Date().toISOString(), from: from || 'file', id: from === 'drive' ? id || seedId() : '', ...tplPubInfo(info), ...(look ? { look } : {}) };
    if (S.exp.dxfMode !== 'simple') S.exp.dxfMode = 'tpl'; persist();
    LOG.info('dxf.seed', { kb: Math.round(text.length / 1024), from }); renderDxfTpl(); try { renderAdmTpl(); } catch (e) { /* not shown */ }
    try { if (drw && drw.noPlan && !$('drawing').hidden) drwPhSoon(0, 'tpl'); } catch (e) { /* not open */ } // ((beta 7.50, shares shown) the Drawing was showing the simple drawing for want of it: its plan now)
    toast('Plan template ready ✓', 3000);
  }
  /* ================= (beta 7.57, matching shares) The plan template travels with the project =================
     The owner: a shared project's plans look on the other phone as on the sender's, and "templates are meant to be shared with all app users, so always
     include it, including in shares to another company". A whole project (Share, a whole project through the team mailbox, a backup) carries the
     template its plans are made on, once per file (tpl/<hash>.dxf; each project's points.json names it: tpl { name, hash, size, client, logo }), and
     the company logo its plans show (tpl/logo-<hash>.png). On the other phone that project's plans are made on it (pmeta(proj).tplUse; kept in packs
     under '~tplshare:<hash>', one copy per template whatever the number of projects), while the phone's own template (S.dxfSeed, '~dxfseed') stays as
     it is for its other projects, as the Plan style that came with a project does. The same template as the phone's own (the same hash): no second
     copy. Kept until no project uses it (tplSweep). Not in a KMZ's G-eSAA data: a KMZ also goes to people who do not use the app. */
  const TPLS_PRE = '~tplshare:', LOGOS_PRE = '~logoshare:', CEFS_PRE = '~ceftplshare:', tplFile = (h) => String(h).replace(/[^0-9A-Za-z]+/g, '-'), tplHashOk = (h) => typeof h === 'string' && /^\d{1,9}:[0-9a-z]{1,8}:[0-9a-z]{1,8}$/.test(h);
  /** The template that came with a project ({ hash, name, size, look, client, from, at }), or null: this phone's own. */
  const projTpl = (proj) => { const m = proj && S.meta && S.meta[proj] ? rhRealOf(proj) || S.meta[proj] : null, t = m && m.tplUse; return t && typeof t === 'object' && tplHashOk(t.hash) ? t : null; };
  let tplHashC = null;
  /** This phone's own template's hash ('' with none), worked out once per template. */
  async function tplHashHere() {
    const i = S.dxfSeed; if (!i) return ''; const k = `${i.at}|${i.name}|${i.size}`; if (tplHashC && tplHashC.k === k) return tplHashC.h;
    const r = await dbGet('packs', SEED_KEY).catch(() => null), h = r && typeof r.text === 'string' ? strHash(r.text) : ''; tplHashC = { k, h }; return h;
  }
  /** The plan template the plans are made on (for every caller: the Drawing's preview, the exports, the worker jobs): (stage 11, templates) the testing
      template on this admin phone while Use the testing templates is on; ((beta 7.57, matching shares) else the one that came with the project;) else the
      company template (the published one). */
  async function seedText(proj) {
    if (tplTestFor('geo')) { const t = await tplTestText('geo'); if (t) return t; }
    const P = projTpl(proj); if (P) { const r = await dbGet('packs', TPLS_PRE + P.hash).catch(() => null); if (r && typeof r.text === 'string' && r.text) return r.text; } // (not on the phone any more: this phone's own)
    const r = await dbGet('packs', SEED_KEY).catch(() => null); return r && r.text;
  }
  /** ((beta 7.57, the Dec 14 scan, E17) The company CEF template that came with a project ({ hash, name, client, from } or { generic: true }: from another
      company whose CEF plans are on the generic one), or null: this phone's own. */
  const projCefTpl = (proj) => { const m = proj && S.meta && S.meta[proj] ? rhRealOf(proj) || S.meta[proj] : null, t = m && m.cefTplUse; return t && typeof t === 'object' && (t.generic === true || tplHashOk(t.hash)) ? t : null; };
  let cefHashC = null;
  /** This phone's own company CEF template's hash ('' with none), worked out once per template. */
  async function cefHashHere() {
    const i = S.cefSeed; if (!i) return ''; const k = `${i.at}|${i.name}|${i.size}`; if (cefHashC && cefHashC.k === k) return cefHashC.h;
    const t = await cefSeedText(), h = t ? strHash(t) : ''; cefHashC = { k, h }; return h;
  }
  /** The company CEF template a project's CEF plans are printed on, as a share carries it ({ name, text, client, hash }), or null (the generic one):
      the testing one on this admin phone while it is on, else the one that came with the project, else this phone's own. Never fetched here. */
  async function cefTplOut(proj) {
    const tt = tplTestFor('cef'); if (tt) { const x = await tplTestText('cef'); if (x) return { name: String(tt.name || 'CEF template.dxf').slice(0, 80), text: x, client: tt.client || '', hash: strHash(x) }; }
    const P = projCefTpl(proj); if (P && P.generic) return null;
    if (P) { const r = await dbGet('packs', CEFS_PRE + P.hash).catch(() => null); if (r && typeof r.text === 'string' && r.text) return { name: String(P.name || r.name || 'CEF template.dxf').slice(0, 80), text: r.text, client: P.client || '', hash: P.hash }; }
    const t = await cefSeedText(); return t ? { name: String((S.cefSeed && S.cefSeed.name) || 'Company CEF template').slice(0, 80), text: t, client: (S.cefSeed && S.cefSeed.client) || '', hash: strHash(t) } : null;
  }
  /** (beta 7.85, the owner, 29 Dec 2026, on a cover that named the contractor of the project: "the Contractor logo where it is export must be accounted even though originally this is not for that that contractor. it is always the rule that
      whoever exported the files, that contractor logo will be use") Who exports: this device's company, on every sheet the app makes (the cover, the plans, the CEF plan, the splicing), whatever company the project names or came from: its logo,
      or its name where it has no logo. This device without a logo, and one of the same company came with the project: that one. (Before: the logo that came with the project (7.57), none where the project named another company (7.77).) */
  const expCo = (m) => (S.user && S.user.company) || (m && m.contractor) || '';
  async function logoFor(proj) {
    const mine = await logoGet(); if (mine) return mine; const m = proj && S.meta && S.meta[proj] ? rhRealOf(proj) || S.meta[proj] : null, U = m && m.logoUse, co = normCo((S.user && S.user.company) || '');
    if (!co || !U || !tplHashOk(U.hash)) return null; const r = await dbGet('packs', LOGOS_PRE + U.hash).catch(() => null); return r && r.data && normCo(r.co || '') === co ? r : null;
  }
  /** What goes with a whole project: the template its plans are made on and their logo. { tpl: (points.json's) | null, files: [{ name, data }] } (pre: the
      folder in the file; seen: what the file already has). */
  async function tplOut(proj, pre, seen) {
    const out = { tpl: null, files: [] };
    try {
      const T = {}, text = await seedText(proj).catch(() => null);
      if (typeof text === 'string' && seedOk(text)) {
        const I = tplTestFor('geo') || projTpl(proj) || S.dxfSeed || {}, hash = strHash(text), fn = `${pre}tpl/${tplFile(hash)}.dxf`;
        Object.assign(T, { name: String(I.name || 'template.dxf').slice(0, 80), hash, size: text.length, ...(I.client ? { client: String(I.client).slice(0, 80) } : {}) });
        if (!seen.has(fn)) { seen.add(fn); out.files.push({ name: fn, data: new TextEncoder().encode(text) }); }
      }
      const lg = await logoFor(proj).catch(() => null);
      if (lg && lg.data) { const lh = strHash(lg.data), ext = lg.type === 'image/png' ? 'png' : 'jpg', ln = `${pre}tpl/logo-${tplFile(lh)}.${ext}`;
        T.logo = { hash: lh, type: lg.type || 'image/png', px: lg.px, py: lg.py, co: String(lg.co || '').slice(0, 120) };
        if (!seen.has(ln)) { seen.add(ln); out.files.push({ name: ln, data: b64ToBytes(lg.data) }); } }
      // ((beta 7.57, the Dec 14 scan, E17) the company CEF template its CEF plans are printed on: with it, once per file, by its hash, as the plan template)
      const ct = await cefTplOut(proj).catch(() => null);
      if (ct) { const cn = `${pre}tpl/cef-${tplFile(ct.hash)}.dxf`; T.cef = { name: ct.name, hash: ct.hash, size: ct.text.length, ...(ct.client ? { client: String(ct.client).slice(0, 80) } : {}) };
        if (!seen.has(cn)) { seen.add(cn); out.files.push({ name: cn, data: new TextEncoder().encode(ct.text) }); } }
      if (S.user && S.user.company) T.co = String(S.user.company).slice(0, 120); // ((beta 7.57, C13, E17) the sender's company: with no logo, or on the generic CEF template, another company's phone prints none / the generic one too, not its own
      if (Object.keys(T).length) out.tpl = T;
    } catch (e) { LOG.warn('tpl.share.out', errInfo(e)); }
    return out;
  }
  /** The template and logo that came with a project (T: its points.json's tpl; who: its sender) kept for it on this phone; none in the file, or the same
      as this phone's own: this phone's own. Returns { tpl, logo } (what was kept for it). */
  async function tplTake(z, pre, proj, T, who) {
    const out = { tpl: false, logo: false, cef: false }; if (!S.meta || !S.meta[proj]) return out;
    const m = { ...S.meta[proj] }; delete m.tplUse; delete m.logoUse; delete m.cefTplUse;
    try {
      if (T && typeof T === 'object' && tplHashOk(T.hash) && T.hash !== await tplHashHere()) {
        let have = await dbGet('packs', TPLS_PRE + T.hash).catch(() => null);
        if (!have || typeof have.text !== 'string' || !have.text) {
          const raw = await z.get(`${pre}tpl/${tplFile(T.hash)}.dxf`), text = raw ? new TextDecoder().decode(raw) : '';
          if (text && seedOk(text) && strHash(text) === T.hash) { have = { k: TPLS_PRE + T.hash, text, name: String(T.name || 'template.dxf').slice(0, 80), look: await tplLookOfText(text), at: new Date().toISOString() }; await dbPut('packs', have); }
          else { have = null; LOG.warn('tpl.share.take', { why: text ? 'not the template named' : 'not in the file' }); }
        }
        if (have) { m.tplUse = { hash: T.hash, name: String(T.name || have.name || 'template.dxf').slice(0, 80), size: have.text.length, ...(have.look ? { look: have.look } : {}), ...(T.client ? { client: String(T.client).slice(0, 80) } : {}), ...(who ? { from: String(who).slice(0, 80) } : {}), at: new Date().toISOString() }; out.tpl = true; }
      }
      const G = T && typeof T === 'object' ? T.logo : null;
      if (G && typeof G === 'object' && tplHashOk(G.hash)) {
        const mine = await logoGet().catch(() => null);
        if (!mine || strHash(mine.data) !== G.hash) {
          let have = await dbGet('packs', LOGOS_PRE + G.hash).catch(() => null);
          if (!have || !have.data) {
            const type = G.type === 'image/png' ? 'image/png' : 'image/jpeg', raw = await z.get(`${pre}tpl/logo-${tplFile(G.hash)}.${type === 'image/png' ? 'png' : 'jpg'}`);
            let data = ''; if (raw && raw.length && raw.length < 3e6) { let x = ''; for (let i = 0; i < raw.length; i += 32768) x += String.fromCharCode(...raw.subarray(i, i + 32768)); data = btoa(x); }
            if (data && strHash(data) === G.hash) { have = { k: LOGOS_PRE + G.hash, type, data, px: +G.px || 0, py: +G.py || 0, co: String(G.co || '').slice(0, 120), at: new Date().toISOString() }; await dbPut('packs', have); } else have = null;
          }
          if (have) { m.logoUse = { hash: G.hash }; out.logo = true; }
        }
      } else if (T && typeof T === 'object' && T.co && normCo(String(T.co)) !== normCo((S.user && S.user.company) || '')) m.logoUse = { none: true }; // ((beta 7.57, C13) another company's plan with no logo: printed with none
      // ((beta 7.57, the Dec 14 scan, E17) the company CEF template its CEF plans were printed on: kept once by its hash, used for this project only)
      { const u = await cefTplIn(z, pre, T, who); if (u) { m.cefTplUse = u; if (!u.generic) out.cef = true; } } // ((beta 7.61, G) its own function: cefTplOnly takes it alone
    } catch (e) { LOG.warn('tpl.share.take', errInfo(e)); }
    S.meta[proj] = m; persist(); await tplSweep();
    if (out.tpl || out.logo || out.cef) LOG.info('tpl.share.kept', out);
    return out;
  }
  /** (beta 7.57, E17; its own function in beta 7.61, G) The CEF template a file's CEF plans were printed on: what the project's cefTplUse becomes
      ({ hash, name, … } kept once by its hash; { generic: true }: another company's plans on the generic template), null: none (this phone's). */
  async function cefTplIn(z, pre, T, who) {
    const CT = T && typeof T === 'object' ? T.cef : null;
    if (CT && typeof CT === 'object' && tplHashOk(CT.hash)) {
      if (CT.hash === await cefHashHere()) return null;
      let have = await dbGet('packs', CEFS_PRE + CT.hash).catch(() => null);
      if (!have || typeof have.text !== 'string' || !have.text) {
        const raw = await z.get(`${pre}tpl/cef-${tplFile(CT.hash)}.dxf`), text = raw ? new TextDecoder().decode(raw) : '';
        if (text && strHash(text) === CT.hash) { have = { k: CEFS_PRE + CT.hash, text, name: String(CT.name || 'CEF template.dxf').slice(0, 80), look: await tplLookOfText(text).catch(() => null), at: new Date().toISOString() }; await dbPut('packs', have); }
        else { have = null; LOG.warn('tpl.share.take', { cef: true, why: text ? 'not the template named' : 'not in the file' }); }
      }
      return have ? { hash: CT.hash, name: String(CT.name || have.name || 'CEF template.dxf').slice(0, 80), ...(CT.client ? { client: String(CT.client).slice(0, 80) } : {}), ...(who ? { from: String(who).slice(0, 80) } : {}), at: new Date().toISOString() } : null;
    }
    if (T && typeof T === 'object' && T.co && normCo(String(T.co)) !== normCo((S.user && S.user.company) || '')) return { generic: true }; // (another company's CEF plans on the generic template: printed on it here too)
    return null;
  }
  /** The templates and logos that came with projects and that no project uses any more: taken off the phone. */
  async function tplSweep() {
    try {
      const used = new Set(), see = (m) => { if (m && m.tplUse && m.tplUse.hash) used.add(TPLS_PRE + m.tplUse.hash); if (m && m.logoUse && m.logoUse.hash) used.add(LOGOS_PRE + m.logoUse.hash); if (m && m.cefTplUse && m.cefTplUse.hash) used.add(CEFS_PRE + m.cefTplUse.hash); };
      Object.values(S.meta || {}).forEach(see); if (S.repl) see(S.repl.use); if (rhV && rhV.real) see(rhV.real);
      for (const k of await dbKeys('packs')) { const s = String(k); if ((s.startsWith(TPLS_PRE) || s.startsWith(LOGOS_PRE) || s.startsWith(CEFS_PRE)) && !used.has(s)) await dbDel('packs', s).catch(() => {}); }
    } catch (e) { LOG.warn('tpl.share.sweep', errInfo(e)); }
  }
  /* v2.32: the card in plain words: a tick when the template is on the phone, "Getting…" while it downloads by itself */
  function renderDxfTpl() {
    const tpl = dxfMode() === 'tpl', info = S.dxfSeed, id = seedId(), stale = seedStale();
    $('dxfMode').value = tpl ? 'tpl' : 'simple'; $('dxfTplBox').hidden = !tpl;
    $('dxfDescTpl').hidden = !tpl; $('dxfDescSimple').hidden = tpl;
    ['dxfPhotos', 'dxfPhotoW', 'setSym'].forEach((k) => { const el = $(k); const row = el && (el.closest('.opt2') || el.closest('label')); if (row) row.hidden = tpl; });
    const tt = tplTestFor('geo'), PT = tt ? null : projTpl(S.project); // ((stage 11, templates) the testing template, said first) ((beta 7.57, matching shares) then the one that came with the open project)
    const el = $('dxfTplInfo'); el.classList.toggle('ok', !!PT || (!!info && !stale && !seedBusy));
    el.textContent = PT ? `✓ “${S.project}” came with its plan template (${PT.name}${PT.from ? `, from ${PT.from}` : ''}): its plans are made on it. This ${DEV}’s own template stays for your other projects.` : tt ? `${TPL_TEST_SAY}: this ${DEV}'s plans are made on ${tt.name} and say TEST in their file names (Admin settings › Company look › Plan templates).` : seedBusy ? 'Getting the plan template from your admin…'
      : info ? `✓ Plan template ready on this ${DEV} (${info.name})${stale ? ' — your admin has shared a newer one: tap Update' : ''}. Export → Plan drawing uses it.`
        : id ? `Your admin has shared the plan template. Tap Get the template (once: it stays on this ${DEV}), or just make the plan drawing (Export → Plan drawing).`
          : 'No plan template yet. Ask your admin to share it, or load the template file they sent you.';
    $('dxfTplGet').hidden = !id || (!!info && !stale); $('dxfTplGet').disabled = !!seedBusy;
    $('dxfTplGet').textContent = stale ? 'Update the template' : 'Get the template';
    $('dxfTplGet').classList.toggle('primary', true);
    $('dxfTplLoad').textContent = info ? 'Use another template file…' : 'Load template file…';
    $('dxfTplLoad').classList.toggle('link', !!id); // with an admin link, loading a file by hand is the exception
    $('dxfTplLoad').hidden = !!id; // v2.41: the admin's template only ((stage 11, templates) Administration's "Users may load a plan template file of their own" is gone: a list that still has it on is ignored)
    $('dxfTplBox').querySelector('.dxflogo').hidden = !tpl; if (tpl) renderLogo(); // v2.34
    renderDxfMarks(); // v2.40 (v2.42.28: the card in both kinds of DXF)
    if (!$('drwStyle').hidden) renderPlanSet(); // (beta 6.7, UX step 4: Plan style)
    dxfOutRender(); // beta 6.7 (UX step 3 fixes): You get follows What to make (the AutoCAD ZIP or the One PDF)
    rhXRender(); // ((beta 7.24, RTA strategy) Both plans: one PDF or each its own)
    exShRender(); // ((stage 29) Sheets for the existing cable: this project's, when it has one)
  }
  $('dxfMode').addEventListener('change', () => { S.exp.dxfMode = $('dxfMode').value; persist(); renderDxfTpl(); });
  /* v2.40: which points of the plan get their photo or number. v2.41: by group: the electric poles together (concrete, wood, steel),
     each other pole type on its own (Globe, Bayantel, PLDT and any type added by the admin or on this phone), and the other points
     by element (ODC, ODF, site, handhole, manhole, service box); a NAP or closure pin is drawn on its pole and has none. The choice
     is kept per project (an RTA plan for one owner's poles), and set on the Drawing screen. */
  const ELEC_TYPES = new Set(['CC', 'WP', 'SP']);
  const MARK_ELS = ['ODC', 'ODF', 'Site', 'Handhole', 'Manhole', 'Service box'];
  const MARK_EL_NAME = { ODC: 'ODC', ODF: 'ODF', Site: 'Sites (tower, OLT)', Handhole: 'Handholes', Manhole: 'Manholes', 'Service box': 'Service boxes' };
  /** A point's group for its photo or number. v2.42.15: a pole by its owner, as the project management table counts them (RTA
      local coop, Converge, PLDT / other): a proposed or new pole is Globe's (GT); an existing pole goes by its owner (BOQ) when one is
      set (the power company: electric; PLDT, Converge, Globe…: that owner), else by its type (concrete, wood, steel: electric). Before,
      a concrete pole owned by PLDT or Converge, and a proposed pole, were counted as electric poles. */
  const ownKey = (own) => { const o = String(own || '').trim(); if (!o) return ''; if (/electric|coop|power/i.test(o)) return 'ELEC'; if (/globe|bayan/i.test(o)) return 'GT'; /* (beta 6.7: Bayantel is Globe's) */
    const u = o.toUpperCase().replace(/[^A-Z0-9]+/g, ''), t = poleTypes().find((x) => x.n.toUpperCase().replace(/[^A-Z0-9]+/g, '') === u || x.p === u); return t ? (ELEC_TYPES.has(t.p) ? 'ELEC' : t.p) : u.slice(0, 20); };
  function markKey(p) {
    const el = elemOf(p);
    if (el === 'Pole') {
      if (p.status === 'Proposed' || p.status === 'New') return 'GT';
      const t = recPre(p); if (t === 'GT' || t === 'BT') return 'GT'; // (beta 6.7: a Bayantel pole is Globe's own)
      const o = ownKey(p.boq && p.boq.owner); if (o === 'ELEC' && p.boq.ownerName) return `ELEC:${String(p.boq.ownerName).toUpperCase().slice(0, 30)}`; if (o) return o; // v2.42.18: by the coop's name
      return ELEC_TYPES.has(t) ? 'ELEC' : t || '_none';
    }
    return el === 'NAP' || el === 'Closure' || JN[el] ? null : `el:${el}`; // (beta 6.9: a pull-off or cross-over is not a pole: no number, no photo on the plan)
  }
  const ownName = (k) => prefixType(k) || (k.length <= 5 ? k : k.charAt(0) + k.slice(1).toLowerCase()); // PLDT; Converge
  function markName(k) { if (k.startsWith('ELEC:')) return `${k.slice(5)} poles (electric)`; return k === 'ELEC' ? 'Electric poles (the power company\'s)' : k === 'GT' ? 'Globe poles (GT, Bayantel and proposed)' : k === '_none' ? 'Poles with no type' : k.startsWith('el:') ? MARK_EL_NAME[k.slice(3)] || k.slice(3) : `${ownName(k)} poles (${k})`; }
  function markShort(k) { if (k.startsWith('ELEC:')) return k.slice(5); return k === 'ELEC' ? 'electric' : k === 'GT' ? 'Globe' : k === '_none' ? 'no type' : k.startsWith('el:') ? (MARK_EL_NAME[k.slice(3)] || k.slice(3)).replace(/ \(.*\)$/, '') : k; }
  function noMarkOf() { // v2.41: the v2.40 choices still count (CC, WP, SP → electric; Other points → every element)
    const by = S.exp.dxfNoMarkBy || {}, raw = Array.isArray(by[S.project]) ? by[S.project] : [], out = new Set();
    raw.forEach((k) => { if (ELEC_TYPES.has(k)) out.add('ELEC'); else if (k === '_other') MARK_ELS.forEach((e) => out.add(`el:${e}`)); else out.add(k); });
    return out;
  }
  function setNoMark(set) { S.exp.dxfNoMarkBy = { ...(S.exp.dxfNoMarkBy || {}) }; if (set.size) S.exp.dxfNoMarkBy[S.project] = [...set]; else delete S.exp.dxfNoMarkBy[S.project]; persist(); renderDxfMarks(); }
  /* v2.42.14: the drawings of an export, each a row: its points (every point, or groups: electric poles, PLDT, Globe…, sites,
     handholes…) and what goes beside them (photos, numbers, or photos with their numbers); the other points get nothing. One DXF
     each in the ZIP. The Drawing screen shows and edits one of them. (Before: "As set in the Drawing", "Every point · …" and "Only
     … · numbers" ticked in a list, and the Drawing's choice counted only for the first: an "Every point" drawing put photos on
     every pole although the Drawing showed the electric poles only.) */
  const ROW_MODES = ['photo', 'num', 'both'], ROW_MAX = 8;
  const MODE_NAME = { photo: 'Photos (numbers where there is no photo)', num: 'Numbers', both: 'Photos with their numbers' };
  function cleanRows(R) {
    return (Array.isArray(R) ? R : []).filter((r) => r && typeof r === 'object').slice(0, ROW_MAX)
      .map((r) => ({ pts: Array.isArray(r.pts) ? [...new Set(r.pts.map((x) => String(x).slice(0, 40)))].slice(0, 30) : ['*'], mode: ROW_MODES.includes(r.mode) ? r.mode : 'photo' }))
      .map((r) => (r.pts.includes('*') ? { ...r, pts: ['*'] } : r));
  }
  /** The drawings set before v2.42.14, as rows (once): the Drawing's choice, Every point · …, Only … · numbers. */
  function rowsFromSets() {
    const sets = Array.isArray(S.exp.dxfSets) && S.exp.dxfSets.length ? S.exp.dxfSets : ['sel'], out = [];
    const add = (pts, mode) => { if (!out.some((r) => r.mode === mode && r.pts.join('|') === pts.join('|'))) out.push({ pts, mode }); };
    for (const id of sets) {
      if (id === 'sel') { const no = noMarkOf(), { keys } = markGroups(), on = keys.filter((k) => !no.has(k)); add(!no.size || on.length === keys.length ? ['*'] : on, ROW_MODES.includes(S.exp.dxfMarks) ? S.exp.dxfMarks : 'photo'); continue; }
      const m = /^all:(photo|num|both)$/.exec(id); if (m) { add(['*'], m[1]); continue; }
      const g = /^g:(.+):num$/.exec(id); if (g) add([g[1]], 'num');
    }
    return out.length ? out : [{ pts: ['*'], mode: 'photo' }];
  }
  function dxfRows() {
    let R = cleanRows(S.exp.dxfRows);
    if (!R.length) { R = cleanRows(rowsFromSets()); S.exp.dxfRows = R; persist(); }
    return R;
  }
  const setRows = (R) => { S.exp.dxfRows = cleanRows(R); if (!S.exp.dxfRows.length) S.exp.dxfRows = [{ pts: ['*'], mode: 'photo' }]; S.exp.dxfRowSel = Math.min(Math.max(0, S.exp.dxfRowSel | 0), S.exp.dxfRows.length - 1); persist(); };
  const rowIdx = () => Math.min(Math.max(0, S.exp.dxfRowSel | 0), dxfRows().length - 1);
  const curRow = () => dxfRows()[rowIdx()];
  const rowHas = (r, k) => r.pts.includes('*') || r.pts.includes(k) || (k.startsWith('ELEC:') && r.pts.includes('ELEC')); // (v2.42.18: "Electric poles" chosen before: every coop's)
  /** The points of a row (a photo or number beside them) and the groups left out. */
  function rowSel(r, pts) { const ids = pts.filter((p) => { const k = markKey(p); return k && rowHas(r, k); }).map((p) => p.id); return { ids, no: new Set(markGroups(pts).keys.filter((k) => !rowHas(r, k))) }; }
  /** The points that get a photo or number (the drawing shown in the Drawing, or the groups left out given), and the groups left out. */
  function dxfMarkSel(pts, no) { if (!no) return rowSel(curRow(), pts); const ids = pts.filter((p) => { const k = markKey(p); return k && !no.has(k); }).map((p) => p.id); return { ids, no }; }
  function markGroups(pts) { const cnt = new Map(); (pts || projPoints()).forEach((p) => { const k = markKey(p); if (k) cnt.set(k, (cnt.get(k) || 0) + 1); });
    const poleKeys = ['ELEC', ...poleTypes().map((t) => t.p).filter((k) => !ELEC_TYPES.has(k))], owners = [...cnt.keys()].filter((k) => k !== '_none' && !k.startsWith('el:') && !poleKeys.includes(k)).sort(); // (v2.42.15: owners with no pole type, e.g. Converge)
    const named = owners.filter((k) => k.startsWith('ELEC:')); // v2.42.18: the electric poles by coop, after the electric poles with no name
    return { cnt, keys: [...poleKeys.filter((k) => cnt.has(k)), ...named, ...owners.filter((k) => !named.includes(k)), ...['_none'].filter((k) => cnt.has(k)), ...MARK_ELS.map((e) => `el:${e}`).filter((k) => cnt.has(k))] }; }
  const chipName = (k) => (k.startsWith('ELEC:') ? `${k.slice(5)} poles` : k === 'ELEC' ? 'Electric poles' : k === 'GT' ? 'Globe poles' : k === '_none' ? 'Poles with no type' : k.startsWith('el:') ? (MARK_EL_NAME[k.slice(3)] || k.slice(3)).replace(/ \(.*\)$/, '') : `${ownName(k)} poles`);
  /** A row in words: "Photos with their numbers beside the electric poles (120)". */
  function rowText(r, short) {
    const { cnt, keys } = markGroups(), all = r.pts.includes('*'), on = all ? keys : keys.filter((k) => r.pts.includes(k)), n = on.reduce((t, k) => t + cnt.get(k), 0);
    const who = all ? `every pole and point (${n})` : !on.length ? (r.pts.length ? `${r.pts.map(chipName).join(' + ')} (none in this project)` : 'no point') : `${on.map(chipName).join(' + ')} only (${n})`;
    return short ? `${({ photo: 'Photos', num: 'Numbers', both: 'Photos + numbers' })[r.mode]} · ${who}` : `${MODE_NAME[r.mode]} beside ${who}`;
  }
  /** v2.41: the plan's options as one line (the DXF card shows it; they are set on the Drawing screen). v2.42.14: the drawing shown. */
  function planOptsText() { return `Clamp types ${S.exp.dxfClampType !== false ? 'on the plan' : 'off the plan (sizes only)'}; the Drawing shows drawing ${rowIdx() + 1}${dxfRows().length > 1 ? ` of ${dxfRows().length}` : ''}`; }
  /** The file name's part for a row: ALL_PHOTOS, ELECTRIC_POLES_PHOTOS_NUMBERS, PLDT_POLES_NUMBERS, SITES_NUMBERS… */
  function rowTag(r) {
    const md = { photo: 'PHOTOS', num: 'NUMBERS', both: 'PHOTOS_NUMBERS' }[r.mode];
    if (r.pts.includes('*')) return `ALL_${md}`; if (!r.pts.length) return 'NO_MARKS';
    const cl = (x) => String(x).toUpperCase().replace(/[^A-Z0-9]+/g, '');
    const poles = r.pts.filter((k) => !k.startsWith('el:')).map((k) => (k === 'ELEC' ? 'ELECTRIC' : k.startsWith('ELEC:') ? cl(k.slice(5)) : k === '_none' ? 'UNTYPED' : cl(k))), els = r.pts.filter((k) => k.startsWith('el:')).map((k) => cl(k.slice(3)));
    return [poles.length ? `${poles.join('_')}_POLES` : '', els.join('_'), md].filter(Boolean).join('_').slice(0, 60);
  }
  /* ---- v2.42.18: the pole numbers of the RTA, the same in the DXF (beside the points) and in Table · CSV (column no): along the cable
     from the homing, for the whole project or per pole owner (each owner's from 1); kept once given (a point added later takes the next
     number of its group) or given again at each export. Kept in the project: S.meta[project].nums = { mode, keep, project, owner },
     each { id: { n, g } } (g: the group, '*' or the pole owner's). */
  const numCfg = () => { const n = pmeta().nums || {}; return { mode: n.mode === 'owner' ? 'owner' : 'project', keep: n.keep !== false }; };
  function setNumCfg(c) { S.meta = S.meta || {}; const n = pmeta().nums || {}; S.meta[S.project] = { ...pmeta(), nums: { ...n, ...c } }; persist(); }
  /** How far each point is from the homing along the route (a site or an ODF; else the first span's first end). */
  function homeDist(pts, R) {
    const adj = new Map(); R.spans.forEach((s) => { [[s.ia, s.ib], [s.ib, s.ia]].forEach(([a, b]) => (adj.get(a) || adj.set(a, []).get(a)).push([b, s.len])); });
    const hd = new Map(), q0 = pts.filter((p) => ['Site', 'ODF'].includes(elemOf(p)) && adj.has(p.id)).map((p) => p.id);
    if (!q0.length && R.spans.length) q0.push(R.spans[0].ia);
    q0.forEach((id) => hd.set(id, 0));
    for (let it = 0, ch = true; ch && it < pts.length + 2; it++) { ch = false; for (const [a, L] of adj) { const da = hd.get(a); if (da == null) continue; for (const [b, l] of L) if (!(hd.get(b) <= da + l)) { hd.set(b, da + l); ch = true; } } }
    return hd;
  }
  /** The points that get a number, in order: each run of the cable from its end nearer the homing, the runs nearer the homing first (the
      main run, then its branches), then the points off the route in capture order. Not a NAP or closure pin (its pole has the number). */
  function numOrder(pts, R) {
    const want = pts.filter((p) => markKey(p)), ids = new Set(want.map((p) => p.id)), out = [], seen = new Set(), pp = new Map(), take = (id) => { if (ids.has(id) && !seen.has(id)) { seen.add(id); out.push(id); if (pp.has(String(id))) take(pp.get(String(id))); } };
    if (planB && planB.kind === 'm') pts.forEach((p) => { if (p.rtaOf != null) pp.set(String(p.rtaOf), p.id); }); // ((beta 7.24, RTA strategy) the merged plan: a proposed pole counted right after its pole)
    if (R && R.spans.length) {
      const hd = homeDist(pts, R), far = (id) => hd.get(id) ?? 1e12;
      C.routeChains(R.spans).map((ch) => { let L = ch.pts.map((p) => p.id); if (far(L[0]) > far(L[L.length - 1])) L = L.slice().reverse(); return { L, d: Math.min(...L.map(far)) }; })
        .sort((a, b) => a.d - b.d).forEach((ch) => ch.L.forEach(take));
    }
    want.forEach((p) => take(p.id));
    return out;
  }
  /* (beta 7.23, fixes) the owner: "for the GT only: the Existing GT pole count on pole attchment is not the same with the New proposed. this is so that we
     can count on the GT new and GT existing pole separately. For electrical and other telco like PLDT and Converge or dito, keep it as is"; "Proposed Globe
     pole and existing Globe pole must have a different attachment numbering." Each owner from 1: Globe's proposed (and new) poles are a group of their own
     (GT_NEW), from 1, apart from the existing Globe poles (GT, as before), each counted along the cable; every other owner's and point's as before. Whole
     project: one count, as before. Numbers kept from before 7.23 with both in one Globe count: the Globe poles are counted again, each group from 1, once. */
  const GT_NEW = 'GT:new';
  /** A point's group for its number in Each owner from 1: its owner's (markKey), Globe's proposed and new poles apart. */
  const numGrp = (p) => { const k = markKey(p) || '_'; return k === 'GT' && elemOf(p) === 'Pole' && (p.status === 'Proposed' || p.status === 'New') ? GT_NEW : k; };
  /** The numbers: Map id -> number (all the project's points that get one). */
  function poleNums(pts, R, dry) { // ((beta 7.75) dry: the numbers as the plan gives them, nothing saved)
    const cfg = numCfg(), n0 = pmeta().nums || {}, key = cfg.mode, store = cfg.keep ? { ...(n0[key] || {}) } : {};
    const by = new Map(pts.map((p) => [p.id, p])), grp = (p) => (key === 'owner' ? numGrp(p) : '*'), top = new Map(), out = new Map();
    if (key === 'owner') { const byS = new Map(pts.map((p) => [String(p.id), p])), mixed = Object.entries(store).some(([id, e]) => e && e.g === 'GT' && byS.has(id) && grp(byS.get(id)) === GT_NEW); // ((beta 7.23, fixes) one Globe count from before)
      if (mixed) Object.keys(store).forEach((id) => { if (store[id] && store[id].g === 'GT') delete store[id]; }); }
    Object.values(store).forEach((e) => { if (e && e.g != null) top.set(e.g, Math.max(top.get(e.g) || 0, +e.n || 0)); });
    if (planB && planB.kind === 'b') pts.forEach((p) => { const e = p.rtaOf != null && store[p.rtaOf]; if (e && e.g === grp(p) && !store[p.id]) store[p.id] = { ...e }; }); // ((beta 7.24, RTA strategy) the proposed poles plan: a proposed pole its pole's number (its group's); kept with nothing)
    numOrder(pts, R).forEach((id) => {
      const g = grp(by.get(id)), e = store[id];
      if (e && e.g === g) { out.set(id, +e.n); return; } // given before (a point now another owner's takes the next number of its new group)
      const n = (top.get(g) || 0) + 1; top.set(g, n); store[id] = { n, g }; out.set(id, n);
    });
    if (S.project && !planB && !dry && JSON.stringify(store) !== JSON.stringify(n0[key] || {})) { S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), nums: { ...n0, mode: cfg.mode, keep: cfg.keep, [key]: store } }; persist(); }
    return out;
  }
  function renderNums() {
    if (!$('numBox')) return;
    const c = numCfg(); $('numProject').checked = c.mode === 'project'; $('numOwner').checked = c.mode === 'owner'; $('numKeep').checked = c.keep; $('numRenum').checked = !c.keep;
    const st = (pmeta().nums || {})[c.mode] || {}, n = Object.keys(st).length;
    $('numInfo').textContent = `${c.mode === 'owner' ? 'Each pole owner’s poles (and each kind of other point) from 1; Globe’s proposed poles and its existing poles each from 1; one drawing per owner is clearest.' : 'One number per point, 1, 2, 3… along the cable.'} ${c.keep ? (n ? `${n} numbers given so far: a point added later takes the next one.` : 'Given at the first export, then kept.') : 'Given again at each export.'} The Pole list for the RTA (CSV) has them in its first column (no).`;
  }
  /* ---- v2.42.28: What to export. A row for every point, each pole owner (and each kind of other point: ODF, sites, handholes…),
     and any put together on one drawing; a column for photos, numbers, both. Each tick is one drawing of the export: S.exp.dxfRows,
     as before, so the plan is built as before (one DXF each, and one PDF each with "Also a PDF to print"). The Drawing shows the one
     ticked last (S.exp.dxfRowSel); ‹ › on the plan go through them. Before: a box for each drawing on the DXF card (its points as chips,
     "Beside them" as a list) and, on the Drawing's bar, the drawing shown, Photos ▾ and All points ▾. */
  const MX_SHORT = { photo: 'Photo', num: 'Number', both: 'Both' }, MX_LONG = { photo: 'photos', num: 'numbers', both: 'photos and numbers' };
  const MX_ICON = {
    photo: '<circle cx="43" cy="36" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="29" y="6" width="28" height="20" rx="2" fill="#c9d3de" stroke="#7a8796"/><path d="M33 22 l6 -7 l5 5 l3 -3 l6 5 z" fill="#7a8796"/>',
    num: '<circle cx="43" cy="36" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="43" cy="15" r="10" fill="#fff" stroke="#e03131" stroke-width="1.8"/><text x="43" y="19.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="#e03131">7</text>',
    both: '<circle cx="36" cy="36" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="20" y="6" width="28" height="20" rx="2" fill="#c9d3de" stroke="#7a8796"/><path d="M24 22 l6 -7 l5 5 l3 -3 l6 5 z" fill="#7a8796"/><circle cx="61" cy="14" r="10" fill="#fff" stroke="#e03131" stroke-width="1.8"/><text x="61" y="18.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="#e03131">7</text>',
  };
  const mxIcon = (m) => `<svg viewBox="4 0 78 44" aria-hidden="true">${MX_ICON[m]}</svg>`;
  /** A row's key in the table: '*' (every point), '_nil' (no point: the plan only) or its groups in the table's order. */
  function mxKeyOf(pts, keys) { if (pts.includes('*')) return '*'; if (!pts.length) return '_nil'; const o = (k) => { const i = keys.indexOf(k); return i < 0 ? 999 : i; }; return [...new Set(pts)].sort((a, b) => o(a) - o(b) || a.localeCompare(b)).join('\u0001'); }
  const mxPtsOf = (k) => (k === '*' ? ['*'] : k === '_nil' ? [] : k.split('\u0001'));
  function mxRowName(r) { return r.pts.includes('*') ? 'Every point' : !r.pts.length ? 'No point (the plan only)' : r.pts.map(chipName).join(' + '); }
  const rowShort = (r) => `${mxRowName(r)} · ${MX_SHORT[r.mode]}`;
  /** The table's rows: every point, this project's groups (poles first, then the other points), then the rows of drawings set
      before or put together (groups of other projects among them: "none here"). */
  function mxGroups() { return xNow(mxGroups0); } // (beta 6.2: as exported, without the hidden poles)
  function mxGroups0() {
    const pts = projPoints(), { cnt, keys } = markGroups(pts), total = keys.reduce((t, k) => t + cnt.get(k), 0), out = [], seen = new Set();
    const add = (k, kind) => { if (seen.has(k)) return; seen.add(k); const p = mxPtsOf(k), n = k === '*' ? total : k === '_nil' ? 0 : rowSel({ pts: p, mode: 'photo' }, pts).ids.length; out.push({ k, pts: p, n, kind, name: mxRowName({ pts: p }) }); };
    add('*', 'all'); keys.filter((k) => !k.startsWith('el:')).forEach((k) => add(k, 'pole')); keys.filter((k) => k.startsWith('el:')).forEach((k) => add(k, 'el'));
    dxfRows().forEach((r) => add(mxKeyOf(r.pts, keys), 'set'));
    (Array.isArray(S.exp.dxfCombos) ? S.exp.dxfCombos : []).forEach((p) => { if (Array.isArray(p) && p.length > 1) add(mxKeyOf(p.map(String), keys), 'set'); });
    return out;
  }
  let mxMix = null; // the groups being put together on one drawing (+ Several on one drawing)
  function mxRender() { xNow(mxRender0); } // (beta 6.2: its counts and Whole project 1–n as exported)
  function mxRender0() {
    const box = $('mxGrid'); if (!box) return;
    const G = mxGroups(), R = dxfRows(), { keys } = markGroups(), sel = rowIdx(), at = new Map(R.map((r, i) => [`${mxKeyOf(r.pts, keys)}\u0002${r.mode}`, i]));
    let h = '<span class="mxh" aria-hidden="true"></span>' + ROW_MODES.map((m) => `<span class="mxh">${mxIcon(m)}${MX_SHORT[m]}</span>`).join(''), shown = '';
    G.forEach((g, gi) => {
      const sec = g.kind === 'el' ? 'Other points' : g.kind === 'set' ? 'Put together, or not in this project' : '';
      if (sec && sec !== shown) { h += `<span class="mxh grp">${sec}</span>`; shown = sec; }
      h += `<span class="mxr"><span class="nm" title="${C.xmlEsc(g.name)}">${C.xmlEsc(g.name)}</span><small>${g.kind === 'all' || g.n ? g.n : 'none here'}</small>${g.kind === 'set' ? `<button type="button" class="del" data-del="${gi}" aria-label="Remove the row ${C.xmlEsc(g.name)}" title="Remove this row">✕</button>` : ''}</span>`;
      h += ROW_MODES.map((m) => { const i = at.get(`${g.k}\u0002${m}`), on = i != null; return `<button type="button" class="mxc${on && i === sel ? ' pv' : ''}" data-g="${gi}" data-m="${m}" aria-pressed="${on}" aria-label="${C.xmlEsc(g.name)}: ${MX_LONG[m]}">${on ? '✓' : ''}</button>`; }).join('');
    });
    box.innerHTML = h; box._g = G;
    $('mxN').textContent = `${R.length} drawing${R.length === 1 ? '' : 's'}`;
    $('mxGo').textContent = 'Done';
    const mk = keys;
    $('mxMix').innerHTML = mxMix
      ? `<div class="mxmix"><span class="lbl">ON ONE DRAWING</span><div class="chips">${mk.map((k) => `<button type="button" class="chip small" data-k="${C.xmlEsc(k)}" aria-pressed="${mxMix.has(k)}">${C.xmlEsc(chipName(k))}</button>`).join('')}</div><div class="row"><button type="button" class="btn small primary" id="mxMixAdd"${mxMix.size >= 2 ? '' : ' disabled'}>Add the row</button><button type="button" class="lnkbtn" id="mxMixNo">Cancel</button></div></div>`
      : (mk.length > 1 ? '<button type="button" class="lnkbtn" id="mxMixGo">+ Several on one drawing</button>' : '');
    const c = numCfg(), np = projPoints().filter((p) => markKey(p)).length;
    $('mxNumP').setAttribute('aria-pressed', String(c.mode === 'project')); $('mxNumO').setAttribute('aria-pressed', String(c.mode === 'owner'));
    $('mxNumP').textContent = `Whole project${np ? `, 1–${np}` : ''}`;
    $('mxNumInfo').textContent = c.mode === 'owner' ? 'Each pole owner’s poles (and each kind of other point) from 1, Globe’s proposed and existing poles each from 1, on its drawing and in the Pole list for the RTA (column no).' : 'One count along the cable, the same in the Pole list for the RTA (column no).';
  }
  /** The table's place: What to export on the Drawing, or the DXF card for a survey without the Drawing (Audit). */
  function mxHome(inCard) {
    const host = inCard ? $('dxfMxHost') : $('drawWhatBox').querySelector('.mxbody'), g = $('mxGrid'), mx = $('mxMix');
    if (g.parentNode !== host) { if (inCard) host.append(g, mx); else { const num = host.querySelector('.mxnum'); host.insertBefore(g, num); host.insertBefore(mx, num); } }
    $('dxfMxHost').hidden = !inCard;
  }
  /** After the table changed: the bar, the plan shown, the DXF card. */
  function mxChanged() { renderDrawBar(); if (!$('drawWhatBox').hidden) mxRender(); if (drw && !$('drawing').hidden) { drawSeqSoon(); drawDrawing(); renderDrawLegend(); } if (!$('export').hidden) renderDxfMarks(); }
  /** A tick: that drawing is added (and shown), or taken out (at least one stays). */
  function mxToggle(g, m) {
    const { keys } = markGroups(), kk = (r) => `${mxKeyOf(r.pts, keys)}\u0002${r.mode}`, seen = new Set(), R = dxfRows().filter((r) => { const k = kk(r); if (seen.has(k)) return false; seen.add(k); return true; });
    const shown = kk(dxfRows()[rowIdx()]), i = R.findIndex((r) => mxKeyOf(r.pts, keys) === g.k && r.mode === m);
    if (i >= 0) {
      if (R.length === 1) { toast('At least one drawing: tick another first', 3000); return; }
      R.splice(i, 1); S.exp.dxfRowSel = Math.max(0, R.findIndex((r) => kk(r) === shown)); setRows(R); // the one shown stays shown (else the first)
    } else {
      if (R.length >= ROW_MAX) { toast(`Up to ${ROW_MAX} drawings in one export`, 3000); return; }
      const add = { pts: g.pts.slice(), mode: m }; R.push(add);
      const G = mxGroups(), gi = (r) => { const k = mxKeyOf(r.pts, keys), x = G.findIndex((q) => q.k === k); return x < 0 ? 999 : x; };
      R.sort((a, b) => gi(a) - gi(b) || ROW_MODES.indexOf(a.mode) - ROW_MODES.indexOf(b.mode)); // the table's order
      S.exp.dxfRowSel = R.indexOf(add); setRows(R);
      const owners = g.pts.length && !g.pts.includes('*') && g.pts.every((k) => !k.startsWith('el:')); // pole owners only (not handholes, ODF, sites)
      if (m !== 'photo' && owners && numCfg().mode === 'project' && !(pmeta().nums || {}).asked) askOwnerNums();
    }
    LOG.info('plan.what', { n: dxfRows().length });
    mxChanged();
  }
  /** Once in a project, the first numbers for a pole owner: each owner's from 1 (one RTA list each), or one count for the project. */
  async function askOwnerNums() {
    setNumCfg({ asked: true });
    const v = await ask('Number each owner’s poles from 1?', 'For one RTA list per pole owner: each owner’s poles 1, 2, 3… (Globe’s proposed and existing poles each from 1) on its drawing and in the Pole list for the RTA (column no). Or one count along the cable for the whole project, as now. You can change it later, under this table or in Plan style.',
      [{ label: 'Whole project', value: 'project' }, { label: 'Each owner from 1', value: 'owner', primary: true }]);
    if (v === 'owner') { setNumCfg({ mode: 'owner' }); renderNums(); mxChanged(); toast('Numbers: each pole owner’s from 1', 3000); }
  }
  $('mxGrid').addEventListener('click', (e) => {
    const G = $('mxGrid')._g || [], d = e.target.closest('[data-del]');
    if (d) { // a row put together (or of another project): it goes, with its drawings
      const g = G[+d.dataset.del]; if (!g) return; const { keys } = markGroups();
      S.exp.dxfCombos = (Array.isArray(S.exp.dxfCombos) ? S.exp.dxfCombos : []).filter((p) => !Array.isArray(p) || mxKeyOf(p.map(String), keys) !== g.k);
      const R0 = dxfRows(), shown = R0[rowIdx()], R = R0.filter((r) => mxKeyOf(r.pts, keys) !== g.k); S.exp.dxfRowSel = Math.max(0, R.indexOf(shown)); setRows(R.length ? R : [{ pts: ['*'], mode: 'photo' }]); mxChanged(); return;
    }
    const c = e.target.closest('.mxc'); if (!c) return; const g = G[+c.dataset.g]; if (g) mxToggle(g, c.dataset.m);
  });
  $('mxMix').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'mxMixGo') { mxMix = new Set(); mxRender(); return; }
    if (b.id === 'mxMixNo') { mxMix = null; mxRender(); return; }
    if (b.id === 'mxMixAdd') { const { keys } = markGroups(), p = keys.filter((k) => mxMix.has(k)); mxMix = null; if (p.length > 1) { S.exp.dxfCombos = [...(Array.isArray(S.exp.dxfCombos) ? S.exp.dxfCombos : []), p].slice(-12); persist(); toast(`${p.map(chipName).join(' + ')}: a row of its own; tick what goes beside them`, 4000); } mxRender(); return; }
    const k = b.dataset.k; if (k == null || !mxMix) return; if (mxMix.has(k)) mxMix.delete(k); else mxMix.add(k); mxRender();
  });
  ['mxNumP', 'mxNumO'].forEach((id) => $(id).addEventListener('click', () => { setNumCfg({ mode: id === 'mxNumO' ? 'owner' : 'project', asked: true }); renderNums(); mxChanged(); }));

  /* ---- v2.42.28: the DXF card: what it makes (the project, the template, the drawings), the names on the sheet, the PDF, Export.
     Before: the drawing type, the template and logo, ON THE PLAN, pole numbers, the drawings and their points, PDF, loops, four names
     and the options, all on the card. They are in What to export (the Drawing) and Plan settings now. */
  function renderDxfMarks() {
    renderSig(); renderNums();
    if (!$('dxfFiles')) return;
    const tpl = dxfMode() === 'tpl', R = dxfRows(), pts = xNow(projPoints), np = pts.filter((p) => elemOf(p) === 'Pole').length, RM = xNow(routeModel), info = S.dxfSeed, stale = seedStale(); // (what the export makes: not the poles hidden from it)
    const pu = svPurpose(), tt = tplTestFor('geo'), st = !tpl ? ['ok', `Simple DXF: points and photos at UTM ${S.zone}N`] : tt ? ['mt', `${TPL_TEST_SAY}: on ${tt.name} (its files say TEST)`] /* (stage 11, templates) */ : seedBusy ? ['mt', 'Getting the plan template from your admin…'] : info ? ['ok', `✓ On your company’s plan template${stale ? ' (your admin shares a newer one: Plan style › More settings › Plan file)' : ''}`] : seedId() ? ['mt', 'Your admin shares the plan template: Export gets it first (once).'] : ['warn', `No plan template on this ${DEV} yet: ask your admin, or Plan style › More settings › Plan file.`];
    $('dxfSum').innerHTML = `<span class="nm">${C.xmlEsc(S.project || '')}</span><span class="mt">${C.xmlEsc([pu === 'As-built' ? 'As-Built' : pu === 'As-plan' ? 'As-Plan' : pu, `${np} pole${np === 1 ? '' : 's'}`, `${RM.spans.length} span${RM.spans.length === 1 ? '' : 's'}`, fmtLen(RM.total)].filter(Boolean).join(' · '))}</span><span class="${st[0]}">${C.xmlEsc(st[1])}</span>`;
    $('dxfFilesBox').hidden = !tpl; $('dxfWhatRow').hidden = !tpl; $('dxfWhat').hidden = !drawOn(); $('sigBox').hidden = !tpl; $('dxfPdfRow').hidden = !tpl; $('dxfCefRow').hidden = !tpl || !(cefHooks.plansN && cefHooks.plansN(S.project)); // (beta 4.1: shown when the project holds a CEF plan)
    // beta 6.7 (UX step 3): Drawings (1 · Every point · Photo) and Look (the company standard, or what differs from it)
    $('dxfWhatV').textContent = `${R.length} · ${R.slice(0, 2).map(rowShort).join(', ')}${R.length > 2 ? ` +${R.length - 2}` : ''}`;
    { const D = tpl ? plStdDiff() : []; $('dxfLookV').textContent = !tpl ? 'Simple drawing: points and photos' : D.length ? `Your own · ${D.length} change${D.length === 1 ? '' : 's'}: ${D.map(([k, v]) => `${k}: ${v}`).join(' · ')}` : 'Company standard ✓'; }
    const inCard = tpl && !drawOn() && !isAcc(); mxHome(inCard); if (inCard) mxRender(); // no Drawing (an Audit survey): the table here
    $('dxfFilesLbl').textContent = R.length === 1 ? 'FILES IN THE ZIP · 1 DRAWING' : `FILES IN THE ZIP · ${R.length} DRAWINGS · ONE DXF EACH${S.exp.dxfPdf ? ' AND ONE PDF' : ''}`;
    $('dxfFiles').innerHTML = R.map((r, i) => { const n = r.pts.includes('*') ? null : rowSel(r, pts).ids.length; return `<div class="dxffile"><span class="n">${i + 1}</span><span>${C.xmlEsc(mxRowName(r))}${n != null ? ` <small>${n}</small>` : ''}</span><span class="m">${mxIcon(r.mode)}${MX_SHORT[r.mode]}</span></div>`; }).join('');
    $('doDxf').textContent = tpl && R.length > 1 ? `Make ${R.length} plan drawings` : 'Make the plan drawing'; // beta 6.7 (UX step 3): worded like the row
    renderDxfLbl(tpl); // beta 4.7
    if (splHooks.need) splHooks.need(); // beta 4.6: the CEF plan and the splicing details still to make
    sigLine();
  }
  ['numProject', 'numOwner'].forEach((id) => { const el = $(id); if (el) el.addEventListener('change', () => { setNumCfg({ mode: $('numOwner').checked ? 'owner' : 'project', asked: true }); renderNums(); if (drw) drawSeqSoon(); renderPlanSet(); if (!$('drawWhatBox').hidden) mxRender(); }); });
  ['numKeep', 'numRenum'].forEach((id) => { const el = $(id); if (el) el.addEventListener('change', () => { setNumCfg({ keep: $('numKeep').checked }); renderNums(); if (drw) drawSeqSoon(); renderPlanSet(); }); });
  /** The names on the sheet in one line (Change opens the four fields). */
  function sigLine() {
    const L = [['design', 'Design Engineer'], ['project', 'Project Engineer'], ['head', 'Project Manager'], ['cse', 'CSE Lead']], set = L.filter(([k]) => String(S.sig[k] || '').trim()), blank = L.length - set.length;
    $('sigLine').innerHTML = `<b>${set.length} of ${L.length} filled</b>` + (set.length ? `<small>${set.map(([k, l]) => `${l}: ${C.xmlEsc(String(S.sig[k]).trim())}`).join(' · ')}</small>` : '') // beta 6.7 (UX step 3): Names on the sheet · 2 of 4 filled
      + `<small>${blank ? `${blank === L.length ? 'All' : blank} left blank, to sign by hand` : 'All four set'}${String(S.sig.cse || '').trim() ? '' : '. The CSE Lead comes from the online sheet when it has one'}.</small>`;
    // beta 4.3 (MarkT): the three names of the CEF sheets are here too (the CEF editor has the same ones under Check and export): shown when the project holds a CEF plan
    const cefOn = !!(cefHooks.plansN && cefHooks.plansN(S.project)); if ($('sigCefBox')) $('sigCefBox').hidden = !cefOn;
    if (cefOn) { const g3 = cefSign(), C3 = [['by', 'Prepared by'], ['chk', 'Checked by'], ['apr', 'Approved by']].filter(([k]) => g3[k]), sp = document.createElement('span'); sp.className = 'sigcef';
      sp.innerHTML = `<small>CEF plan sheets</small><b>${C3.length ? C3.map(([k, l]) => `${l}: ${C.xmlEsc(g3[k])}`).join(' · ') : 'Prepared by: the person who exports'}</b>`; $('sigLine').appendChild(sp); }
  }
  $('sigChange').addEventListener('click', () => { const on = $('sigEdit').hidden; $('sigEdit').hidden = !on; $('sigChange').setAttribute('aria-expanded', String(on)); $('sigChange').textContent = on ? 'Done' : 'Change'; sigLine(); if (on) $('sigDesign').focus({ preventScroll: true }); });
  /* v2.42.12: the names in the title block of every sheet (above the signature lines): Design Engineer, Project Engineer and
     Project Manager (2.44.8: was Head-Cable Engineering) typed once and kept on this phone; the CSE Lead from the online sheet's CSE LEAD tab (Territory, Full
     Name), by the project's territory (Project Data → Territory), at each sync; Junior Engineer left blank. A CSE Lead typed by
     hand stays until the sheet gives another name (a new name there, or a project of another territory). */
  const SIG_IDS = [['sigDesign', 'design'], ['sigProject', 'project'], ['sigHead', 'head'], ['sigCse', 'cse']];
  const SIG_CEF = [['sigCefBy', 'by'], ['sigCefChk', 'chk'], ['sigCefApr', 'apr']]; // beta 4.3: the names of the CEF sheets (kept with the others, S.sig.cef: the CEF editor shows the same ones)
  function projTerritory(m) {
    m = m || pmeta(); const task = m.taskId && S.cloud && (S.cloud.tasks || []).find((t) => t.id === m.taskId);
    return s100((task && (task.territory || extraOf(task, 'Territory'))) || m.territory || ((m.siteExtra || []).find(([k]) => /^territory$/i.test(String(k).trim())) || [])[1] || sfGet(siteFieldsOf(), /^territory$/i), 60);
  }
  /** The CSE Lead(s) of a territory from the online sheet: { names, terr } (null: the sheet sent no CSE LEAD list). */
  function cseLeadsFor(terr) {
    const L = S.cloud && Array.isArray(S.cloud.cseLeads) ? S.cloud.cseLeads : null; if (!L) return null;
    const want = cellCodes(terr, terrCode); if (!want.length) return { names: [], terr: '' };
    return { names: [...new Set(L.filter((x) => cellCodes(x.t, terrCode).some((c) => want.includes(c))).map((x) => x.n))], terr: want.join(', ') };
  }
  function cseLeadSync(m) {
    const r = cseLeadsFor(projTerritory(m)); if (!r || !r.terr) return r;
    const v = r.names.join(' / ').slice(0, 120), g = S.sig;
    if (v && v !== g.cseAuto) { g.cse = v; g.cseAuto = v; persist(); }
    else if (!v && g.cseAuto && g.cse === g.cseAuto) { g.cse = ''; g.cseAuto = ''; persist(); } // the name was another territory's
    return r;
  }
  function renderSig() {
    if (!$('sigCse')) return;
    let r = null; try { r = cseLeadSync(); } catch (e) { /* the names are shown as kept */ }
    SIG_IDS.forEach(([id, k]) => { if (document.activeElement !== $(id)) $(id).value = S.sig[k] || ''; });
    { const g = cefSign(); SIG_CEF.forEach(([id, k]) => { const el = $(id); if (el && document.activeElement !== el) el.value = g[k] || ''; }); } // beta 4.3
    const terr = r && r.terr, fromSheet = !!(r && r.names.length && S.sig.cse === S.sig.cseAuto);
    $('sigInfo').textContent = `Written above the signature lines in every sheet's title block (Junior Engineer is left blank). CSE Lead: ${
      !r ? 'type it here (the online sheet sends no CSE LEAD list: the admin adds a CSE LEAD tab with Territory and Full Name, and the sheet\'s script v2.42.12)'
      : !terr ? 'type it here (this project has no territory from the online sheet\'s Project Data)'
      : !r.names.length ? `the CSE LEAD tab has no name for territory ${terr}: type it here`
      : fromSheet ? `from the online sheet's CSE LEAD tab, territory ${terr} (updated at each sync)` : `yours (the sheet has ${r.names.join(' / ')} for territory ${terr}; a new name there replaces yours)`}.`;
  }
  SIG_IDS.forEach(([id, k]) => { const el = $(id); if (el) el.addEventListener('input', () => { S.sig[k] = s100(el.value, k === 'cse' ? 120 : 80); persist(); }); });
  SIG_IDS.forEach(([id]) => { const el = $(id); if (el) el.addEventListener('change', () => renderSig()); });
  SIG_CEF.forEach(([id, k]) => { const el = $(id); if (!el) return; el.addEventListener('input', () => { cefSetSign({ ...cefSign(), [k]: el.value }); }); el.addEventListener('change', () => { renderSig(); sigLine(); }); });
  /* v2.42.28: the DXF card's links: What to export (on the Drawing) and Plan settings */
  $('dxfWhat').addEventListener('click', () => { const under = stack.includes('drawing'); closeSheet().then(async () => { if (!under) { if (!drawOn()) { toast('The Drawing is for As-Plan and As-Built surveys'); return; } await cloGate('drawing'); await splBoqLoad(S.project); openDrawing(); } if (!$('drawing').hidden) setWhat(true, deskOn()); }); });
  $('dxfSetBtn').addEventListener('click', () => openStyle('basic')); // beta 6.7 (UX step 4): Look · Change › opens Plan style › Basic ((beta 7.8, Plan style cards): its cards)
  $('dxfPdf').addEventListener('change', () => setTimeout(renderDxfMarks, 0));
  /* beta 4.7: Pole labels on the plan: Standard (each pole's details and coordinates turned with the cable, as before) or Tidy (one
     straight label per pole: tag · type, then its clamps, owner and lat/long in smaller text), on the company template only; kept with the export settings */
  function renderDxfLbl(tpl) {
    const row = $('dxfLblRow'); if (!row) return;
    const v = S.exp.dxfLabels === 'tidy' ? 'tidy' : 'std'; // (beta 6.7, UX step 4: Plan style › Basic; with the Simple drawing greyed, not hidden)
    row.querySelectorAll('.chip').forEach((b) => { const on = b.dataset.v === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    $('dxfLblSub').textContent = v === 'tidy' ? 'Tidy: one block per pole, nothing on top of anything, finer sheets where crowded.' : 'Standard: each pole\u2019s details beside it, turned along the cable, as before.'; // (beta 4.8; beta 6.7, UX step 4: one line)
  }
  $('dxfLbl').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b || !b.dataset.v) return; plLabels(b.dataset.v); }); // (beta 6.7, UX step 4: the preview, the company standard and the greyed rows follow)
  $('dxfLbl').addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); plLabels(S.exp.dxfLabels === 'tidy' ? 'std' : 'tidy'); const b = $('dxfLbl').querySelector('[aria-checked="true"]'); if (b) b.focus(); }); // (a radio group: the arrows move the choice)
  SIG_IDS.forEach(([id]) => { const el = $(id); if (el) el.addEventListener('input', () => sigLine()); });
  /* ---- beta 6.7 (UX step 4; the owner: "PLAN Settings ... see if it overlaps with the design style or it can be merge with design style.
     Design Style: make this settings simpler, more intuitive and easy to catch by non-technical users"): Plan style, Plan settings (v2.42.28)
     and Drawing style (v2.41) in one screen: the company standard (PL_STD), Basic (Pole labels, Pole number colours, Photos on the plan and
     their stamp, Clamp types, 20 m loops at boxes, BOQ table on each map sheet, Pole numbers in this project) and Advanced (12 sections,
     folded; the one opened shows its part of the plan in the preview). Every control kept its id and its stored key: nobody's setting
     changes by itself. On a computer, over the Drawing, it opens beside the plan (✎ ends first). ---- */
  /** (beta 7.72, D17) Plan style's groups: Common, and the open project's own type. A row of another type is not shown (nor found: plFind). On an ODN
      project its own Automatic closures switch stands in the place of the common one. */
  const PL_NOT_ODN = ['plCloRow', 'plLoopRow']; // (common rows an ODN project has its own switch for)
  function plNetRender() {
    const net = S.project && !isAcc() ? netOf() : '', odn = net === 'odn', s = odnSet();
    $('plGrpNet').hidden = !net; $('plGrpNetT').textContent = ODN.NET_LABEL[net] || ''; $('plGrpNetS').textContent = net ? 'this project only' : '';
    $('stOdn').hidden = !odn; PL_NOT_ODN.forEach((id) => { $(id).hidden = odn; }); $('stLook').hidden = !net || odn; if (net && !odn) lookFill(); if (!odn) return;
    odnChips($('psOdnVer'), ODN_VER, s.ver, (v) => guard(() => netAsk({ ver: v }), 'Not changed')); odnChips($('psOdnLeg'), odnLegL(pmeta(S.project)), s.rules.legFibers, odnLegPick); odnChips($('psOdnNap'), odnNaps(s.ver), odnNapK(s), odnNapPut);
    { const D = ODN.drawOf(pmeta(S.project)); [['nap', 'N'], ['cluster', 'C']].forEach(([k, x]) => { $(`psAr${x}On`).checked = D[k].on; $(`psAr${x}Col`).value = D[k].color; $(`psAr${x}Line`).value = D[k].line; $(`psAr${x}W`).value = String(D[k].w); }); $('psArNames').checked = ODN.areaNames(pmeta(S.project)); odnPreFill(); }
    { const G = $('psOdnGap'); if (!G.options.length) ODN.CABLE_GAPS.forEach(([v, t]) => G.add(new Option(t, String(v)))); G.value = String(ODN.gapOf(pmeta(S.project))); }
    $('psOdnLoop').checked = s.loops; $('psOdnLoopSum').textContent = 'Beside NAPs, closures, handholes, ODFs. Counted in the tables either way.';
    $('psOdnClo').checked = s.aclo; $('psOdnCloSum').textContent = s.aclo ? 'On: asks to add hybrid closures and dummy NAP boxes along the new cables, as CORE and ACCESS do.' : 'Off: the app does not ask to add closures on this project.';
    $('psOdnBlkRow').hidden = s.ver !== 2; $('psOdnBlkSum').textContent = s.block ? `The template's block \u201c${s.block}\u201d. Not in the template in use: drawn by the app.` : 'Drawn by the app: a small D-shaped box within the road; the NAP\'s ID and its splitter beside it.';
    const ss = $('stOdn').querySelector('.secsum'); if (ss) ss.textContent = `Version ${s.ver} · NAP ${ODN_SPL[odnNapK(s)]} · loops ${s.loops ? 'drawn' : 'counted, not drawn'}`;
  }
  [['nap', 'N'], ['cluster', 'C']].forEach(([k, x]) => { const put = (o) => { const w = (pmeta(S.project).odn || {}).draw || {}; odnPut({ draw: { ...w, [k]: { ...(w[k] || {}), ...o } } }); arDraw(); }; $(`psAr${x}On`).addEventListener('change', (e) => put({ on: e.target.checked })); $(`psAr${x}Col`).addEventListener('change', (e) => put({ color: e.target.value })); $(`psAr${x}Line`).addEventListener('change', (e) => put({ line: e.target.value, w: ODN.drawOf(pmeta(S.project))[k].w })); $(`psAr${x}W`).addEventListener('change', (e) => put({ w: +e.target.value, line: ODN.drawOf(pmeta(S.project))[k].line })); }); // ((beta 7.75) the line's style, its width) // (D16)
  $('psArNames').addEventListener('change', (e) => { odnPut({ draw: { ...((pmeta(S.project).odn || {}).draw || {}), names: e.target.checked } }); arDraw(); }); // ((beta 7.76) the names of the clusters and NAP boundaries)
  $('psOdnGap').addEventListener('change', (e) => odnGapPut(+e.target.value));
  /** (beta 7.76.1) The space between the cables of the open ODN project (Plan style, or a right-click on a cable on the Drawing). */
  function odnGapPut(v) { const { gap, ...w } = (pmeta(S.project).odn || {}).draw || {}; odnPut({ draw: { ...w, ...(v && v !== 1 ? { gap: v } : {}) } }); }
  /* ---- (beta 7.84, the owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well"; his finalized list) A CORE or ACCESS plan as an ODN's: cables side by side with the space between them, a
     cable's name between two closures, boxes inside the road. Each its own switch, kept with the project (meta.plook): on in a new project, off in one made before until its user turns it on. ---- */
  function lookFill() {
    const q = ODN.lookOf(pmeta(S.project)); [['Sd', 'sd'], ['Nm', 'nm'], ['Rd', 'rd']].forEach(([i, k]) => { $(`psLook${i}`).checked = !!q[k]; }); const G = $('psLookGap'); if (!G.options.length) ODN.CABLE_GAPS.forEach(([v, t]) => G.add(new Option(t, String(v)))); G.value = String(q.gap); $('psLookGapRow').hidden = !q.sd;
    const ss = $('stLook').querySelector('.secsum'), on = [q.sd && 'side by side', q.nm && 'names between closures', q.rd && 'boxes inside the road'].filter(Boolean); if (ss) ss.textContent = on.length ? on.join(' \u00b7 ') : 'as before';
  }
  function lookPut2(o) { const n = S.project; if (!n || isOdn(n)) return; S.meta[n] = { ...pmeta(n), plook: { ...(pmeta(n).plook || {}), ...o } }; LOG.info('project.look', { k: Object.keys(o).join(',') }); netAfter(); }
  [['Sd', 'sd'], ['Nm', 'nm'], ['Rd', 'rd']].forEach(([i, k]) => $(`psLook${i}`).addEventListener('change', (e) => lookPut2({ [k]: e.target.checked ? 1 : 0 }))); $('psLookGap').addEventListener('change', (e) => cabGapPut(+e.target.value));
  /** The space between the cables of the open project, whatever its network type, and what it is now. */
  const cabGapNow = (m) => (ODN.netOf(m) === 'odn' ? ODN.gapOf(m) : ODN.lookOf(m).gap);
  function cabGapPut(v) { if (isOdn()) { odnGapPut(v); return; } const n = S.project, { gap, ...w } = pmeta(n).plook || {}; if (!n) return; S.meta[n] = { ...pmeta(n), plook: { ...w, ...(v && v !== 1 ? { gap: v } : {}) } }; netAfter(); }
  $('psOdnLoop').addEventListener('change', () => odnPut({ loops: $('psOdnLoop').checked })); $('psOdnClo').addEventListener('change', () => odnPut({ aclo: $('psOdnClo').checked }));
  function renderPlanSet() {
    if (!$('psCA')) return; plNetRender();
    const ca = S.exp.dxfClampType !== false, tpl = dxfMode() === 'tpl', noProj = !S.project;
    $('psCA').checked = ca; $('psCASum').textContent = ca ? 'For example CA 8-10. Off: the sizes only.' : 'Off: the sizes only (the types stay in the BOQ, KMZ and CSV).';
    { const A = plStyle().aclo; $('psClo').checked = A.auto; $('psCloSum').textContent = A.auto ? 'On: asks to add a dummy NAP box at least every 2 km of light cable and a hybrid closure at least every 4 km of any other new cable (as the PMI counts it), in an As-Plan; nothing is added until you say Add them.' : 'Off: recommended only (Route check).'; } // ((beta 7.59) Automatic closures
    { const G = plStyle().gnd; $('psGnd').checked = G.auto; $('psGndSum').textContent = G.auto ? `On: a grounding on the aerial cables' poles every ${GND_M[0]}–${GND_M[1]} m${G.light ? ', light cables too' : ' (light cables: below)'}, in an As-Plan, and on every pole marked Grounding. Off: the poles marked Grounding only.` : 'Off: the poles marked Grounding in their record only.'; if (!gndOwn()) $('psGndSum').textContent += ' This project grounds as before: every pole with a loop or marked Grounding.'; } // ((stage 36, item 135))
    // Pole numbers in this project (critic: Plan style opened from Settings with no project: said, and its choices off)
    ['numProject', 'numOwner', 'numKeep', 'numRenum'].forEach((id) => { $(id).disabled = noProj; });
    $('psNumSum').textContent = noProj ? 'Open a project to set its pole numbers.' : 'Each owner from 1 gives one RTA list per owner. Saved in this project.';
    $('psLoopSum').textContent = S.exp.pmiLoops !== false ? 'On: counted in the total, aerial and underground lengths.' : 'Off: the spans only.';
    $('psBoxLoop').checked = plStyle().cab.boxLoops; $('psBoxLoopSum').textContent = 'Beside handholes, manholes, service boxes, ODFs. Counted in the tables either way.';
    $('psTplSum').textContent = !tpl ? 'not used by the Simple drawing' : projTpl(S.project) ? `✓ ${projTpl(S.project).name} · came with this project` : seedBusy ? 'getting it from your admin…' : S.dxfSeed ? `✓ ${S.dxfSeed.name}${seedStale() ? ' · a newer one is shared' : ''}` : seedId() ? 'shared by your admin: got at the first export' : `none on this ${DEV} yet`;
    $('psKindSum').textContent = tpl ? 'Company plan' : 'Simple';
    renderDxfLbl(tpl);
    // the banners: no template on this phone (Get it); the Simple drawing (Basic's look is the company plan's: greyed, no company standard card)
    $('plBanTpl').hidden = !tpl || !!S.dxfSeed || !!tplTestFor('geo') || !!projTpl(S.project); $('plBanTplGet').textContent = seedId() ? 'Get it' : 'Load it ›'; $('plBanTplGet').disabled = !!seedBusy;
    $('plBanSimple').hidden = tpl;
    $('drwStyle').querySelectorAll('.plb:not(#psNum)').forEach((r) => r.classList.toggle('dim', !tpl)); // ((beta 7.8, Plan style cards): the main rows, in their cards)
    planStdRender(tpl);
    try { tplTestBanners(); } catch (e) { LOG.warn('tpl.ban', errInfo(e)); } // ((stage 11, templates) the Template card is gone: Testing template: not published, while it is used)
  }
  /** The company standard in words, from PL_STD (one place: flipping it there changes this). */
  const plStdText = () => [PL_STD.dxfLabels === 'tidy' ? 'Tidy labels' : 'Standard labels', PL_STD.rtaOn ? 'owner colours' : 'one number colour', `photos ${phName(PL_STD.photoSize)}${PL_STD.photoStamp === 'off' ? '' : `, stamped ${PL_STD.photoStamp === 'addr' ? 'lat-long + address' : 'lat-long'}`}`, PL_STD.dxfClampType ? 'clamp types' : 'clamp sizes only', ...(PL_STD.boxLoops ? ['20 m loops written'] : []), ...(PL_STD.dxfBoqGrid ? ['BOQ table on each sheet'] : [])].join(' · ');
  function planStdRender(tpl) {
    const box = $('psStd'); if (!box) return; const D = plStdDiff();
    box.hidden = !tpl; box.classList.toggle('off', D.length > 0); // (critic: the Simple drawing has none of these: no card)
    $('psStdT').innerHTML = D.length ? `<b>Your own: ${D.length} change${D.length === 1 ? '' : 's'} from the company standard</b>${C.xmlEsc(D.map(([k, v]) => `${k}: ${v}`).join(' · '))}` : `<b>✓ Company standard</b>${C.xmlEsc(plStdText())}`;
    $('psStdUse').hidden = !D.length && !plOtherDiff().length; // ((beta 7.80, interface fix 25) whenever something differs from either)
  }
  /** Main choices, of Back to the company standard… (Use company standard until 7.79): the PL_STD keys only (the Basic look); the Advanced choices and the project's numbers stay. */
  function useStd() {
    const P = plStyle();
    S.exp.dxfLabels = PL_STD.dxfLabels; S.exp.dxfClampType = PL_STD.dxfClampType; S.exp.dxfBoqGrid = PL_STD.dxfBoqGrid;
    S.plStyle = { ...P, num: { ...P.num, rta: { ...P.num.rta, on: PL_STD.rtaOn } }, photo: { ...P.photo, size: PL_STD.photoSize, stamp: PL_STD.photoStamp }, cab: { ...P.cab, boxLoops: PL_STD.boxLoops } };
    persist(); syncExpUi(); renderStyle(); if (drw) renderDrawBar(); toast('Company standard ✓ (your other choices are kept)', 2500); // ((beta 7.8, Plan style cards): no Advanced tab now)
  }
  $('psStdUse').addEventListener('click', () => guard(plStdAsk, 'Not changed'));
  /** Pole labels Tidy or Standard (Basic, and the Switch of a greyed row). */
  function plLabels(v) { S.exp.dxfLabels = v === 'tidy' ? 'tidy' : 'std'; persist(); renderStyle(); }
  /* critic: a setting that does nothing in the current mode stays, greyed, with its reason and a Switch (never hidden): [is it greyed,
     the reason, the button, what it does]. A row lists its groups in data-dim; the first one that applies is said. */
  const PL_DIM = {
    clamp: [() => S.exp.dxfClampType === false, 'Only with Clamp types beside each pole', 'Switch on', () => { S.exp.dxfClampType = true; persist(); syncExpUi(); renderStyle(); if (drw) renderDrawBar(); }],
    tidy: [() => S.exp.dxfLabels !== 'tidy', 'Only with Tidy labels', 'Switch to Tidy', () => plLabels('tidy')],
    notidy: [() => S.exp.dxfLabels === 'tidy', 'Not used with Tidy labels', 'Switch to Standard', () => plLabels('std')],
    cltidy: [() => S.exp.dxfLabels === 'tidy', 'Not used with Tidy labels: the clamp types are in the pole block', 'Switch to Standard', () => plLabels('std')], // beta 6.8 (UX step 6; reviewer): Tidy writes them as the block's second line (no box, no frame, the block's size)
    clpos: [(P) => P.clamp.place === 'label', 'Not used with “In the pole label”', 'Use a small box', () => setPl('clamp', 'place', 'tag')],
    cab: [(P) => !P.cab.on, 'Only with the cable name on', 'Switch on', () => setPl('cab', 'on', true)],
    auto: [(P) => !P.crowd.auto, 'Only with Fit automatically', 'Switch', () => setPl('crowd', 'auto', true)],
    tower: [(P) => P.site.move === 'point', 'Only with Move it aside', 'Switch', () => setPl('site', 'move', 'auto')],
    vicarea: [(P) => !P.vic.area, 'Only when the project area circle is shown', 'Show it', () => setPl('vic', 'area', true)],
    rta: [(P) => !P.num.rta.on, 'Only with Pole number colours: By pole owner', 'Switch', () => rtaSet(plStyle().num.rta.cats, true)],
    gnd: [(P) => !P.gnd.auto, 'Only with Automatic grounding on', 'Switch on', () => setPl('gnd', 'auto', true)], // ((stage 36, item 135))
  };
  let plDimN = 0;
  function plDims(P) {
    $('drwStyle').querySelectorAll('[data-dim]').forEach((row) => {
      const g = row.dataset.dim.split(' ').find((k) => PL_DIM[k] && PL_DIM[k][0](P)), ctl = row.querySelectorAll(':scope > .seg, :scope > .sws, :scope > input, :scope > .stauto, :scope > .rtalist');
      row.classList.toggle('dim', !!g);
      let w = row.querySelector(':scope > .dimwhy');
      if (!g) { if (w) w.hidden = true; ctl.forEach((c) => { c.removeAttribute('aria-disabled'); c.removeAttribute('aria-describedby'); }); return; }
      if (!w) {
        w = document.createElement('div'); w.className = 'dimwhy'; w.id = `plWhy${++plDimN}`; w.innerHTML = '<span></span><button type="button" class="btn sm"></button>';
        w.lastChild.addEventListener('click', () => { const D = PL_DIM[w.dataset.g]; if (D) D[3](); });
        const lb = row.querySelector(':scope > .lbl'); if (lb) lb.after(w); else row.prepend(w);
      }
      const D = PL_DIM[g]; w.hidden = false; w.dataset.g = g; w.firstChild.textContent = D[1]; w.lastChild.textContent = D[2];
      ctl.forEach((c) => { c.setAttribute('aria-disabled', 'true'); c.setAttribute('aria-describedby', w.id); });
    });
  }
  /** Each Advanced section, closed, says what it is set to (e.g. Pole numbers: Keep · owner colours on · key Off). (beta 7.8, Plan style cards): each
      card in one line, its main choices first (e.g. Pole numbers: 1, 2, 3… for the whole project · numbers kept · colours by pole owner). */
  function plSums(P) {
    const on = (b) => (b ? 'on' : 'off'), c = numCfg(), set = (id, t) => { const d = $(id), x = d && d.querySelector(':scope > summary .secsum'); if (x) x.textContent = t; };
    const tidy = S.exp.dxfLabels === 'tidy', key = { off: '', boq: 'key under the BOQ tables', sheet: 'key on the LEGENDS sheet' }[P.num.rta.legend];
    set('stNum', [S.project ? (c.mode === 'owner' ? 'Each owner from 1' : '1, 2, 3… for the whole project') : '', S.project ? (c.keep ? 'numbers kept' : 'renumbered at each export') : '', P.num.rta.on ? 'colours by pole owner' : 'one colour', P.num.rta.on ? key : ''].filter(Boolean).join(' · '));
    set('stPole', `${tidy ? 'Tidy labels' : 'Standard labels'} · clamp types ${on(S.exp.dxfClampType !== false)} · pole ID ${{ auto: 'Auto', stack: 'CC over 123456', line: 'CC-123456' }[P.pole.idForm]}${[P.pole.idH, P.pole.ownH, P.pole.llH, P.span.h].some(Boolean) ? ' · your own sizes' : ''}${P.pole.llForm === 'one' ? ' · lat, long on one line' : ''}${(() => { const on = [['photos', P.lead.photo], ['pole details', P.lead.details], ['numbers', P.num.leader], ['IDs and labels', P.lead.labels]].filter((x) => x[1]).map((x) => x[0]); return on.length ? ` · lines to the pole from the ${on.length > 1 ? `${on.slice(0, -1).join(', ')} and ${on[on.length - 1]}` : on[0]}` : ''; })()}${!P.aclo.auto ? ' · automatic closures off' : ''}${!P.gnd.auto ? ' · automatic grounding off' : P.gnd.light ? ' · grounding on the light cables too' : ''}`); // ((stage 36, item 135) said when not as it comes: On, light cables Off) ((beta 7.11, Drawing tools) Lines to the pole)
    set('stCab', `${P.cab.on ? `Along each cable: ${runLbl(cabWords('F72'), 1) || 'nothing'}` : 'No cable names'}${P.cab.boxLoops ? ' · 20 m loops written' : ''}${P.clo.style === 'bubble' ? ' · closure labels in a bubble' : ''}`); // ((beta 7.11, Drawing tools) Closure labels)
    set('stId', `${P.id.bold ? 'Bold' : 'Normal'} · ${mmOf(P.id.h)} mm high`); // (beta 6.8, UX step 6: mm on the printed sheet, as its row)
    set('stCl', S.exp.dxfClampType === false ? 'Clamp types off (Pole details and span lengths)' : tidy ? 'In the pole block (Tidy labels)' : `${{ label: 'In the pole label', tag: 'Small box (tag)', callout: 'Box with a line (callout)' }[P.clamp.place]}${P.clamp.place !== 'label' ? ` · side ${{ auto: 'Auto', up: 'above', down: 'below', left: 'left', right: 'right' }[P.clamp.pos]}` : ''}`);
    set('stRoute', `${P.cab.route === 'straight' ? 'Straight from point to point' : 'Follows the road'} · allowance ${alTxt((pmeta().links || []).map((q) => ({ al: q[4] })))}`); // ((beta 7.16, Span allowance) in metres a span too; the spans with their own) // (2.45.1 / beta 6.9; (beta 7.8, Plan style cards): the cable's name is in Cable labels)
    set('stPh', `${phName(P.photo.size)} (${phTidyMm(P.photo.size)} mm) · ${geoOnPlan() ? 'the geotag stamp' : { off: 'no stamp', ll: 'stamped lat-long', addr: 'stamped lat-long + address' }[P.photo.stamp] || 'no stamp'}${P.lead.photo ? ' · a line to the pole' : ''}`); // ((beta 7.12, Drawing edit) Line to its pole off: said) ((beta 7.66) off by default: said when on)
    set('stCrowd', P.crowd.auto ? 'Fit automatically' : 'Leave as they are');
    set('stLm', `Icons ${on(P.crowd.icons)} · names ${{ room: 'where there is room', always: 'always', hide: 'hidden' }[P.crowd.marks]}`);
    set('stSite', `Name ${{ on: 'on the tower', top: 'top', side: 'side', bottom: 'bottom' }[P.site.name]} · ${P.site.move === 'point' ? 'kept at its point' : 'moved aside'} · ODF ${P.odf.place === 'auto' ? 'Auto' : P.odf.place}`);
    set('stVic', `Zoom ${on(P.vic.zoom)} · circle ${P.vic.area ? 'shown' : 'hidden'}`);
    set('stGrid', `Split ${P.grid.split ? `1/${P.grid.split}` : 'Auto'} · ${S.exp.dxfBoqGrid !== false ? 'BOQ table on each sheet' : 'no BOQ table'} · name ${{ tr: 'top right', tl: 'top left', br: 'bottom right', bl: 'bottom left' }[P.grid.pos]}${S.project ? ` · ${exSheetsOf(S.project) === 'on' ? 'existing cable sheets on' : 'new fiber scope only'}` : ''}`); // ((stage 29) Sheets for the existing cable)
    set('stFile', `${dxfMode() === 'tpl' ? (projTpl(S.project) ? 'This project’s template ✓' : S.dxfSeed ? 'Company template ✓' : 'Company plan, no template yet') : 'Simple drawing'} · UTM ${S.zone}N · loops in the PMI ${on(S.exp.pmiLoops !== false)}`);
  }
  /** A section of Plan style, a card or one in More settings, by its id (stNum…) or the tutorial's part (numbers, sheets, file…); null for none. */
  const plSec = (k) => { if (!k) return null; const d = $(k) || $(TUT_PLPART[k] || ''); return d && d.matches('#drwStyle details.stsec') ? d : null; };
  /** (beta 7.8, Plan style cards): one card open at a time: every card and section of More settings closed but those of keep (an array). */
  function plOne(keep) { const K = new Set((keep || []).filter(Boolean)); $('drwStyle').querySelectorAll('details.stsec[open]').forEach((d) => { if (!K.has(d)) d.open = false; }); }
  /** (Plan style cards; were the Basic and Advanced tabs, beta 6.7, UX step 4): a card, or a section of More settings (its id or the
      tutorial's part), opened and the others closed; more: More settings opened. The preview shows the part of the plan it changes (none
      opened: the street); keep: the scene stays (a label tapped on the preview). Returns the section opened, or null. */
  function plShow(sec, keep, more) {
    const d = plSec(sec);
    if (d) { plOne([d]); if (!d.open) d.open = true; }
    if (more || (d && d.closest('#plMore'))) $('plMore').open = true;
    if (!keep && d) DSP.setScene(d.dataset.scene ? d.dataset.scene.split(' ')[0] : DSP.scene()); // (Plan file has no part of its own: the scene stays)
    return d;
  }
  /** Plan style: sec, a card or a section of More settings (its id or the tutorial's part) to open and show; tab 'advanced' with no
      sec: More settings opened (the tutorial's planstyle:advanced; 'basic': the cards, as before). A fresh opening shows the cards, every
      one closed, from the top (the preview: the street). top (beta 6.7, UX step 5 fixes, round 2): nothing brought into view (Find a
      setting's turn). */
  function openStyle(tab, sec, top) {
    const more = tab === 'advanced' && !sec;
    if (toSheet('drwStyle')) { const d = plShow(sec, false, more), t = d || (more ? $('plMore') : null); setTimeout(() => { if (t && !top) DSP.toRow(t); }, 0); return; }
    renderDxfTpl(); syncExpUi(); renderNums();
    const side = stack.includes('drawing') && deskOn(); if (side && drwEd) drwEditSet(false); $('drwStyle').classList.toggle('side', side); if (side) document.body.classList.add('drwside'); // (beside the plan it would cover ✎'s route bar: ✎ ends first)
    DSP.reset(); if ($('plFindQ').value) { $('plFindQ').value = ''; plFindRender(); } plFindReset(); // (beta 6.7, UX step 5: Find a setting empty at each opening)
    plOne(null); $('plMore').open = false; DSP.setScene('street'); const d = plShow(sec, false, more), t = d || (more ? $('plMore') : null); renderStyle(); DSP.render(); openSheet('drwStyle');
    setTimeout(() => { const bd = $('drwStyle').querySelector('.dsbody'); if (bd) bd.scrollTop = 0; DSP.onScroll(); if (t && !top) DSP.toRow(t); }, 0); // (from the top, the preview large; a card asked: in view)
  }
  /** v2.42.28's Plan settings: Plan style, its cards (the old name kept for the tests and the tutorial's planset). */
  function openPlanSet() { openStyle(); }
  /* (beta 7.9, Plan style wide) the owner: "Allow the plan style to expand on browser mode giving users room for navigation and ease of view on the
     settings. side bar on a laptop browser is very small". Beside the Drawing on a computer, Plan style and Export are wide (index.html:
     --sidew; Plan style's preview beside its cards); Narrower in their top bar gives the Drawing its room back (400 px, as before), Wider
     the room again: kept on this computer (S.sideNarrow). A phone, or either screen opened away from the Drawing, does not change. */
  function sideWSync() {
    const nar = !!S.sideNarrow; document.body.classList.toggle('sidenarrow', nar);
    document.querySelectorAll('[data-sidew]').forEach((b) => {
      const t = nar ? 'Wider panel: more room for the settings' : 'Narrower panel: more room for the Drawing';
      b.querySelector('span').textContent = nar ? 'Wider' : 'Narrower'; b.setAttribute('aria-label', t); b.title = `${t} (kept on this computer)`;
      b.querySelector('path:last-child').setAttribute('d', nar ? 'M10 12h7' : 'M15 12H8'); b.querySelector('path:nth-child(2)').setAttribute('d', nar ? 'M15 7l-5 5 5 5' : 'M10 7l5 5-5 5');
    });
  }
  document.querySelectorAll('[data-sidew]').forEach((b) => b.addEventListener('click', () => { S.sideNarrow = !S.sideNarrow; persist(); sideWSync(); if (!$('drwStyle').hidden) requestAnimationFrame(() => DSP.onScroll()); LOG.info('side.width', { narrow: !!S.sideNarrow }); })); // (the preview: small again as the cards scroll, in the narrow panel)
  sideWSync();
  $('plRtaLink').addEventListener('click', () => { plShow('stNum'); setTimeout(() => DSP.toRow($('stRtaRow')), 0); }); // Owner colours and key › ((beta 7.8, Plan style cards): further down its card)
  // beta 7.6 / 2.45.8: Change › under Stamp on the plan's photos (the geotag stamp used): Export's Photos with their locations, its tick marked
  $('stPhStampGeoGo').addEventListener('click', () => {
    const mark = () => { xOpen('doPhotos', { focus: false }); const el = $('setStampPlan'); if (el) requestAnimationFrame(() => { try { el.closest('label').scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } catch (e) { /* old WebView */ } }); };
    if (toSheet('export')) { setTimeout(mark, 450); return; }
    exportPick = 'doPhotos'; $('exportBtn').click(); setTimeout(mark, 450);
  });
  $('plBanTplGet').addEventListener('click', () => { if (seedId()) { $('dxfTplGet').click(); return; } plShow('stFile'); setTimeout(() => DSP.toRow($('psTpl')), 0); }); // ((beta 7.8, Plan style cards): More settings › Plan file)
  $('plBanSimpleGo').addEventListener('click', () => { plShow('stFile'); setTimeout(() => DSP.toRow($('psKind')), 0); });
  $('psCA').addEventListener('change', () => { S.exp.dxfClampType = $('psCA').checked; persist(); renderStyle(); if (drw) drawDrawing(); toast(S.exp.dxfClampType ? 'Clamp types on the plan (e.g. CA 8-10)' : 'Clamp sizes only on the plan: the types stay in the BOQ, KMZ and CSV', 3000); });
  ['pmiLoops', 'dxfMode', 'setZone', 'dxfBoqGrid', 'dxfRoads', 'dxfHouses'].forEach((id) => $(id).addEventListener('change', () => setTimeout(() => { if (!$('drwStyle').hidden) renderStyle(); }, 0)));
  /* (stage 36, item 135) Automatic grounding and Light cables: grounding (S.plStyle.gnd: { auto, light }): the plan, the Drawing, the BOQ and the KMZ follow */
  const gndSet = (k, v) => { setPl('gnd', k, v); const G = plStyle().gnd; LOG.info('plan.gnd', G); toast(k === 'auto' ? (G.auto ? `Automatic grounding on: ${gndRule(G)}` : 'Automatic grounding off: the poles marked Grounding only') : `Light cables: grounding ${G.light ? 'on' : 'off'}`, 3000); if (drw) { try { drw.GA = gndAuto(projPoints(), drw.R, drw.LA); } catch (e) { LOG.warn('plan.gnd', errInfo(e)); } } if (drw && !$('drawing').hidden) { drawDrawing(); drwPhSoon(); } };
  $('psGnd').addEventListener('change', () => gndSet('auto', $('psGnd').checked));
  /* (beta 7.59) Automatic closures (S.plStyle.aclo.auto): On asks (cloKick 'on'); Off takes nothing off by itself: it offers to take off the boxes the app added */
  $('psClo').addEventListener('change', () => { setPl('aclo', 'auto', $('psClo').checked); const on = plStyle().aclo.auto; LOG.info('plan.aclo', { on }); cloMemo = null;
    toast(on ? 'Automatic closures on: the app asks to add the dummy NAP boxes and hybrid closures the plan needs (2 km of light cable, 4 km of any other)' : 'Automatic closures off: recommended only (Route check)', 3500);
    cloKick(on ? 'on' : 'off'); cloDrawNote(); if (routeMode) routeRefresh(); });
  $('stGndLight').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) gndSet('light', b.dataset.v === '1'); });
  $('psBoxLoop').addEventListener('change', () => { setPl('cab', 'boxLoops', $('psBoxLoop').checked); toast($('psBoxLoop').checked ? 'The 20 m loops at boxes and ODF entrances are written on the plan' : 'The loops at boxes and ODF entrances: counted, not written', 2500); }); // beta 6.7: one setting (S.plStyle.cab.boxLoops)
  $('goPlanStyle').addEventListener('click', () => openStyle()); // Settings › Exports and files › Plan style ›
  /* the one-time note (critic: never a dialog; only on a phone that had the old screens: a new install has S.plNotice set at start; not
     under automation, where it could cover what a test taps: force, the tests' own check of it) */
  function plNoticeShow(force) { if (S.plNotice && !force) return; if (!force && navigator.webdriver) return; S.plNotice = 1; persist(); $('drawPlNote').hidden = false; }
  $('drawPlNoteShow').addEventListener('click', () => { $('drawPlNote').hidden = true; openStyle('basic'); });
  $('drawPlNoteOk').addEventListener('click', () => { $('drawPlNote').hidden = true; });
  // beta 6.8 (UX step 6; reviewer): the note is put away by the first touch on the plan (pan, zoom, the Legend, a tool), as OK
  $('drawWrap').addEventListener('pointerdown', (e) => { for (const id of ['drawPlNote', 'drawFontNote']) { const n = $(id); if (!n.hidden && !n.contains(e.target)) n.hidden = true; } }, true); // ((beta 7.57, the template's fonts) and the fonts' note)
  /* (beta 7.57, the template's fonts) The owner: "When a template uses a font that isn't bundled, fall back to the closest family as today, and say so
     once per template: in the template check in Administration ("Fonts not bundled: XYZ.ttf, printed as Liberation Sans") and as a small note on the
     Drawing. Never fail the export because of a font." The plan shown has texts in fonts the app does not carry (its list's fonts, as its PDF names them):
     a small note over the Drawing, once for each template and what it says (S.fontSaid: their hashes, the last 20); put away by OK or the first touch on
     the plan. Not under automation unless a test asks (drwFontNoteAuto), as the note above. */
  let drwFontNoteAuto = !navigator.webdriver;
  function drwFontSay() {
    const n = $('drawFontNote'), L = drw && drw.ph && drw.ph.list, list = L && Array.isArray(L.fonts) ? L.fonts : []; // (list: the plan's display list as dxfpdf.js made it)
    if (!list.length || !window.GeFonts || !drwFontNoteAuto || $('drawing').hidden || !$('drawPlNote').hidden) return;
    const line = window.GeFonts.note(list, 3), k = strHash(`${psTpl()}|${line}`), said = Array.isArray(S.fontSaid) ? S.fontSaid : [];
    if (!line || said.includes(k)) return;
    S.fontSaid = [...said, k].slice(-20); persist(); $('drawFontNoteT').textContent = line; n.hidden = false;
    LOG.info('draw.fonts.note', { fonts: list.length }); // (how many: no font's name in the log)
  }
  $('drawFontNoteOk').addEventListener('click', () => { $('drawFontNote').hidden = true; });
  /* ---- beta 6.7 (UX step 5; spec §5 step 5; the owner: "Ensure every new feature to be on [the tutorial] to search it if needed"):
     Find a setting. Every row of Plan style carries its label (data-find; data-findx in Colours and sizes and the Simple drawing's
     own fields): the index is made from them once, and GESAA_TUTORIAL.settings ranks it with the Tutorial's word rules (other
     spellings, endings, short words at the start of a word). Plan style's Find a setting box lists them; the Tutorial's search
     shows the best ones first as "Setting · Sheet split (Tidy) · Plan style › Map sheets", Show me. A result opens its tab and
     section (and its Colours and sizes) and marks the row, as a label tapped on the preview does. ---- */
  let plIdx = null;
  /** [{ label, where, text, el, tab, sec, main, when, need, why, how }]: the rows of Plan style (Basic and Advanced) by their label, in
      the screen's order. need, why, how (beta 6.7, UX step 5 fixes; data-findneed, -findwhy, -findhow): a row the other choices hide
      (the Simple drawing's own rows while the company plan is made): the row that shows it (Kind of drawing), when it is used, what to do. */
  function plIndex() {
    if (plIdx) return plIdx;
    const words = (el) => { // its text nodes, a space between (chips side by side: Auto 1/1 1/2, not Auto1/11/2), less its help, reasons, values and rows
      const c = el.cloneNode(true); c.querySelectorAll('details.help, .dimwhy, .findwhy, output, .secsum, .qhelp, .nopv, [data-find], [data-findx]').forEach((x) => x.remove());
      const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) out.push(w.currentNode.nodeValue); return out.join(' ').replace(/\s+/g, ' ').trim();
    };
    // (beta 7.8, Plan style cards): where: Plan style › its card (a card itself: Plan style), or Plan style › More settings › its section; main: one of
    // the main choices (.plb, the rows of Basic before: the company standard's), first among equals
    plIdx = [...$('drwStyle').querySelectorAll('[data-find], [data-findx]')].filter((el) => el.closest('#plCards, #plMore')).map((el) => {
      const isSec = el.matches('details.stsec'), sec = isSec ? el : el.closest('details.stsec'), more = !!el.closest('#plMore'), nd = el.closest('[data-findneed]');
      const where = ['Plan style', more ? 'More settings' : '', !isSec && sec ? sec.dataset.find : '', el.closest('details.stcs') ? 'Colours and sizes' : ''].filter(Boolean).join(' › ');
      return { label: el.dataset.find || el.dataset.findx, where, text: isSec ? '' : words(el), el, sec: sec ? sec.id : '', main: el.classList.contains('plb'),
        when: /\btidy\b/.test(el.dataset.dim || '') ? 'Tidy' : el.closest('#dxfSimpleOpts') ? 'Simple drawing' : '', // (main: a main choice; when: Sheet split (Tidy) works with Tidy: GESAA_TUTORIAL.settings)
        need: nd ? nd.dataset.findneed : '', why: nd ? nd.dataset.findwhy || '' : '', how: nd ? nd.dataset.findhow || '' : '', offIf: nd ? nd.dataset.findoff || '' : '' };
    });
    return plIdx;
  }
  /** beta 6.7 (UX step 5 fixes; reviewer): the row is hidden by the other choices (the Simple drawing's own rows while the company plan
      is made: renderDxfTpl). A closed section or the other tab does not count: the row is opened. beta 6.7 (UX step 5 fixes, round 2;
      reviewer): told by the setting itself (data-findoff: PL_OFF), not by the screen: renderDxfTpl sets the screen only when Plan style
      or Export opens, so right after launch the Tutorial's search read the Simple drawing's rows as shown. The screen still tells for a
      row with no data-findoff. */
  const PL_OFF = { tpl: () => dxfMode() === 'tpl', // (data-findoff="tpl": hidden while Kind of drawing is the company plan)
    rta: () => { try { return !rhCfg(); } catch (e) { return false; } },
    look: () => !((pmeta(S.project).plook || {}).sd) /* (beta 7.84: the space between cables, while they are not side by side) */ }; // ((beta 7.28, find the RTA rows) data-findoff="rta": Hard to acquire RTA's rows, hidden while the proposed poles are off)
  const plOff = (e) => { if (e.offIf && PL_OFF[e.offIf]) return PL_OFF[e.offIf](); for (let x = e.el; x && !x.matches('#plCards, #plMore'); x = x.parentElement) if (x.hidden) return true; return false; };
  /** Where a row is, and when it is used if it is hidden now: Plan style › Plan file · only with the Simple drawing (beta 6.7). */
  const plWhere = (r) => (r.off && r.e.why ? `${r.e.where} · ${r.e.why}` : r.e.where);
  /** The settings for q, the best first: [{ e (the row), score, label (words in its label), strong (every word in its label or place),
      off (hidden now: plOff; of equal scores, the rows that can be used now first) }]. */
  function plFind(q) { // ((beta 7.72, D17) only the open project's groups: Common and its own type's; the common Automatic closures not on ODN
    const T = window.GESAA_TUTORIAL, net = S.project && !isAcc() ? netOf() : '', I = plIndex().filter((r) => { const g = r.el.closest('[data-net]'); return (!g || g.dataset.net === net) && !(net === 'odn' && PL_NOT_ODN.includes(r.el.id)); }); if (!T || !T.settings) return [];
    return T.settings(q, I).map((r) => ({ ...r, e: I[r.i], off: plOff(I[r.i]) })).sort((a, b) => b.score - a.score || a.off - b.off || a.i - b.i);
  }
  const PL_FIND_N = 8;
  /* (beta 7.16, Theme) Find a setting finds the app's Theme too (it is in Settings, not in Plan style): after Plan style's rows, where it is; a tap
     opens Settings with its row marked. */
  const APP_FIND = [{ label: 'Theme', where: 'Settings › Screen', text: `Light, Dark, Same as the ${DEV}, Outdoor: dark mode, light mode, night mode, dark theme, light theme, black background, appearance, outdoor, bright sun, sunlight, high contrast`, row: 'setThemeRow', ctl: 'setTheme' }];
  const appFind = (q) => { const T = window.GESAA_TUTORIAL; return T && T.settings ? T.settings(q, APP_FIND).map((r) => APP_FIND[r.i]) : []; };
  function appFindGo(e) {
    $('plFindQ').value = ''; plFindRender(); $('settingsBtn').click();
    setTimeout(() => { const row = $(e.row); if (!row || $('settings').hidden) return; row.scrollIntoView({ block: 'center' }); row.classList.add('sthl'); setTimeout(() => row.classList.remove('sthl'), 9000); try { $(e.ctl).focus({ preventScroll: true }); } catch (x) { /* an old browser */ } }, 120);
  }
  function plFindRender() {
    const inp = $('plFindQ'), box = $('plFindRes'), n = $('plFindN'), q = inp.value.trim(), T = window.GESAA_TUTORIAL, Q = q && T && T.query ? T.query(q) : null;
    box.innerHTML = '';
    if (!q) { box.hidden = true; n.textContent = ''; return; }
    const R = Q ? plFind(q) : [], A = Q ? appFind(q) : [], N = R.length + A.length; // ((beta 7.16, Theme) A: the app's own settings found)
    n.textContent = N ? `${N} setting${N === 1 ? '' : 's'} found${R.length > PL_FIND_N ? `: the best ${PL_FIND_N + A.length}` : ''}. Tap one to go to it.` : `No setting called “${q}”.`;
    R.slice(0, PL_FIND_N).forEach((r) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'plfr';
      const x = document.createElement('b'); tutRich(x, r.e.label, Q.mark); const w = document.createElement('small'); w.textContent = plWhere(r); if (r.off) w.className = 'off';
      b.append(x, w); b.addEventListener('click', () => plFindGo(r.e)); box.appendChild(b);
    });
    A.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'plfr'; b.dataset.app = e.row; const x = document.createElement('b'); tutRich(x, e.label, Q.mark); const w = document.createElement('small'); w.textContent = e.where; b.append(x, w); b.addEventListener('click', () => appFindGo(e)); box.appendChild(b); });
    const t = document.createElement('button'); t.type = 'button'; t.className = 'linkbtn plfrtut'; t.textContent = `Search the Tutorial for “${q}” ›`;
    t.addEventListener('click', () => { $('tutQ').value = q; openTutorial(); }); box.appendChild(t);
    box.hidden = false;
  }
  let plMarkT = 0, plPend = null; // (plPend: beta 6.7, UX step 5 fixes: the row asked for, hidden by Kind of drawing; marked once it shows)
  /** beta 6.7 (UX step 5 fixes): the note in the row marked in place of a hidden one (why, what to do), read with its control
      (aria-describedby); plWhy() takes it away. */
  function plWhy(row, text, ctl) {
    const old = $('plFindWhy');
    if (old) { document.querySelectorAll('[aria-describedby~="plFindWhy"]').forEach((c) => { const v = c.getAttribute('aria-describedby').split(' ').filter((x) => x && x !== 'plFindWhy').join(' '); if (v) c.setAttribute('aria-describedby', v); else c.removeAttribute('aria-describedby'); }); old.remove(); }
    if (!row || !text) return;
    const n = document.createElement('small'); n.id = 'plFindWhy'; n.className = 'findwhy'; n.setAttribute('role', 'status'); n.textContent = text; row.appendChild(n);
    if (ctl) ctl.setAttribute('aria-describedby', [ctl.getAttribute('aria-describedby'), 'plFindWhy'].filter(Boolean).join(' '));
  }
  /** The row found: its section and Colours and sizes opened, marked (orange, for 9 s) and brought in under the preview; focus on it.
      o (beta 6.7, UX step 5 fixes): note, a line shown in the row; focus, the control to focus instead of the row. */
  function plMark(el, o) {
    const root = $('drwStyle'); if (!el || root.hidden) return;
    for (let d = el.parentElement && el.parentElement.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) d.open = true;
    if (el.matches('details') && !el.open) el.open = true;
    if (!el.getClientRects().length) { const s = el.closest('details.stsec'); if (s) el = s; } // (beta 6.7, UX step 5 fixes: a row still hidden: its section, never nothing)
    root.querySelectorAll('.sthl').forEach((x) => x.classList.remove('sthl')); el.classList.add('sthl');
    plWhy(o && o.note ? el : null, o && o.note, o && o.focus);
    DSP.toRow(el); setTimeout(() => { if (el.classList.contains('sthl') && !root.hidden) DSP.toRow(el); }, 350); // (again once the preview has folded or not)
    const f = (o && o.focus) || (el.matches('details') ? el.querySelector(':scope > summary') : el); if (!f.matches('summary, button, input, select, a') && !f.hasAttribute('tabindex')) f.tabIndex = -1;
    try { f.focus({ preventScroll: true }); } catch (x) { /* an old browser */ }
    clearTimeout(plMarkT); plMarkT = setTimeout(() => el.classList.remove('sthl'), 9000);
  }
  /** A setting found (in Plan style or the Tutorial): Plan style opens on its tab and section (over the screen the Tutorial was opened
      on), the row marked. A row the other choices hide (beta 6.7, UX step 5 fixes; reviewer: Photo width, FOC % while the company plan
      is made): the row that shows it (Kind of drawing) is marked instead, with why and what to do; once it is changed, the row. */
  async function plFindGo(e) {
    if (!e || !e.el) return;
    while (['tutTopic', 'tutorial'].includes(tutTop())) await closeSheet();
    $('plFindQ').value = ''; plFindRender(); plFindReset(); // (beta 6.7, UX step 5 fixes, round 2: no mark or note left from before)
    const need = e.need && plOff(e) ? $(e.need) : null; // (from the setting itself: right after launch too, before renderDxfTpl has run)
    if (need) {
      const ns = need.closest('details.stsec'), name = e.when && e.label.endsWith(`(${e.when})`) ? e.label.slice(0, -(e.when.length + 2)).trim() : e.label;
      openStyle('', ns ? ns.id : ''); plPend = e; // ((beta 7.8, Plan style cards): its card, or More settings and its section)
      setTimeout(() => plMark(need, { note: `${name}: ${e.why}. ${e.how}`.trim(), focus: need.querySelector('select, input, button') }), 80);
      return;
    }
    plPend = null; openStyle('', e.sec);
    setTimeout(() => plMark(e.el), 80);
  }
  /** beta 6.7 (UX step 5 fixes): the Tutorial's More ›: Plan style (over the screen the Tutorial was opened on), Find a setting
      with the same words, every setting found listed. */
  async function plFindIn(q) {
    while (['tutTopic', 'tutorial'].includes(tutTop())) await closeSheet();
    // (beta 6.7, UX step 5 fixes, round 2; reviewer: Plan style used last on Advanced reopened its section and scrolled to it, the list
    // asked for 900 px or more above the screen: here, the tab used last but no section brought in, nothing marked, and from the top)
    plFindReset(); openStyle(undefined, '', true); $('plFindQ').value = q; plFindRender();
    setTimeout(() => { // (beta 6.7, UX step 5 fixes: focus on the first setting found, not lost to the page; no keyboard opened)
      const root = $('drwStyle'); if (root.hidden) return; const bd = root.querySelector('.dsbody'), f = $('plFindRes').querySelector('.plfr') || $('plFindQ');
      for (let k = 0; k < 2; k++) { if (bd) bd.scrollTop = 0; DSP.onScroll(); } // (beta 6.7 round 2: Find a setting and its results under the preview; twice: a folded preview unfolding at the top moves the list down by as much)
      try { f.focus({ preventScroll: true }); } catch (x) { /* an old browser */ }
      const shown = (el) => { const r = el.getBoundingClientRect(), b = bd ? bd.getBoundingClientRect() : { top: 0, bottom: innerHeight }, pc = $('dsPrevCol'), pb = pc && bd && bd.clientWidth < 720 ? pc.getBoundingClientRect().bottom : b.top; // (narrow: the preview over the list, as DSP.toRow)
        return r.height > 0 && r.top >= Math.max(b.top, pb) - 1 && r.bottom <= b.bottom + 1; };
      if (bd && !(shown($('plFindBox')) && shown(f))) DSP.toRow($('plFind')); // (beta 6.7 round 2: the box and its first result in view, never under the preview or the footer)
    }, 60);
  }
  /** Plan style opened afresh: no note, nothing asked, nothing marked (beta 6.7, UX step 5 fixes; round 2: the orange mark too). */
  function plFindReset() { plPend = null; plWhy(null); clearTimeout(plMarkT); $('drwStyle').querySelectorAll('.sthl').forEach((x) => x.classList.remove('sthl')); }
  $('dxfMode').addEventListener('change', () => { // (beta 6.7, UX step 5 fixes: after renderDxfTpl's own: the row asked for is shown now: marked; or the note goes)
    const e = plPend; plPend = null; if (!e || $('drwStyle').hidden) { plWhy(null); return; }
    if (!plOff(e)) setTimeout(() => plMark(e.el), 60); else plWhy(null);
  });
  $('plFindQ').addEventListener('input', plFindRender);
  $('plFindQ').addEventListener('keydown', (e) => {
    const first = $('plFindRes').querySelector('.plfr');
    if (e.key === 'Enter') { e.preventDefault(); if (first) first.click(); }
    else if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
    else if (e.key === 'Escape' && $('plFindQ').value) { e.preventDefault(); $('plFindQ').value = ''; plFindRender(); } // (else Esc closes the panel, as before)
  });
  $('plFindRes').addEventListener('keydown', (e) => { // the arrows go through the results; Esc back to the box
    const B = [...$('plFindRes').querySelectorAll('button')], k = B.indexOf(document.activeElement); if (k < 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = k + (e.key === 'ArrowDown' ? 1 : -1); if (j < 0) $('plFindQ').focus(); else if (B[j]) B[j].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); $('plFindQ').focus(); }
  });
  /* beta 6.7 (UX step 5): the ? of each Export row (in its You get line) and of each Plan style section (beside its title, open): the
     tutorial step that says the row's label (GESAA_TUTORIAL.help; data-tut: the topic tried first, then words of its own; a section:
     the step that also says the most of its rows), opened over the screen: Back comes back to it. */
  function qhelpFor(el) {
    const T = window.GESAA_TUTORIAL; if (!T || !T.help) return null;
    const tut = (el.closest('#export') && isAcc() && el.dataset.tutacc) || el.dataset.tut; // (beta 6.7, UX step 5 fixes: a row a PAT, cleanup or FAT shares with a survey: its acceptance step)
    const [topic, ...more] = String(tut || '').split(' ').filter(Boolean), rows = el.matches('details.stsec') ? [...el.querySelectorAll('[data-find]')].map((x) => x.dataset.find) : [];
    return T.help([el.dataset.find, ...rows, ...(more.length ? [more.join(' ')] : [])], { topic, admin: tutAdmin(), topics: tutTopics() });
  }
  function qhelpOpen(el) {
    const h = qhelpFor(el), t = h && tutTopics().find((x) => x.id === h.id);
    LOG.info('qhelp', { row: el.dataset.find, topic: h ? h.id : '', step: h ? h.step + 1 : 0 });
    if (!t) { $('tutQ').value = el.dataset.find || ''; openTutorial(); return; }
    openTutTopic(t, null, h.step);
  }
  document.querySelectorAll('#export .xcard[data-find], #drwStyle details.stsec[data-find]').forEach((el) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'qhelp'; b.textContent = '?';
    const named = () => { b.setAttribute('aria-label', `Help: ${el.dataset.find} (opens its step in the Tutorial)`); b.title = `How it works: ${el.dataset.find}`; };
    named(); new MutationObserver(named).observe(el, { attributes: true, attributeFilter: ['data-find'] }); // (beta 6.7, UX step 5 fixes: a label changed at run time, as a cleanup's Hand on to the FAT inspector)
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); qhelpOpen(el); });
    if (el.matches('details')) el.querySelector(':scope > summary').after(b);
    else { const g = el.querySelector(':scope > .xget'); if (g) g.prepend(b); else el.querySelector(':scope > .head').after(b); }
  });
  /** Export the plan: the Export screen with the DXF card only, over the Drawing (beside it on a computer). */
  let planExport = false;
  /** An open screen brought back to the top (the ones above it closed): true when it was open. */
  function toSheet(id) { if (!stack.includes(id)) return false; if (stack[stack.length - 1] !== id) closeSheet().then(() => toSheet(id)); return true; }
  function openPlanExport() { if (!permGate('plan', 'drawing')) return; if (toSheet('export')) return; if (drwEd && deskOn()) drwEditSet(false); exportPick = 'doDxf'; planExport = true; $('exportBtn').click(); } // (beta 6.7, UX step 3; critic: on a computer the docked panel would cover ✎'s route bar: ✎ ends first)
  $('dxfTplLoad').addEventListener('click', () => { $('dxfTplFile').value = ''; $('dxfTplFile').click(); });
  $('dxfTplFile').addEventListener('change', (e) => guard(async () => { const f = e.target.files[0]; if (!f) return; busy('Reading the plan template…'); try { await storeSeed(await f.text(), f.name, 'file'); } finally { busy(false); } }, 'Template not loaded'));
  /** v2.31: the admin's template, fetched and kept: the Android app through Android (Google Drive allows it); the website tries the
      same link and, when the browser is not allowed to read Google Drive, says how to get the file instead. quiet: no busy
      screen and no message (a download in the background). Returns true when the template is on the phone afterwards. */
  /** v2.32: the template through the online sheet (script v2.32): the website cannot read Google Drive itself, the sheet can.
      Null when there is no sheet or its script is older. */
  async function seedFromSheet(which) { // ((templates, company CEF template) which: 'cefseed' for the CEF template, sheet script v2.43.6)
    if (!viaSheet() || navigator.onLine === false) return null;
    const src = S.team.src, u = new URL(src.url);
    u.searchParams.set(which === 'cefseed' ? 'cefseed' : 'dxfseed', '1'); u.searchParams.set('key', src.key || ''); u.searchParams.set('v', APP_VER); u.searchParams.set('company', (S.user && S.user.company) || '');
    if (S.companyKey) u.searchParams.set('ckey', S.companyKey);
    let j = null;
    try { const r = await withTimeout(fetch(u.href, { cache: 'no-store', redirect: 'follow' }), 120000, 'The online sheet did not answer'); j = await r.json(); }
    catch (e) {
      if (!NATIVE) throw e;
      const r = await withTimeout(nativeCall('CapacitorHttp', 'request', { url: u.href, method: 'GET', responseType: 'json', headers: { 'User-Agent': APP_UA() }, connectTimeout: 20000, readTimeout: 120000 }), 120000, 'The online sheet did not answer');
      j = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    }
    if (j && j.ok && typeof j.text === 'string') return j;
    if (j && !j.ok && j.error && !/^(key|company key|action|no cef template)$/.test(j.error)) throw new Error(`Online sheet: ${j.error}`);
    return null; // an older sheet script: it does not send the template (v2.43.5 and older: not the CEF template)
  }
  async function downloadSeed(quiet) {
    const id = seedId(); if (!id && !viaSheet()) throw new Error('Your admin has not shared the plan template');
    if (!quiet) busy('Getting the plan template from your admin…');
    try {
      let text = '', sheetErr = null;
      try { const j = await seedFromSheet(); if (j) { await storeSeed(j.text, j.name || 'Template from your admin', 'drive', j.id, j); return true; } } catch (e) { sheetErr = e; LOG.warn('dxf.seed.sheet', errInfo(e)); }
      if (!id) { if (quiet) return false; throw sheetErr || new Error('Your admin has not shared the plan template'); }
      if (NATIVE) {
        const r = await withTimeout(nativeGet(driveDownloadUrl(id), {}, 'text'), 90000, 'Google Drive did not answer');
        if (r.status !== 200) throw new Error(`Google Drive answered HTTP ${r.status}`);
        text = typeof r.data === 'string' ? r.data : new TextDecoder().decode(nativeBytes(r.data));
      } else {
        if (quiet) return false; // in the background the website goes through the online sheet only (browsers may not read Drive)
        let r = null;
        try { r = await withTimeout(fetch(driveDownloadUrl(id), { credentials: 'omit' }), 60000, 'Google Drive did not answer'); } catch (e) { LOG.warn('dxf.seed.web', errInfo(e)); r = null; }
        if (!r || !r.ok) {
          busy(false);
          const why = sheetErr ? `\n\n(${sheetErr.message || sheetErr})` : viaSheet() ? '\n\nFor your admin: with the online sheet script v2.32 the template comes by itself.' : '';
          const how = await ask('Get the plan template', `This browser is not allowed to read the file from Google Drive by itself (the Android app can).\n\n1. Open in Drive and download the file.\n2. Come back and tap Load the downloaded file.\n\nIt stays on this ${DEV} afterwards.${why}`, [{ label: 'Cancel', value: '' }, { label: 'Load the downloaded file', value: 'load' }, { label: 'Open in Drive', value: 'drive', primary: true }]);
          if (how === 'drive') openExternal(driveViewUrl(id)); else if (how === 'load') { $('dxfTplFile').value = ''; $('dxfTplFile').click(); }
          return false;
        }
        text = await r.text();
      }
      if (/^\s*<!DOCTYPE html|<html/i.test(text.slice(0, 300))) throw new Error('Google Drive sent a web page instead of the template. Ask your admin to set the file’s sharing to “Anyone with the link”.');
      await storeSeed(text, 'Template from your admin (Google Drive)', 'drive', id);
      return true;
    } finally { if (!quiet) busy(false); }
  }
  /** The template ready for an export: on the phone, else downloaded now (and updated when the admin's link changed). */
  async function ensureSeed() {
    if (tplTestFor('geo')) { const t = await seedText(); if (t) return t; } // ((stage 11, templates) the testing template: on this phone, nothing to get)
    if (projTpl(S.project)) { const t = await seedText(S.project); if (t) return t; } // ((beta 7.57, matching shares) the template that came with this project: on this phone, nothing to get)
    if (seedBusy) await seedBusy.catch(() => {});
    let seed = await seedText(); const id = seedId();
    if ((!seed || seedStale()) && id && navigator.onLine !== false) {
      try { if (await downloadSeed(!!seed && !NATIVE)) seed = await seedText(); } catch (e) { if (!seed) throw e; LOG.warn('dxf.seed.update', errInfo(e)); }
    }
    return seed;
  }
  /** v2.32: the admin's template fetched in the background (website and app) as soon as the phone knows of it (company list or
      online sheet), and again when the admin shares a newer one, so the user never has to tap anything for it. */
  function seedInBackground() {
    if (seedBusy || (S.dxfSeed && !seedStale()) || !seedId() || navigator.onLine === false || S.exp.dxfMode === 'simple') return;
    if (!NATIVE && !viaSheet()) return; // the website reads Google Drive only through the sheet
    seedBusy = downloadSeed(true).catch((e) => { LOG.warn('dxf.seed.bg', errInfo(e)); return false; }).finally(() => { seedBusy = null; try { renderDxfTpl(); } catch (e) { /* not shown */ } try { drwNoPlanUi(); } catch (e) { /* not open */ } });
    try { renderDxfTpl(); } catch (e) { /* not shown */ } try { drwNoPlanUi(); } catch (e) { /* not open */ }
  }
  setTimeout(() => { try { seedInBackground(); } catch (e) { /* not ready */ } }, 8000);
  $('dxfTplGet').addEventListener('click', () => guard(() => downloadSeed(false), 'Template not downloaded'));
  /* ================= (templates, company CEF template) the CEF plan's template for the company =================
     The owner: "yes i want the CEF to be a dxf template same as the asplan", "replace the generic one but give me first a generic dxf as a
     starting point. Iwant this to be the standard for all my clients" and "downloading a template, editing it and loading it back; yes for
     admin". Every CEF plan is printed on a CEF template (modules/cef prints it: CefTpl): the company CEF template, else the app's own generic
     one (modules/cef/cef-template-generic.dxf, made by tools/cef-template from the frame the CEF drew before). The company CEF template is kept
     and shared as the plan template is: on the phone (IndexedDB packs '~cefseed', S.cefSeed { name, size, at, from: file | drive, id, kit }),
     its Google Drive link in Administration (pol().cefSeed) and the online sheet (cefseed=1, sheet script v2.43.6), fetched by the phones by
     themselves (an older sheet script: the Android app reads Drive itself). (stage 11, templates) Its controls moved to Administration › Plan
     templates (the CEF plan's Published and Testing slots, below); a client template's CEF sheet is no longer chosen per project. */
  // (function declarations: Plan style draws before this part of the app has run; its state on cefState(), not in a let)
  function cefState() { return cefState.s || (cefState.s = { busy: null, generic: null }); }
  /** The Drive id of the admin's CEF template: the one the list's online sheet names (its Settings → CEF template, else the link the admin
      phone sent it with the list: what its cefseed=1 sends), else the company list's own link (an older sheet script, or no sheet). */
  function cefSeedId() { try { return (S.cloud && S.team && S.team.src && S.cloud.src === S.team.src.url && S.cloud.cefSeed) || driveId(pol().cefSeed || '') || ''; } catch (e) { return ''; } }
  function cefSeedStale() { const i = S.cefSeed, id = cefSeedId(); return !!(i && id && (i.from !== 'drive' || (i.id && i.id !== id))); } // ((stage 11, templates) one loaded from a file: older than the one the admin shares)
  async function cefSeedText() { const r = await dbGet('packs', '~cefseed').catch(() => null); return r && typeof r.text === 'string' && r.text ? r.text : null; }
  /** The app's own generic CEF template (its text, read once). */
  async function cefGeneric() {
    const st = cefState(); if (st.generic) return st.generic;
    const r = await fetch('modules/cef/cef-template-generic.dxf', { cache: 'force-cache' });
    if (!r.ok) throw new Error(`the generic CEF template could not be read (HTTP ${r.status})`);
    const t = await r.text(); if (!/\bSECTION\b/.test(t.slice(0, 4000))) throw new Error('the generic CEF template could not be read');
    return (st.generic = t);
  }
  async function cefKit() { if (!window.GeDxfTpl) await loadScript('dxftpl.js'); if (!window.GeCefKit) await loadScript('modules/cef/cefkit.js'); return window.GeCefKit; }
  /** The CEF template checked (the CEF can be printed on it): { ok, problems, notes, kit }. */
  async function cefCheck(text) { const K = await cefKit(), G = await cefGeneric(), Sy = await synthReady().catch(() => null); return K.check(String(text || ''), window.GeDxfTpl, G, Sy); }
  const cefKitInfo = (ck) => (ck && ck.kit ? { kit: { styles: ck.kit.styles, layers: ck.kit.layers, north: ck.kit.north, key: ck.kit.key } } : {});
  /** A CEF template kept on this phone as the company's, when the CEF can be printed on it (else an error in plain words). Returns the check.
      ((stage 11, templates) info: the online sheet's answer: who published it, when, its client; info.look: its look, else read from it.) */
  async function storeCefSeed(text, name, from, id, info) {
    const ck = await cefCheck(text);
    if (!ck.ok) throw new Error(`This CEF template cannot be used: ${ck.problems.join(' ')}`);
    const look = info && info.look !== undefined ? info.look : await tplLookOfText(String(text)); // ((stage 11, templates) a template made from a client's file carries its look)
    await dbPut('packs', { k: '~cefseed', text: String(text) });
    S.cefSeed = { name: String(name || 'CEF template.dxf').slice(0, 80), size: String(text).length, at: new Date().toISOString(), from: from || 'file', id: from === 'drive' ? id || cefSeedId() : '', ...cefKitInfo(ck), ...tplPubInfo(info), ...(look ? { look } : {}) };
    persist(); LOG.info('cef.seed', { kb: Math.round(String(text).length / 1024), from: S.cefSeed.from, styles: ck.kit ? ck.kit.styles[0] : null });
    try { renderAdmTpl(); } catch (e) { /* not shown */ }
    return ck;
  }
  /** The admin's CEF template fetched and kept (as downloadSeed: the online sheet, else Google Drive). quiet: no busy screen, no question. */
  async function downloadCefSeed(quiet) {
    const id = cefSeedId(); if (!id && !viaSheet()) throw new Error('Your admin has not shared a CEF template');
    if (!quiet) busy('Getting the CEF template from your admin…');
    try {
      let text = '', sheetErr = null;
      try { const j = await seedFromSheet('cefseed'); if (j) { await storeCefSeed(j.text, j.name || 'CEF template from your admin', 'drive', j.id, j); return true; } } catch (e) { sheetErr = e; LOG.warn('cef.seed.sheet', errInfo(e)); }
      if (!id) { if (quiet) return false; throw sheetErr || new Error('Your admin has not shared a CEF template'); }
      if (NATIVE) {
        const r = await withTimeout(nativeGet(driveDownloadUrl(id), {}, 'text'), 90000, 'Google Drive did not answer');
        if (r.status !== 200) throw new Error(`Google Drive answered HTTP ${r.status}`);
        text = typeof r.data === 'string' ? r.data : new TextDecoder().decode(nativeBytes(r.data));
      } else {
        if (quiet) return false; // (the website reads Google Drive through the online sheet only)
        let r = null;
        try { r = await withTimeout(fetch(driveDownloadUrl(id), { credentials: 'omit' }), 60000, 'Google Drive did not answer'); } catch (e) { LOG.warn('cef.seed.web', errInfo(e)); r = null; }
        if (!r || !r.ok) {
          busy(false);
          const why = sheetErr ? `\n\n(${sheetErr.message || sheetErr})` : viaSheet() ? '\n\nFor your admin: with the online sheet script v2.43.6 the CEF template comes by itself.' : '';
          const how = await ask('Get the CEF template', `This browser is not allowed to read the file from Google Drive by itself (the Android app can). Until it comes, CEF plans are printed on the app's generic CEF template.${why}`, [{ label: 'Open in Drive', value: 'drive', primary: true }, { label: 'Cancel', value: false }]); // ((stage 11, templates) users load no template of their own)
          if (how === 'drive') openExternal(driveViewUrl(id));
          return false;
        }
        text = await r.text();
      }
      if (/^\s*<!DOCTYPE html|<html/i.test(text.slice(0, 300))) throw new Error('Google Drive sent a web page instead of the CEF template. Ask your admin to set the file’s sharing to “Anyone with the link”.');
      await storeCefSeed(text, 'CEF template from your admin (Google Drive)', 'drive', id);
      return true;
    } finally { if (!quiet) busy(false); }
  }
  /** The admin's CEF template fetched in the background as soon as the phone knows of it, and again when a newer one is shared. */
  function cefSeedInBackground() {
    const st = cefState(); if (st.busy || (S.cefSeed && !cefSeedStale()) || !cefSeedId() || navigator.onLine === false) return;
    if (!NATIVE && !viaSheet()) return;
    st.busy = downloadCefSeed(true).catch((e) => { LOG.warn('cef.seed.bg', errInfo(e)); return false; }).finally(() => { st.busy = null; try { renderAdmTpl(); } catch (e) { /* not shown */ } });
    try { renderAdmTpl(); } catch (e) { /* not shown */ }
  }
  setTimeout(() => { try { cefSeedInBackground(); } catch (e) { /* not ready */ } }, 9000);
  /** The CEF template a project's CEF plan is printed on: { kind (company, generic), name, text, look, client, note, test }. (stage 11, templates)
      The testing CEF template on this admin phone while Use the testing templates is on (test: its files say _TEST); else the company's, got
      first when the admin shares one this phone does not have yet (or a newer one); when it cannot be got, the generic one and a note. */
  async function cefTplNow(proj) { // (proj: ((beta 7.57, E17) the project whose CEF plan it is: the template that came with it first))
    const tt = tplTestFor('cef'); if (tt) { const x = await tplTestText('cef'); if (x) return { kind: 'company', name: `${tt.name} (testing)`, text: x, look: tt.look || null, client: tt.client || '', note: `${TPL_TEST_SAY}.`, test: true }; }
    { const P = projCefTpl(proj); // ((beta 7.57, the Dec 14 scan, E17) the company CEF template that came with the project: its CEF plans print as its sender's did
      if (P && P.generic) return { kind: 'generic', name: 'G-eSAA generic CEF template', text: await cefGeneric(), look: null, client: '', note: '', shared: true };
      if (P) { const r = await dbGet('packs', CEFS_PRE + P.hash).catch(() => null); if (r && typeof r.text === 'string' && r.text) return { kind: 'company', name: P.name || r.name || 'CEF template', text: r.text, look: r.look || null, client: P.client || '', note: '', shared: true }; } } // (not on the phone any more: this phone's own)
    let t = await cefSeedText(), note = '';
    if ((!t || cefSeedStale()) && cefSeedId() && navigator.onLine !== false) {
      try { const st = cefState(); if (st.busy) await st.busy.catch(() => {}); else await downloadCefSeed(true); t = await cefSeedText(); } catch (e) { LOG.warn('cef.seed.now', errInfo(e)); }
    }
    if (t) return { kind: 'company', name: (S.cefSeed && S.cefSeed.name) || 'Company CEF template', text: t, look: (S.cefSeed && S.cefSeed.look) || null, client: (S.cefSeed && S.cefSeed.client) || '', note: cefSeedStale() ? `A newer company CEF template is shared but could not be got yet: on the one this ${DEV} has.` : '' };
    if (cefSeedId()) note = `The company CEF template is not on this ${DEV} yet (it comes with a signal): on the generic one.`;
    return { kind: 'generic', name: 'G-eSAA generic CEF template', text: await cefGeneric(), look: null, client: '', note };
  }
  /** The CEF template as downloaded: its style kit completed (the kit pieces it lacks and the STYLE KEY from the generic one); none: the generic one. */
  async function cefTplDownText(t, name0) {
    const K = await cefKit(), G = await cefGeneric(); let text = '', name = '', added = null;
    if (t) { const r = K.complete(t, G, window.GeDxfTpl); text = r.text; added = r.added; name = `${String(name0 || 'CEF template').replace(/\.dxf$/i, '').replace(/[^\w .()-]+/g, '_').slice(0, 60)}.dxf`; }
    else { text = G; name = 'G-eSAA_CEF_template_generic.dxf'; }
    return { text, name, added };
  }
  /** Download (the admin, Administration › Plan templates › CEF plan › Published): the CEF template the phones use, the company's else the generic one,
      its style kit completed and its STYLE KEY. */
  async function cefTplDownload() {
    if (!tplAdminOk()) { toast('Ask your admin for the CEF template', 4500); return; }
    busy('Making the CEF template…'); let o;
    try { const t = await cefSeedText(); o = await cefTplDownText(t, S.cefSeed && S.cefSeed.name); LOG.info('cef.tpl.down', { kind: t ? 'company' : 'generic', kb: Math.round(o.text.length / 1024), ...(o.added ? { styles: o.added.styles.length, layers: o.added.layers.length, blocks: o.added.blocks.length, key: o.added.key } : {}) }); }
    finally { busy(false); }
    await shareFile(new Blob([o.text], { type: 'application/dxf' }), o.name, 'application/dxf');
    cefKitSaid(o.added);
  }
  function cefKitSaid(added) { if (added && (added.styles.length || added.layers.length || added.blocks.length || added.key)) toast(`Its style kit completed: ${[added.styles.length ? `${added.styles.length} text style${added.styles.length === 1 ? '' : 's'}` : '', added.layers.length ? `${added.layers.length} layer${added.layers.length === 1 ? '' : 's'}` : '', added.blocks.length ? 'the north arrow' : '', added.key ? 'the STYLE KEY sheet' : ''].filter(Boolean).join(', ')} added as the app prints them`, 6000); }
  /* ================= (beta 7.15, Client templates) =================
     The owner: "dxf for asplan and cef must be based from a template dxf. Context: client requires a different template with a different text
     font style, drawing style size and thickness. By changing the template dxf, the app can now accomodate plan creation from different clients
     using its template." and "add a dxf synthesizer that accepts and digest a dxf from other clients". A client's own DXF is digested on the
     phone (modules/synth/dxfsynth.js; nothing is uploaded) and reviewed. (stage 11, templates) The owner: "for the Asplan/Asbuilt and CEF templates,
     do not put it on drawing settings but rather put it on the admin settings only": what the review makes is now the TESTING template
     (Administration › Plan templates › Make from a client's file…), and the admin publishes it; projects no longer choose a client template.
     The 7.17 client templates (S.tpls [{ id, name, at, from, client, look, ok, cef }], their texts in IndexedDB 'packs' '~tpl:<id>': src, plan,
     cef, map, look, cefLook) are kept, not deleted: on an admin phone Plan templates lists them with Use as testing; elsewhere they are unused.
     A project's 7.17 choice (pmeta(proj).tpl) is left in its details and no longer read. */
  function tplKey(id) { return `~tpl:${id}`; }
  function tplList() { return Array.isArray(S.tpls) ? S.tpls : []; }
  function tplById(id) { return id ? tplList().find((t) => t.id === id) || null : null; }
  function tplGet(id) { return dbGet('packs', tplKey(id)).catch(() => null); }
  async function synthReady() { if (!window.GeDxfTpl) await loadScript('dxftpl.js'); if (!window.GeDxfPdf) await loadScript('dxfpdf.js'); if (!window.GeDxfSynth) await loadScript('modules/synth/dxfsynth.js'); return window.GeDxfSynth; }
