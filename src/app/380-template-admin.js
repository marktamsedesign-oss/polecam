  /* ================= (stage 11, templates) Administration › Plan templates =================
     The owner: "for the Asplan/Asbuilt and CEF templates, do not put it on drawing settings but rather put it on the admin settings only (globe in
     this case) to be adjusted as needed. this should make that template sync in on each user to be use by them. allow admin user to use a new
     template for testing and calibration without making an erroneous plan because of new template. there will be 4 dxf template. 2 for testing
     (Geo and CEF) to be use by admin user only and 2 for published template to be use by all user (Geo and CEF)."
     - Published (Geo: the company plan template, S.dxfSeed / packs '~dxfseed'; CEF: the company CEF template, S.cefSeed / '~cefseed'): what every
       phone of the company list uses, got as before (the online sheet, else the list's Google Drive link). Publish (one tap) sends the testing
       one to the online sheet (script v2.43.7: publishTemplate, with this phone's Admin key, as list saves): the sheet keeps it in its owner's
       Google Drive, its Settings row then names it, and every phone gets it (at start, Sync, Get it). The list is saved with its link too,
       because older apps read the list's link first. The fallback, a Google Drive link pasted (the 7.17 fields #admDxfSeed, #admCefSeed), works
       as before.
     - Testing (S.tplTest.geo / .cef { name, size, at, by, from: file | back | client | made, client, look, kit }, its text in packs '~tpltest:geo' /
       '~tpltest:cef'): on this admin phone only, never sent to users. Used for this phone's plans only while "Use the testing templates on this
       phone" (S.tplTestUse) is on: then the Drawing, Plan style, Export and the CEF export say TPL_TEST_SAY, and every file made on it says _TEST
       in its name, so a calibration plan is never taken for a real one ("without making an erroneous plan because of new template").
     Users have no template choices (Plan style's Template card is gone); the plan template still comes by itself (Plan file › Get it). */
  const TPL_TEST_SAY = 'Testing template: not published';
  const TPL_KINDS = { geo: { n: 'as-plan / as-built', id: 'Geo', plans: 'as-plans and as-builts' }, cef: { n: 'CEF plan', id: 'Cef', plans: 'CEF plans' } };
  /** An admin of the company list on this phone (who opens Administration: the admin phone, the admin company's staff with the PIN). */
  function tplAdminOk() { try { return !!S.team && canManage(); } catch (e) { return false; } }
  function tplTestOn() { return S.tplTestUse === true && tplAdminOk(); }
  /** The testing template of a kind this phone's plans use now (an admin phone, Use the testing templates on, one set), else null. */
  function tplTestFor(kind) { const t = S.tplTest && S.tplTest[kind]; return t && t.name && tplTestOn() ? t : null; }
  async function tplTestText(kind) { const r = await dbGet('packs', `~tpltest:${kind}`).catch(() => null); return r && typeof r.text === 'string' && r.text ? r.text : null; }
  /** '_TEST' for the name of a file made with a testing template of one of these kinds, else ''. */
  function tplTestTag(...kinds) { return kinds.some((k) => tplTestFor(k)) ? '_TEST' : ''; }
  /** The name of a file made with a testing template: _TEST before its extension (once). */
  const tplTestName = (n) => (/_TEST(\.[A-Za-z0-9]+)?$/.test(n) ? n : String(n).replace(/(\.[A-Za-z0-9]+)?$/, (x) => `_TEST${x || ''}`));
  /** Who sets a template on this phone (shown with the slot). */
  const tplWho = () => [S.user && S.user.name, S.user && S.user.email].filter(Boolean).join(' · ').slice(0, 120);
  /** What the online sheet says of a published template (sheet v2.43.7: pub, by, at, client), kept with it. */
  function tplPubInfo(j) { const c = (v, n) => String(v == null ? '' : v).trim().slice(0, n); return j && j.pub ? { by: c(j.by, 120), pub: c(j.at, 30), ...(j.client ? { client: c(j.client, 80) } : {}) } : {}; }
  /** The look a template carries (the synthesizer's G-ESAA_LOOK: one made from a client's file), else null (a company template: the plan as before). */
  async function tplLookOfText(text) { if (typeof text !== 'string' || text.indexOf('G-ESAA_LOOK') < 0) return null; try { const G = await synthReady(); return G.lookOf(text) || null; } catch (e) { LOG.warn('tpl.look', errInfo(e)); return null; } }
  /** The look of the plan template this phone's as-plans use (the testing one while used, else the company's), or null: the plan as before. */
  async function tplLookOf() { const t = tplTestFor('geo'); if (t) return t.look || null; const P = projTpl(S.project); if (P) return P.look || null; /* ((beta 7.57, matching shares) the template that came with the open project) */ return (S.dxfSeed && S.dxfSeed.look) || null; }
  /** The client named with that template (a template made from a client's file), for the title block's Client field. */
  function tplClientNow() { const t = tplTestFor('geo'), P = t ? null : projTpl(S.project); return t ? t.client || '' : P ? P.client || '' : (S.dxfSeed && S.dxfSeed.client) || ''; }
  /** A testing template kept on this phone: a plan template the builder fills (seedOk), a CEF template the CEF prints on (checked, unless meta.checked:
      made and checked by the review). meta: { name, from, client, look (undefined: read from it) }. */
  async function tplTestSet(kind, text, meta) {
    text = String(text || ''); const m = meta || {}; let ck = null;
    if (kind === 'geo') { if (!seedOk(text)) throw new Error('This is not a G-eSAA plan template (no @@ fields or no GEO sheet). A client\'s own template or finished plan: use Make from a client\'s file….'); }
    else if (!m.checked) { ck = await cefCheck(text); if (!ck.ok) throw new Error(`This CEF template cannot be used: ${ck.problems.join(' ')}`); }
    const look = m.look !== undefined ? m.look : await tplLookOfText(text);
    await dbPut('packs', { k: `~tpltest:${kind}`, text });
    S.tplTest = { ...(S.tplTest && typeof S.tplTest === 'object' ? S.tplTest : {}), [kind]: { name: String(m.name || 'template.dxf').slice(0, 80), size: text.length, at: new Date().toISOString(), by: tplWho(), from: m.from || 'file', ...(m.client ? { client: String(m.client).slice(0, 80) } : {}), ...(look ? { look } : {}), ...cefKitInfo(ck) } };
    persist(); LOG.info('tpl.test.set', { kind, kb: Math.round(text.length / 1024), from: m.from || 'file', look: !!look });
    tplTestChanged();
    return ck;
  }
  /** After the testing templates or Use them changed: Plan templates, the banners, Plan style. */
  function tplTestChanged() {
    try { renderAdmTpl(); } catch (e) { /* not shown */ }
    try { tplTestBanners(); } catch (e) { /* not shown */ }
    try { if (!$('drwStyle').hidden) renderStyle(); } catch (e) { /* not open */ }
    try { if (drw && !$('drawing').hidden) drwPhSoon(50); } catch (e) { /* no Drawing */ }
  }
  /** The plain banners ("Testing template: not published") where plans are made and shown: Plan style, the Drawing, Export's plan card. */
  function tplTestBanners() {
    const on = !!(tplTestFor('geo') || tplTestFor('cef')), g = tplTestFor('geo');
    const ban = $('plBanTest'); if (ban) { ban.hidden = !on; ban.querySelector('span').textContent = `${TPL_TEST_SAY}${g ? ` (${g.name})` : ''}: this ${DEV}'s plans say TEST.`; }
    const dw = $('drawTestBan'); if (dw) dw.hidden = !on;
  }
  async function tplTestClear(kind) {
    const T = (S.tplTest || {})[kind]; if (!T) return;
    if (!(await ask(`Clear the testing ${TPL_KINDS[kind].n} template?`, `${T.name} is deleted from this ${DEV}. ${tplTestFor(kind) ? `This ${DEV}'s ${TPL_KINDS[kind].plans} go back to the published template.` : ''}`.trim(), [{ label: 'Cancel', value: false }, { label: 'Clear', value: true, primary: true }]))) return;
    await dbDel('packs', `~tpltest:${kind}`).catch(() => {});
    const o = { ...(S.tplTest || {}) }; delete o[kind]; S.tplTest = o; persist(); LOG.info('tpl.test.clear', { kind });
    tplTestChanged(); toast('Testing template cleared', 2500);
  }
  /** (beta 7.57, the template's fonts) The owner: say "once per template: in the template check in Administration ("Fonts not bundled: XYZ.ttf, printed
   *  as Liberation Sans")". texts: the DXFs checked (the made-up plan drawn on the template, else the template; its CEF sheet): the fonts their texts are
   *  in that the app does not carry (dxfpdf.js fontsOf, as the PDF names them), in one line; '' when every one is bundled. Never throws: a font never
   *  stops a template. */
  async function tplFontsLine(texts) {
    try {
      if (!window.GeDxfPdf) await loadScript('dxfpdf.js'); const m = new Map();
      for (const t of texts) if (t) for (const x of window.GeDxfPdf.fontsOf(t, { used: true }).miss) m.set(String(x.font).toLowerCase(), x);
      return m.size && window.GeFonts ? window.GeFonts.note([...m.values()]) : '';
    } catch (e) { LOG.warn('tpl.fonts', errInfo(e)); return ''; }
  }
  /** Load a DXF… (testing): the plan template as Plan file's Load template file takes it (the prepared seed: @@ fields, a GEO sheet), the CEF template
      checked as before (a sheet CEF the CEF can be printed on). back: Load it back… (a template downloaded here and edited in AutoCAD): the plan
      template read and checked as 7.17's round trip did (tidied as a client's DXF is, a made-up plan drawn on it). */
  async function tplTestLoad(kind, f, back) {
    if (!tplAdminOk()) { toast('Only the admin sets the plan templates (Admin settings)', 4500); return; }
    const K = TPL_KINDS[kind];
    busy('Reading the template…'); let rd = null, ck = null, look, kit = null;
    try {
      const G = await synthReady(); await sleep(30); rd = G.read(new Uint8Array(await f.arrayBuffer()));
      if (rd.ok && kind === 'geo' && back) {
        try { rd.text = G.tidy(rd.text).text; } catch (e) { rd = { ok: false, error: e.message || String(e) }; } // (tidied as a client's DXF is: what AutoCAD would mend)
        if (rd.ok) { look = G.lookOf(rd.text); busy('Checking it: a made-up plan drawn on it…'); await sleep(30); ck = G.check({ plan: rd.text, look, cef: null, notes: [] }, {}, { softLayers: true }); try { if (typeof window.GeDxfTpl.kitOf === 'function') kit = window.GeDxfTpl.kitOf(rd.text); } catch (e) { kit = null; } }
      }
    } finally { busy(false); }
    if (!rd.ok) { await ask('This file cannot be used', rd.error, [{ label: 'OK', value: true, primary: true }]); return; }
    if (ck && !ck.ok) { LOG.info('tpl.back', { ok: false, problems: ck.problems.length }); await ask('This template cannot be used', `${ck.problems.join('\n')}\n\nIn AutoCAD: keep its GEO sheet, its square map viewport and its @@ fields; save it as DXF (2000 or later).`, [{ label: 'OK', value: true, primary: true }]); return; }
    if (kind === 'geo' && !seedOk(rd.text)) { await ask('This is not a G-eSAA plan template', 'It has no @@ fields or no GEO sheet. A client\'s own template or a finished plan of theirs: use Make from a client\'s file… (the app makes the template from it). The company\'s AutoCAD template: the seed made from it by tools/dxf-seed.', [{ label: 'OK', value: true, primary: true }]); return; }
    const T = (S.tplTest || {})[kind];
    if (T && !(await ask(`Replace the testing ${K.n} template?`, `${f.name} replaces ${T.name} (the testing template on this ${DEV}).`, [{ label: 'Cancel', value: false }, { label: 'Replace', value: true, primary: true }]))) return;
    busy('Checking the template…'); let c2 = null;
    try { c2 = await tplTestSet(kind, rd.text, { name: f.name, from: back ? 'back' : 'file', ...(look !== undefined ? { look } : {}) }); } finally { busy(false); }
    const kitS = kit && Array.isArray(kit.text) ? ` Its style kit: ${kit.text.filter((x) => x.has).length} of ${kit.text.length} text styles, ${(kit.layers || []).filter((x) => x.has).length} of ${(kit.layers || []).length} layers.`
      : c2 && c2.kit ? ` Its style kit: ${c2.kit.styles[0]} of ${c2.kit.styles[1]} text styles, ${c2.kit.layers[0]} of ${c2.kit.layers[1]} layers${c2.kit.north ? ', the north arrow' : ''}${c2.kit.key ? ', the STYLE KEY' : ''}.` : '';
    const fl = await tplFontsLine([ck && ck.built ? ck.built.text : rd.text]); // ((beta 7.57, the template's fonts) the fonts it uses that the app does not carry)
    const notes = [...(ck ? ck.notes.filter((t) => !/^Made-up plan:/.test(t)) : []), ...(c2 ? c2.notes : []), ...(fl ? [fl] : [])];
    LOG.info(back ? 'tpl.back' : 'tpl.test.load', { kind, ok: true, kit: !!(kit || (c2 && c2.kit)), ...(fl ? { fonts: 1 } : {}) });
    await ask('Testing template ready', `${f.name}${ck ? ': a made-up plan was drawn on it, no problem found' : ''}.${kitS}${notes.length ? `\n${notes.join('\n')}` : ''}\n\n${tplTestFor(kind) ? `This ${DEV}'s ${K.plans} use it now (TEST in their file names).` : `Tick Use the testing templates on this ${DEV} to make plans with it here.`} Publish it when it is right.`, [{ label: 'OK', value: true, primary: true }]);
  }
  /** Make from a client's file… (testing): the 7.17 digester (their empty template or a finished plan, the review, the made-up plan), saved as the testing template. */
  function tplTestMake(kind, f) { if (!tplAdminOk()) { toast('Only the admin makes the plan templates (Admin settings)', 4500); return Promise.resolve(); } return tplAddFile(f, kind); }
  const tplFileName = (name) => `${String(name || 'template').replace(/\.dxf$/i, '').replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'template'}_template.dxf`;
  /** A plan template as downloaded: with its style kit and STYLE KEY sheet (GeDxfTpl.withKit) and where it came from (GeDxfSynth.tagTemplate). → { name, text, kit } */
  async function tplDownGeo(text, name) {
    const G = await synthReady(), T = window.GeDxfTpl; let k = text, kit = false;
    if (T && typeof T.withKit === 'function') { try { k = T.withKit(text, { name }); kit = true; } catch (e) { LOG.warn('tpl.kit', errInfo(e)); } }
    return { name: tplFileName(String(name).replace(/\s*\((client|company)\)$/i, '')), text: G.tagTemplate(k, { kind: 'company', name }), kit }; // (the tag: a company template; Load it back puts it in the testing slot)
  }
  /** Download (a slot): the published or the testing template of a kind, to edit in AutoCAD (its kit and STYLE KEY, the 7.17 round trip). */
  async function tplSlotDownload(kind, which) {
    if (!tplAdminOk()) { toast('Ask your admin: only the admin downloads the templates', 4500); return; }
    if (kind === 'cef' && which === 'pub') { await cefTplDownload(); return; }
    busy('Preparing the template…'); let o = null, added = null;
    try {
      await sleep(30);
      if (kind === 'geo') {
        const P = which === 'test' ? (S.tplTest || {}).geo : S.dxfSeed, t = which === 'test' ? await tplTestText('geo') : ((await dbGet('packs', SEED_KEY).catch(() => null)) || {}).text;
        if (!t) throw new Error(which === 'test' ? `No testing template on this ${DEV}` : `No company template on this ${DEV} yet`);
        o = await tplDownGeo(t, (P && P.name) || 'Company template');
      } else { const T = (S.tplTest || {}).cef, t = await tplTestText('cef'); if (!t) throw new Error(`No testing CEF template on this ${DEV}`); const r = await cefTplDownText(t, T && T.name); o = { name: r.name, text: r.text, kit: true }; added = r.added; }
    } finally { busy(false); }
    const blob = new Blob([o.text], { type: 'application/dxf' });
    if (NATIVE) { const r = await nativeSave({ blob, name: o.name }); toast(`Saved to ${r.where}${o.kit ? '' : ' (its style kit is added when the app has it)'}`, 5000); } else saveBlob(blob, o.name);
    if (added) cefKitSaid(added);
    LOG.info('tpl.down', { kind, which, kb: Math.round(o.text.length / 1024), kit: !!o.kit });
  }
  /** Publish (testing → published, asked first naming what changes for everyone): sent to the online sheet (v2.43.7), then this phone's published
      template is it, and the company list is saved with its link (older apps read the list's link first). */
  async function tplPublish(kind) {
    const K = TPL_KINDS[kind], T = (S.tplTest || {})[kind];
    if (!tplAdminOk()) { toast('Only the admin publishes the plan templates', 4500); return; }
    if (!T) { toast('No testing template to publish', 3000); return; }
    const url = (admDraft && admDraft.src && admDraft.src.url) || (S.team && S.team.src && S.team.src.url) || '';
    if (!url || !admKeyed()) { await ask('Publish needs the online sheet', `Publishing sends the template through the company list's online Google Sheet (its script v2.43.7 or later), with the sheet's Admin key on this ${DEV} (Online Google Sheet, below). Without it: Download the testing template, put it on Google Drive (shared: Anyone with the link) and paste its link under Published.`, [{ label: 'OK', value: true, primary: true }]); return; }
    if (navigator.onLine === false) { toast('Publishing needs a signal', 4000); return; }
    const text = await tplTestText(kind); if (!text) throw new Error(`The testing template is not on this ${DEV} any more`);
    const P = kind === 'geo' ? S.dxfSeed : S.cefSeed, list = (S.team && S.team.name) || 'the company list';
    const go = await ask(`Publish the ${K.n} template?`, `${T.name} becomes the ${K.n} template of every phone of ${list}: each gets it by itself (at its next start or Sync) and prints its ${K.plans} on it from then on.${kind === 'geo' ? ' Phones with an older G-eSAA get it too.' : ''}${P ? `\n\nThe one published now (${P.name}) is kept in the Google Drive folder "G-eSAA templates" of the online sheet's owner, renamed "… (replaced <date>)": you can go back to it.` : ''}\n\nThe company list is then saved and shared with its link (with the changes made on this screen).`, [{ label: 'Cancel', value: false }, { label: 'Publish', value: true, primary: true }]);
    if (!go) return;
    busy('Publishing the template…'); let j = null;
    try { j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...admBody({}), action: 'publishTemplate', kind, name: T.name, text, by: tplWho(), client: T.client || '' }) }, null, 300000); }
    catch (e) { j = { ok: false, error: e.message || String(e) }; }
    finally { busy(false); }
    if (!j || !j.ok) { LOG.warn('tpl.publish.fail', { kind, error: String((j && j.error) || '').slice(0, 120) }); await ask('Not published', j && j.error === 'action' ? 'The online sheet\'s script is older: update it to v2.43.7 (paste it, Save, run setup once and allow Google Drive; Deploy → Manage deployments → Edit → New version), then publish again.' : j && j.error === 'key' ? `The online sheet refused this ${DEV}\'s Admin key (Online Google Sheet, below).` : `The online sheet answered: ${(j && j.error) || 'nothing'}.`, [{ label: 'OK', value: true, primary: true }]); return; }
    const info = { pub: true, at: j.at, by: j.by, client: T.client || '', look: T.look || null };
    if (kind === 'geo') await storeSeed(text, j.name || T.name, 'drive', j.id, info); else await storeCefSeed(text, j.name || T.name, 'drive', j.id, info);
    if (S.cloud && S.cloud.src === url) { S.cloud[kind === 'geo' ? 'dxfSeed' : 'cefSeed'] = j.id; persist(); } // (the sheet names it from now on)
    LOG.info('tpl.publish', { kind, kb: Math.round(text.length / 1024), replaced: !!j.replaced });
    const link = j.link || `https://drive.google.com/file/d/${j.id}/view`; $(kind === 'geo' ? 'admDxfSeed' : 'admCefSeed').value = link;
    renderAdmTpl();
    toast(`${T.name}: published ✓ Saving the company list with its link…`, 4000);
    $('admSave').click(); // (the list's version with the link: older apps read the list's link before the sheet's)
  }
  /** Use as testing: a 7.17 client template kept on this phone (its as-plan, and its CEF sheet when it has one), as the testing template(s). */
  async function tplOldUse(id) {
    const t = tplById(id), r = await tplGet(id); if (!t || !r || !r.plan) throw new Error(`This template is not on this ${DEV} any more`);
    const has = (k) => !!(S.tplTest && S.tplTest[k]), both = !!r.cef;
    if (!(await ask(`Use ${t.name} as testing?`, `Its as-plan${both ? ' and its CEF sheet become the testing templates' : ' becomes the testing template'} on this ${DEV}${has('geo') || (both && has('cef')) ? ', in place of the testing ones there now' : ''}. Projects no longer choose a client template: publish it to give it to everyone.`, [{ label: 'Cancel', value: false }, { label: 'Use as testing', value: true, primary: true }]))) return;
    const cl = r.client || t.client || '';
    await tplTestSet('geo', r.plan, { name: t.name, from: 'client', client: cl, look: r.look || t.look || null });
    if (both) await tplTestSet('cef', r.cef, { name: t.name, from: 'client', client: cl, look: r.cefLook || r.look || null, checked: true });
    toast(`${t.name}: the testing template${both ? 's' : ''} ✓`, 3000);
  }
  async function tplOldRemove(id) {
    const t = tplById(id); if (!t) return;
    if (!(await ask(`Remove ${t.name}?`, `It is deleted from this ${DEV} (a client template of beta 7.17: projects no longer use it).`, [{ label: 'Cancel', value: false }, { label: 'Remove', value: true, primary: true }]))) return;
    S.tpls = tplList().filter((x) => x.id !== id); if (S.tplLast === id) S.tplLast = ''; persist();
    await dbDel('packs', tplKey(id)).catch(() => {});
    LOG.info('tpl.remove', { old: true }); renderAdmTpl(); toast('Template removed', 2500);
  }
  const tplKb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
  /** A slot in words: its name, size, date and who set it. */
  function tplSlotSay(i, stale) {
    const who = i.by ? `by ${i.by}` : i.from === 'drive' ? 'from the online sheet' : i.from === 'client' ? `from a client template of this ${DEV}` : `loaded on this ${DEV}`;
    return `${i.name} · ${tplKb(i.size)} · ${String(i.pub || i.at || '').slice(0, 10)} · ${who}${i.client ? ` · client ${i.client}` : ''}${stale ? ' · a newer one is shared' : ''}`;
  }
  /** Administration › Plan templates: the four slots, Use the testing templates, the 7.17 client templates of this phone. */
  function renderAdmTpl() {
    if (!$('admTplBox')) return;
    $('admTplTest').checked = S.tplTestUse === true;
    for (const kind of ['geo', 'cef']) {
      const K = TPL_KINDS[kind], geo = kind === 'geo', P = geo ? S.dxfSeed : S.cefSeed, T = (S.tplTest || {})[kind], id = geo ? seedId() : cefSeedId(), stale = geo ? seedStale() : cefSeedStale(), getting = geo ? !!seedBusy : !!cefState().busy;
      $(`admTpl${K.id}PubSum`).textContent = getting ? 'Getting it from the online sheet…' : P ? tplSlotSay(P, stale) : id ? `Shared: not on this ${DEV} yet (Get it).` : geo ? 'None yet: publish a testing template (or paste a Google Drive link below).' : 'None: CEF plans are printed on the app\'s generic CEF template.';
      $(`admTpl${K.id}PubGet`).hidden = !id || (!!P && !stale); $(`admTpl${K.id}PubGet`).disabled = getting; $(`admTpl${K.id}PubGet`).textContent = stale ? 'Get the newer one' : 'Get it';
      $(`admTpl${K.id}PubDown`).disabled = geo && !P; $(`admTpl${K.id}PubDown`).textContent = !geo && !P ? 'Download the generic one' : 'Download';
      $(`admTpl${K.id}TestSum`).textContent = T ? `${tplSlotSay(T)}${tplTestFor(kind) ? ` · this ${DEV}\'s plans use it now` : ''}` : 'None: Load a DXF, or make one from a client\'s file.';
      ['Down', 'Back', 'Publish', 'Clear'].forEach((b) => { $(`admTpl${K.id}${b}`).disabled = !T; });
    }
    const L = tplList(), box = $('admTplOldList'); $('admTplOld').hidden = !L.length; box.innerHTML = '';
    L.forEach((t) => {
      const d = document.createElement('div'); d.className = 'tplit'; d.dataset.id = t.id; d.innerHTML = '<b></b><small></small><div class="row"></div>';
      d.querySelector('b').textContent = t.name;
      d.querySelector('small').textContent = `${t.from && t.from.file ? `From ${t.from.file}` : 'Client template'}${t.fin ? ' (a finished plan)' : ''}${t.edited ? ' · edited in AutoCAD' : ''} · ${String(t.at || '').slice(0, 10)} · ${t.cef ? 'as-plan and CEF' : 'as-plan only'}`;
      const row = d.querySelector('.row'), btn = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn small${cls ? ` ${cls}` : ''}`; b.textContent = label; b.addEventListener('click', fn); row.appendChild(b); };
      btn('Use as testing', () => guard(() => tplOldUse(t.id), 'Not used'), 'primary'); btn('Remove', () => guard(() => tplOldRemove(t.id), 'Not removed'));
      box.appendChild(d);
    });
    tplTestBanners();
  }
  $('admTplTest').addEventListener('change', () => { S.tplTestUse = $('admTplTest').checked; persist(); LOG.info('tpl.test.use', { on: S.tplTestUse }); tplTestChanged(); });
  for (const kind of ['geo', 'cef']) {
    const P = `admTpl${TPL_KINDS[kind].id}`, pick = (id) => { $(id).value = ''; $(id).click(); };
    $(`${P}Load`).addEventListener('click', () => pick(`${P}LoadFile`));
    $(`${P}Make`).addEventListener('click', () => pick(`${P}MakeFile`));
    $(`${P}Back`).addEventListener('click', () => pick(`${P}BackFile`));
    $(`${P}LoadFile`).addEventListener('change', (e) => guard(async () => { const f = e.target.files[0]; if (f) await tplTestLoad(kind, f, false); }, 'Template not loaded'));
    $(`${P}MakeFile`).addEventListener('change', (e) => guard(async () => { const f = e.target.files[0]; if (f) await tplTestMake(kind, f); }, 'Template not made'));
    $(`${P}BackFile`).addEventListener('change', (e) => guard(async () => { const f = e.target.files[0]; if (f) await tplTestLoad(kind, f, true); }, 'Template not loaded'));
    $(`${P}Down`).addEventListener('click', () => guard(() => tplSlotDownload(kind, 'test'), 'Template not downloaded'));
    $(`${P}Publish`).addEventListener('click', () => guard(() => tplPublish(kind), 'Template not published'));
    $(`${P}Clear`).addEventListener('click', () => guard(() => tplTestClear(kind), 'Not cleared'));
    $(`${P}PubDown`).addEventListener('click', () => guard(() => tplSlotDownload(kind, 'pub'), 'Template not downloaded'));
    $(`${P}PubGet`).addEventListener('click', () => guard(async () => { if (kind === 'geo') await downloadSeed(false); else await downloadCefSeed(false); renderAdmTpl(); }, 'Template not downloaded'));
  }
  /** A client's DXF: read (a DWG, a binary DXF… refused, saying how to save it), digested, the review opened with its choices made.
      ((stage 11, templates) slot: the testing template it becomes, geo or cef.) */
  async function tplAddFile(f, slot) {
    busy('Reading the client\'s template…'); let rd, dg;
    try {
      const G = await synthReady(); await sleep(30);
      rd = G.read(new Uint8Array(await f.arrayBuffer()));
      if (rd.ok) { busy('Reading its sheets, fields and symbols…'); await sleep(30); dg = G.digest(rd.text, f.name); }
    } finally { busy(false); }
    if (!rd.ok) { await ask('This file cannot be used', rd.error, [{ label: 'OK', value: true, primary: true }]); return; }
    if (!dg.sheets.some((s) => s.vps.length)) { await ask('This template cannot be used', 'None of its sheets (layouts) has a viewport for the map. In AutoCAD, put the title block on a layout with a viewport over the drawing area, then save it as DXF and add that file.', [{ label: 'OK', value: true, primary: true }]); return; }
    LOG.info('tpl.digest', { kb: Math.round(rd.text.length / 1024), sheets: dg.sheets.length, fields: dg.sheets.reduce((n, s) => n + s.fields.length, 0), blocks: dg.blocks.length });
    tprOpen({ text: rd.text, dg, map: window.GeDxfSynth.proposal(dg), file: f.name, size: f.size, id: null, slot: slot === 'cef' ? 'cef' : 'geo' });
  }

  /* ---- the review ---- */
  let TPR = null; // { text, dg, map, file, size, id, made, check, pics: Map(sheet -> page), pic: the sheet shown }
  const tprOpt = (sel, list, val) => { sel.innerHTML = ''; list.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.appendChild(o); }); sel.value = val == null ? '' : val; if (sel.value !== String(val == null ? '' : val) && list.length) sel.value = list[0][0]; };
  const LW_MM = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
  const LW_NAME = { cable: 'Cables (new)', cableExisting: 'Cables (existing)', pole: 'Poles', symbol: 'Symbols', leader: 'Leaders and thin lines', road: 'Roads' };
  function tprOpen(st) {
    TPR = { ...st, made: null, check: null, pics: new Map(), pic: st.map.plan };
    const { dg, map } = TPR, sheets = dg.sheets.map((s) => [s.name, `${s.name} (${s.units === 'in' ? `${s.paper[0]} × ${s.paper[1]} in` : `${Math.round(s.paper[0])} × ${Math.round(s.paper[1])} mm`}${s.vps.length ? '' : ', no viewport'})`]);
    $('tplRevTitle').textContent = st.id ? 'Make the template again' : 'Client template';
    $('tplRevFrom').textContent = `${st.file || 'The client\'s DXF'} · AutoCAD ${dg.release} · model space in ${dg.units} · ${dg.sheets.length} sheet${dg.sheets.length === 1 ? '' : 's'}, ${dg.blocks.length} block${dg.blocks.length === 1 ? '' : 's'}, ${dg.layers.length} layers. Read on this ${DEV}; nothing is uploaded.`;
    $('tplName').value = map.name || ''; $('tplClient').value = map.client || '';
    tprOpt($('tplPlan'), sheets, map.plan); tprOpt($('tplKey'), [['', 'A copy of the plan sheet'], ...sheets], map.keymap || ''); tprOpt($('tplCef'), [['', 'None: the CEF plan keeps its own frame'], ...sheets], map.cef || '');
    $('tplExported').checked = map.exported !== false;
    const blocks = dg.blocks.filter((b) => b.kind !== 'title').sort((a, b) => (a.kind === 'symbol' ? 0 : 1) - (b.kind === 'symbol' ? 0 : 1) || a.name.localeCompare(b.name)).map((b) => [b.name, `${b.name}${b.tags.length ? ` (${b.tags.join(', ')})` : ''}`]);
    for (const [boxId, more] of [['tplSyms', false], ['tplSymsMore', true]]) {
      const box = $(boxId); box.innerHTML = '';
      window.GeDxfSynth.SYMBOLS.filter((s) => !!s.more === more).forEach((s) => { const r = document.createElement('div'); r.className = 'tprrow'; r.innerHTML = '<label></label><select></select>'; const id = `tplSym_${s.name.replace(/\W+/g, '_')}`; r.querySelector('label').textContent = s.label; r.querySelector('label').htmlFor = id; const sel = r.querySelector('select'); sel.id = id; sel.dataset.sym = s.name; tprOpt(sel, [['', 'The app\'s own'], ...blocks], map.symbols[s.name] || ''); box.appendChild(r); });
    }
    const styles = dg.styles.map((s) => [s.name, `${s.name} (${s.font || s.face || 'no font'}${s.bold ? ', bold' : ''})`]);
    tprOpt($('tplFont'), styles, map.look.font); tprOpt($('tplBold'), [['', 'None'], ...styles], map.look.bold || '');
    $('tplScale').value = String(map.look.scale || 1); $('tplScaleO').textContent = `× ${(+(map.look.scale || 1)).toFixed(2)}`; $('tplScaleSum').textContent = dg.heights.modelMedian ? `The client's sample texts are ${dg.heights.modelMedian} m high (the plan's labels: about 2.5 m at 1:1100).` : 'The plan\'s own sizes × this.';
    { const K = map.finished && map.look.kinds && map.look.kinds.poleId, sc = dg.plan && dg.plan.planScale; if (K && K.mm) $('tplScaleSum').textContent = `Their pole IDs: ${K.h} m high at 1:${(sc || 0).toLocaleString('en-US')}, ${K.mm} mm printed (the app's: 2.2 m at 1:1,100, 2.0 mm).`; } // ((templates, Digester))
    const lw = $('tplLw'); lw.innerHTML = '';
    window.GeDxfSynth.LW_KEYS.forEach((k) => { const r = document.createElement('div'); r.className = 'tprrow'; r.innerHTML = '<label></label><select></select>'; r.querySelector('label').textContent = LW_NAME[k] || k; r.querySelector('label').htmlFor = `tplLw_${k}`; const sel = r.querySelector('select'); sel.id = `tplLw_${k}`; sel.dataset.lw = k; tprOpt(sel, [['', 'As the plan draws them'], ...LW_MM.map((v) => [String(v), `${(v / 100).toFixed(2)} mm`])], map.look.lw && map.look.lw[k] != null ? String(map.look.lw[k]) : ''); lw.appendChild(r); });
    const ly = $('tplLayers'); ly.innerHTML = ''; const layers = dg.layers.filter((l) => l.name !== '0').map((l) => [l.name, `${l.name}${l.lw > 0 ? ` (${(l.lw / 100).toFixed(2)} mm)` : ''}`]);
    window.GeDxfSynth.LAYER_CLASSES.forEach((c) => { const r = document.createElement('div'); r.className = 'tprrow'; r.innerHTML = '<label></label><select></select>'; r.querySelector('label').textContent = c.label; r.querySelector('label').htmlFor = `tplLy_${c.k}`; const sel = r.querySelector('select'); sel.id = `tplLy_${c.k}`; sel.dataset.ly = c.k; tprOpt(sel, [['', 'The plan\'s own'], ...layers], map.look.layers[c.k] || ''); ly.appendChild(r); });
    tprFin(); // ((templates, Digester) a client's finished plan: each sheet's role, what was learned of each kind, its tables)
    const mo = $('tplModel'); mo.innerHTML = '';
    if (!dg.model.groups.length) mo.innerHTML = '<p class="hint">Model space is empty.</p>';
    dg.model.groups.forEach((g) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = '<input type="checkbox"><span></span>'; const cb = l.querySelector('input'); cb.dataset.g = g.id; cb.checked = (map.model.keep || []).includes(g.id);
      l.querySelector('span').textContent = `Keep: ${g.kind === 'legend' ? 'a legend' : g.kind === 'table' ? 'a table' : 'a drawing'} (${g.n} things, ${g.size} m across${g.words ? `: ${g.words.slice(0, 60)}` : ''})${g.shown.length ? `, shown on ${[...new Set(g.shown.map((x) => x.sheet))].join(', ')}` : ', on no sheet'}`; mo.appendChild(l); });
    tprSheets(); $('tprCheck').hidden = true; $('tplSave').disabled = true;
    if ($('tplReview').hidden) openSheet('tplReview');
    setTimeout(() => tprPic(TPR && TPR.pic), 30);
  }
  /* (templates, Digester) A client's finished plan in the review: "A finished plan of theirs" (shown when its route is drawn: the digest's own call
     ticked), each sheet's role (the builder's sheet it becomes, or left out) in place of the three sheets and the ones kept, what was learned of each
     kind of thing their plan draws, and the tables the app fills. Ticking or unticking it makes the choices again (the name typed kept). */
  const TPR_HINT = 'The plan is drawn on the plan sheet (one sheet for each part of the route, at 1:1100), the key map on its own sheet or a copy of the plan sheet; the CEF plan on the CEF sheet.';
  const tprByTab = () => TPR.dg.sheets.slice().sort((a, b) => a.tab - b.tab).map((s) => s.name);
  /** The finished plan's sheets kept (its first plan sheet, and every other sheet whose role is not Left out or a second plan sheet), tab order. */
  function tprKept() { const R = TPR.map.roles || {}, byTab = tprByTab(), plan = byTab.find((n) => R[n] === 'plan'); return byTab.filter((n) => R[n] && R[n] !== 'out' && (R[n] !== 'plan' || n === plan)); }
  /** The table values as the proposal makes them (each value cell's token, '' emptied), by table. */
  function tprTab0(P) { const o = { pmi: {}, row: {} }; if (P && P.pmi) for (const q of P.pmi.rows) o.pmi[q.handle] = q.how === 'token' ? q.token : ''; if (P && P.row) for (const q of [...P.row.munis, ...P.row.brgys, ...P.row.totals]) o.row[q.handle] = q.token || ''; return o; }
  /** Under each sheet's role: its map's scale, and what becomes of it (a second plan sheet: left out, the app copies the first). */
  function tprRoleNotes() {
    const P = TPR.dg.plan, R = TPR.map.roles || {}, byTab = tprByTab(), plan = byTab.find((n) => R[n] === 'plan');
    $('tplRoles').querySelectorAll('select[data-role]').forEach((sel) => {
      const n = sel.dataset.role, sh = TPR.dg.sheets.find((s) => s.name === n), sc = P.scale[n] && sh && sh.vps.length ? `Its map at 1:${P.scale[n].toLocaleString('en-US')}` : '';
      const what = R[n] === 'plan' && n !== plan ? `left out: the app copies ${plan} for each part of the route` : R[n] === 'vicinity' ? 'its picture removed: the app makes its own' : R[n] === 'out' ? 'not in the template' : '';
      sel.parentElement.querySelector('small').textContent = [sc, what].filter(Boolean).join(' · ');
    });
  }
  function tprFin() {
    const { dg, map } = TPR, G = window.GeDxfSynth, P = dg.plan || null, fin = !!map.finished && !!(P && P.drawn);
    if (map.finished && !fin) map.finished = false; // (a choice kept from before, its plan no longer read as drawn: made as a template)
    $('tplFinRow').hidden = !(P && P.drawn); $('tplFin').checked = fin;
    $('tplFinSum').textContent = !P || !P.drawn ? '' : fin ? `Found ${P.poles} poles along ${P.cableM} m of cable${P.signs.length ? `, ${P.signs.join(', ')}` : ''}${P.planScale ? `; their plan sheets at 1:${P.planScale.toLocaleString('en-US')} (the app's at 1:1,100)` : ''}. The template is their plan without the plan itself: the app draws its own on it.`
      : `It has a drawn route (${P.poles} poles, ${P.cableM} m of cable). Tick this when it is a finished plan of theirs, not a template with a sample drawing.`;
    $('tplSheetHint').textContent = fin ? 'What each sheet of their plan is. The plan sheet is copied for each part of the route; the key map and the vicinity map are aimed by the app (the vicinity map\'s picture is the app\'s), the PMI and ROW tables filled; the others kept as they are, or left out.' : TPR_HINT;
    $('tplSheetSel').hidden = fin; $('tplKeep').hidden = fin; $('tplRoles').hidden = !fin; $('tplKindsBox').hidden = !fin; $('tprTables').hidden = !fin || !(P.pmi || P.row);
    const rb = $('tplRoles'); rb.innerHTML = '';
    if (!fin) return;
    const roles = G.ROLES.map((r) => [r.k, r.name ? `${r.label} → ${r.name}` : r.label]);
    tprByTab().forEach((n) => {
      const sh = dg.sheets.find((s) => s.name === n), r = document.createElement('div'); r.className = 'tprrow'; r.innerHTML = '<label></label><select></select><small></small>';
      const id = `tplRole_${n.replace(/\W+/g, '_')}`, sel = r.querySelector('select'); r.querySelector('label').textContent = `${n} (${sh.units === 'in' ? `${sh.paper[0]} × ${sh.paper[1]} in` : `${Math.round(sh.paper[0])} × ${Math.round(sh.paper[1])} mm`}${sh.vps.length ? '' : ', no viewport'})`; r.querySelector('label').htmlFor = id;
      sel.id = id; sel.dataset.role = n; tprOpt(sel, roles, (map.roles || {})[n] || 'other');
      sel.addEventListener('change', () => { tprRead(); tprSheets(); tprRoleNotes(); tprDirty(); tprPic(n); }); sel.addEventListener('focus', () => tprPic(n));
      rb.appendChild(r);
    });
    tprRoleNotes();
    // what was learned of each kind (the look of sections 3 and 4 is set from it)
    const K = P.kinds || {}, kb = $('tplKinds'); kb.innerHTML = '';
    const fontOf = (st) => { const x = dg.styles.find((y) => y.name === st); return x ? x.font || x.face || '' : ''; };
    // (each kind: the kit entries it fills (GeDxfTpl.PLAN_KIT's text styles and layers taught by it; the poles' and symbols' blocks under the plan's names), else the template's look)
    const PK = window.GeDxfTpl && window.GeDxfTpl.PLAN_KIT, wf = (st) => { const x = dg.styles.find((y) => y.name === st); return x && x.wf && Math.abs(x.wf - 1) > 1e-6 ? x.wf : null; };
    const into = (k, o) => [...(PK ? [...PK.text, ...PK.layers].filter((e) => e.learn === k).map((e) => e.name) : []),
      ...((k === 'pole' || k === 'symbol') && o.blocks ? Object.entries(map.symbols || {}).filter(([, b]) => b && o.blocks.some((q) => q.name === b)).map(([sy]) => sy) : [])];
    G.KINDS.forEach((x) => {
      const o = K[x.k]; if (!o) return; const d = document.createElement('div'); d.innerHTML = '<b></b><small></small><small class="kit"></small>'; d.querySelector('b').textContent = x.label;
      const ks = into(x.k, o); d.querySelector('.kit').textContent = ks.length ? `→ ${ks.join(', ')}` : '→ no kit entry: the template\'s look';
      const lw = o.lw != null && o.lw >= 0 ? `${(o.lw / 100).toFixed(2)} mm thick` : '';
      d.querySelector('small').textContent = [o.n ? `${o.n} on their plan` : '', `layer ${o.layer}`, o.style ? `${o.style}${fontOf(o.style) ? ` (${fontOf(o.style)}${wf(o.style) ? `, width ${wf(o.style)}` : ''})` : ''}` : '', o.h != null ? `${o.h} m high${o.mm ? `, ${o.mm} mm printed` : ''}${o.k ? `, ×${o.k} the app's` : ''}` : '',
        o.blocks ? `blocks ${o.blocks.map((b) => `${b.name}${b.n ? ` ×${b.n}` : ''}`).join(', ')}` : o.block ? `block ${o.block}` : '', o.lt && !/^continuous$/i.test(o.lt) ? o.lt.toLowerCase() : '', lw, `colour ${o.color}`].filter(Boolean).join(' · ');
      kb.appendChild(d);
    });
    $('tplKindsSum').textContent = kb.children.length ? `How their plan draws each kind of thing${P.planScale ? ` (its plan sheets at 1:${P.planScale.toLocaleString('en-US')})` : ''}, and the entry of the template's style kit it fills (→): its text style (their font, printed height, width), layer (colour, line type, weight) or block. A kind with no kit entry takes the font, text size, line weights and layers below.` : 'Nothing of their plan\'s drawing was read.';
    // the tables the app fills (a box unticked: the client's figures kept as they are)
    const tb = $('tplTables'); tb.innerHTML = ''; const T0 = tprTab0(P);
    for (const [k, t] of [['pmi', P.pmi], ['row', P.row]]) {
      if (!t) continue; const l = document.createElement('label'); l.className = 'check'; l.innerHTML = '<input type="checkbox"><span></span>'; const cb = l.querySelector('input'); cb.dataset.tab = k;
      cb.checked = Object.keys(T0[k]).some((h) => (map.tables || {})[h] !== '-');
      l.querySelector('span').textContent = k === 'pmi' ? `PMI table${t.space ? ` (on the sheet ${t.space})` : ''}: the app's figures in ${t.rows.length} rows (${t.rows.map((q) => `${q.label} ${q.value}`).slice(0, 6).join(', ')}${t.rows.length > 6 ? '…' : ''})`
        : `ROW table${t.space ? ` (on the sheet ${t.space})` : ''}: the places along the route (now ${[...t.munis.map((q) => q.value), ...t.brgys.map((q) => q.value)].slice(0, 5).join(', ')}${t.munis.length + t.brgys.length > 5 ? '…' : ''})`;
      tb.appendChild(l);
    }
  }
  /** The other sheets (kept or not) and the fields of the sheets used, after the sheets are chosen. */
  function tprSheets() {
    if (!TPR) return; const { dg, map } = TPR, fin = !!map.finished, used = new Set([map.plan, map.keymap, map.cef].filter(Boolean));
    const kb = $('tplKeep'); kb.innerHTML = ''; const others = fin ? [] : dg.sheets.filter((s) => !used.has(s.name));
    if (others.length) { const h = document.createElement('p'); h.className = 'hint'; h.textContent = 'The template\'s other sheets: kept in the as-plan, or left out.'; kb.appendChild(h); }
    others.forEach((s) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = '<input type="checkbox"><span></span>'; const cb = l.querySelector('input'); cb.dataset.keep = s.name; cb.checked = (map.keep || []).includes(s.name); l.querySelector('span').textContent = `Keep the sheet ${s.name}`; kb.appendChild(l); });
    const FL = window.GeDxfSynth.FIELDS, opts = [['', 'Keep the template\'s text'], ['-', 'Leave it blank'], ...FL.map((f) => [f.key, f.label])];
    const box = $('tplFields'); box.innerHTML = '';
    const shown = fin ? tprKept() : [...new Set([map.plan, map.keymap, map.cef, ...(map.keep || [])].filter(Boolean))], RL = new Map(window.GeDxfSynth.ROLES.map((r) => [r.k, r]));
    shown.forEach((sn) => {
      const sh = dg.sheets.find((s) => s.name === sn); if (!sh) return; const role = fin ? RL.get((map.roles || {})[sn]) : null;
      const h = document.createElement('p'); h.className = 'hint'; h.innerHTML = `<b></b>`; h.firstChild.textContent = `Sheet ${sn}${role ? ` (${role.name || role.label.toLowerCase()})` : `${sn === map.plan ? ' (plan)' : ''}${sn === map.keymap ? ' (key map)' : ''}${sn === map.cef ? ' (CEF)' : ''}`}: ${sh.fields.length ? `${sh.fields.length} field${sh.fields.length === 1 ? '' : 's'}` : 'no fields found'}`; box.appendChild(h);
      sh.fields.forEach((f, i) => {
        const r = document.createElement('div'); r.className = 'tprf'; r.dataset.fid = f.id; r.dataset.sheet = sn;
        const sure = f.sure >= 0.9 ? 'sure' : f.sure >= 0.75 ? 'likely' : f.guess ? 'a guess' : 'not known';
        r.innerHTML = `<span class="n">${i + 1}</span><span class="w"><b></b><small></small></span><select></select>`;
        r.querySelector('b').textContent = f.label || f.tag || '(no label)';
        r.querySelector('small').textContent = `${f.kind === 'label' ? 'No value text: one is added beside it' : `Now: ${f.prefix && f.how === 'inline' && f.cross ? `${f.prefix}` : ''}${f.value ? `“${f.value.slice(0, 40)}”` : '(empty)'}`} · ${f.cross ? 'the same as a title block\'s' : sure}`;
        const sel = r.querySelector('select'); sel.setAttribute('aria-label', `What fills ${f.label || f.tag || 'this field'}`); tprOpt(sel, opts, Object.prototype.hasOwnProperty.call(map.fields, f.id) ? map.fields[f.id] : f.key);
        const n = r.querySelector('.n'); n.classList.toggle('none', !sel.value || sel.value === '-');
        sel.addEventListener('change', () => { n.classList.toggle('none', !sel.value || sel.value === '-'); tprDirty(); tprPic(sn); });
        sel.addEventListener('focus', () => tprPic(sn, f.id));
        box.appendChild(r);
      });
    });
  }
  /** The review's choices from the screen. */
  function tprRead() {
    if (!TPR) return null; const m = TPR.map;
    m.name = $('tplName').value.trim().slice(0, 60) || m.name; m.client = $('tplClient').value.trim().slice(0, 60);
    if (m.finished) { // ((templates, Digester) each sheet's role: the plan, key map and CEF sheets and the ones kept follow from them; the tables ticked)
      m.roles = { ...(m.roles || {}) }; $('tplRoles').querySelectorAll('select[data-role]').forEach((s) => { m.roles[s.dataset.role] = s.value; });
      const byTab = tprByTab(), first = (k) => byTab.find((n) => m.roles[n] === k) || '';
      m.plan = first('plan'); m.keymap = first('keymap'); m.cef = first('cef'); m.keep = byTab.filter((n) => n !== m.plan && n !== m.keymap && !['plan', 'out', 'cef'].includes(m.roles[n]));
      const T0 = tprTab0(TPR.dg.plan); m.tables = { ...(m.tables || {}) };
      $('tplTables').querySelectorAll('input[data-tab]').forEach((c) => { for (const [h, tok] of Object.entries(T0[c.dataset.tab] || {})) m.tables[h] = c.checked ? tok : '-'; });
    } else { m.plan = $('tplPlan').value; m.keymap = $('tplKey').value; m.cef = $('tplCef').value; m.keep = [...$('tplKeep').querySelectorAll('input[data-keep]')].filter((c) => c.checked).map((c) => c.dataset.keep); }
    m.exported = $('tplExported').checked;
    $('tplFields').querySelectorAll('.tprf').forEach((r) => { m.fields[r.dataset.fid] = r.querySelector('select').value; });
    document.querySelectorAll('#tplSyms select, #tplSymsMore select').forEach((s) => { m.symbols[s.dataset.sym] = s.value || null; });
    m.look.font = $('tplFont').value; m.look.bold = $('tplBold').value; m.look.scale = +$('tplScale').value || 1;
    m.look.lw = {}; $('tplLw').querySelectorAll('select').forEach((s) => { if (s.value !== '') m.look.lw[s.dataset.lw] = +s.value; });
    $('tplLayers').querySelectorAll('select').forEach((s) => { m.look.layers[s.dataset.ly] = s.value; });
    m.model = { keep: [...$('tplModel').querySelectorAll('input[data-g]')].filter((c) => c.checked).map((c) => c.dataset.g) };
    return m;
  }
  function tprDirty() { if (!TPR) return; TPR.made = null; TPR.check = null; $('tplSave').disabled = true; $('tprCheck').hidden = true; }
  /** The sheet's picture (dxfpdf.js draws it as the PDF prints it), its fields numbered (the one chosen ringed). */
  function tprPic(sheet, fid) {
    if (!TPR || !sheet) return; const G = window.GeDxfSynth, P = window.GeDxfPdf; if (!G || !P) return;
    let page = TPR.pics.get(sheet);
    try { if (page === undefined) { page = P.layoutPages(TPR.text, { only: [sheet] }).pages[0] || null; TPR.pics.set(sheet, page); } } catch (e) { LOG.warn('tpl.pic', errInfo(e)); page = null; TPR.pics.set(sheet, null); }
    TPR.pic = sheet; $('tplPicT').textContent = `The sheet ${sheet}`;
    const cv = $('tplPic'), ctx = cv.getContext('2d'); if (!page) { ctx.clearRect(0, 0, cv.width, cv.height); $('tplPicSum').textContent = 'No picture of this sheet.'; return; }
    cv.height = Math.round(cv.width * page.h / page.w);
    const sh = TPR.dg.sheets.find((s) => s.name === sheet), rows = [...$('tplFields').querySelectorAll(`.tprf[data-sheet="${CSS.escape(sheet)}"]`)];
    const wide = (b) => [b[0], b[1], b[0] + (b[2] - b[0]) * 1.35, b[3]]; // (the PDF's Helvetica is wider than the box worked out from the text)
    const marks = (sh ? sh.fields : []).map((f, i) => { const r = rows.find((x) => x.dataset.fid === f.id), v = r ? r.querySelector('select').value : f.key; return { box: f.at ? [f.at.x, f.at.y, f.at.x + Math.max(f.at.h * 4, f.at.w * 0.4), f.at.y + f.at.h] : wide(f.box), n: i + 1, color: v && v !== '-' ? '#1565c0' : '#d32f2f', on: f.id === fid }; });
    let win = null; try { win = G.sheetWindow(TPR.text, sheet); } catch (e) { win = null; }
    // its title block (the fields and their labels, a margin round them), else the whole sheet
    let zoom = null; const fb = (sh ? sh.fields : []).map((f) => f.lbox ? [Math.min(f.box[0], f.lbox[0]), Math.min(f.box[1], f.lbox[1]), Math.max(f.box[2], f.lbox[2]), Math.max(f.box[3], f.lbox[3])] : f.box);
    if (!$('tplPicAll').checked && fb.length && sh) { const b = [Math.min(...fb.map((q) => q[0])), Math.min(...fb.map((q) => q[1])), Math.max(...fb.map((q) => q[2])), Math.max(...fb.map((q) => q[3]))], m = Math.max(b[2] - b[0], b[3] - b[1]) * 0.12 + (sh.units === 'in' ? 0.2 : 5); zoom = [b[0] - m, b[1] - m, b[2] + m, b[3] + m]; }
    if (zoom) cv.height = Math.round(cv.width * Math.min(1.4, Math.max(0.45, (zoom[3] - zoom[1]) / (zoom[2] - zoom[0]))));
    G.paint(ctx, page, cv.width, cv.height, { marks, win, zoom, fs: Math.round(12 * cv.width / Math.max(200, cv.clientWidth || cv.width)) }); // (the numbers as large on any screen)
    $('tplPicSum').textContent = `${marks.length} field${marks.length === 1 ? '' : 's'} numbered as in the list${sh && sh.vps[0] ? ` · the map's viewport ${sh.vps[0].w.toFixed(0)} × ${sh.vps[0].h.toFixed(0)} ${sh.units}` : ''}.`;
  }
  ['tplPlan', 'tplKey', 'tplCef'].forEach((id) => $(id).addEventListener('change', () => { tprRead(); tprSheets(); tprDirty(); tprPic($(id).value || TPR.map.plan); }));
  $('tplPicAll').addEventListener('change', () => { if (TPR) tprPic(TPR.pic); });
  $('tplScale').addEventListener('input', () => { $('tplScaleO').textContent = `× ${(+$('tplScale').value).toFixed(2)}`; tprDirty(); });
  $('tplReview').addEventListener('change', (e) => { if (e.target.closest('#tplSyms, #tplSymsMore, #tplLw, #tplLayers, #tplModel, #tplKeep, #tplTables') || ['tplFont', 'tplBold', 'tplExported', 'tplName', 'tplClient'].includes(e.target.id)) tprDirty(); });
  $('tplFin').addEventListener('change', () => { // ((templates, Digester) a finished plan or a template: the choices made again for it, the names typed kept)
    if (!TPR) return; const nm = $('tplName').value.trim(), cl = $('tplClient').value.trim(), p = window.GeDxfSynth.proposal(TPR.dg, { finished: $('tplFin').checked });
    tprOpen({ text: TPR.text, dg: TPR.dg, file: TPR.file, size: TPR.size, id: TPR.id, slot: TPR.slot, map: { ...p, ...(nm ? { name: nm } : {}), ...(cl ? { client: cl } : {}) } });
    LOG.info('tpl.finished', { on: !!p.finished });
  });
  /** Make and check: the seeds made from the choices, a made-up plan drawn on them; the problems in plain words, its first sheet as a picture. */
  async function tprMake() {
    const m = tprRead(); if (!m) return; const G = await synthReady();
    busy('Making the plan template…'); let made, ck;
    try { await sleep(30); made = G.make(TPR.text, m, TPR.dg); busy('Checking it: a made-up plan drawn on it…'); await sleep(30); ck = G.check(made, m); } finally { busy(false); }
    const fl = await tplFontsLine([ck.built ? ck.built.text : made.plan, made.cef]); // ((beta 7.57, the template's fonts) its fonts the app does not carry: one line of the check
    TPR.made = made; TPR.check = { ok: ck.ok, problems: ck.problems, notes: ck.notes, tokens: ck.tokens, cef: ck.cef, at: new Date().toISOString(), ...(fl ? { fonts: fl } : {}) };
    const res = $('tplCheckRes'); res.innerHTML = '';
    const d = document.createElement('div'); d.className = `tprres${ck.ok ? '' : ' bad'}`;
    d.innerHTML = `<b></b><ul></ul>`; d.querySelector('b').textContent = ck.ok ? '✓ The made-up plan was drawn on this template: no problem found.' : `${ck.problems.length} problem${ck.problems.length === 1 ? '' : 's'}:`;
    const ul = d.querySelector('ul'); [...ck.problems, ...ck.notes, ...(fl ? [fl] : []), `Fields: ${ck.tokens.join(', ') || 'none'}`, made.cef ? `CEF template: sheet ${m.cef}${ck.cef ? `, fields ${ck.cef.tokens.join(', ')}` : ''}` : m.finished ? 'No CEF sheet in their plan: the CEF plan is made as for the company.' : 'No CEF template: the CEF plan keeps its own frame.'].forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    res.appendChild(d); $('tprCheck').hidden = false;
    const cv = $('tplCheckPic'), ctx = cv.getContext('2d');
    try { const page = ck.built ? window.GeDxfPdf.layoutPages(ck.built.text, { only: ['GEO'] }).pages[0] : null; if (page) { cv.height = Math.round(cv.width * page.h / page.w); G.paint(ctx, page, cv.width, cv.height, {}); } else ctx.clearRect(0, 0, cv.width, cv.height); } catch (e) { LOG.warn('tpl.checkpic', errInfo(e)); }
    $('tplSave').disabled = !(ck.built && G.seedOk(made.plan));
    LOG.info('tpl.check', { ok: ck.ok, problems: ck.problems.length, tokens: ck.tokens.length, cef: !!made.cef, ...(fl ? { fonts: 1 } : {}) });
    setTimeout(() => { try { $('tprCheck').scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* old WebView */ } }, 50);
  }
  /** Save (stage 11, templates): what the review made becomes the testing template (Administration › Plan templates): its as-plan (Geo), and its CEF
      sheet when one was chosen (asked: both, or the slot's only). Kept on this phone; published from Plan templates. */
  async function tprSave() {
    if (!TPR || !TPR.made) return; const m = TPR.map, made = TPR.made, name = (m.name || 'Client template').slice(0, 60), slot = TPR.slot === 'cef' ? 'cef' : 'geo', client = m.client || '';
    let kinds = [slot];
    if (slot === 'cef' && !made.cef) { await ask('No CEF sheet', 'Choose its CEF sheet in the review (Sheets › CEF sheet), then Make and check again.', [{ label: 'OK', value: true, primary: true }]); return; }
    if (made.cef) {
      const c = await ask('Save as the testing template', slot === 'geo' ? `${name}: its as-plan becomes the testing as-plan template. Its CEF sheet (${m.cef}) can be the testing CEF template too.` : `${name}: its CEF sheet (${m.cef}) becomes the testing CEF template. Its as-plan can be the testing as-plan template too.`,
        [{ label: 'Cancel', value: '' }, { label: slot === 'geo' ? 'As-plan only' : 'CEF only', value: 'one' }, { label: slot === 'geo' ? 'As-plan and CEF' : 'CEF and as-plan', value: 'both', primary: true }]);
      if (!c) return; if (c === 'both') kinds = ['geo', 'cef'];
    }
    const from = 'made'; // (made from a client's file by the review)
    busy('Saving the testing template…');
    try {
      for (const k of kinds) await tplTestSet(k, k === 'geo' ? made.plan : made.cef, { name: `${name}.dxf`, from, client, look: k === 'geo' ? made.look || null : made.cefLook || made.look || null, checked: true });
    } finally { busy(false); }
    LOG.info('tpl.save', { kb: Math.round(made.plan.length / 1024), cef: !!made.cef, kinds: kinds.join(','), fin: !!m.finished });
    TPR = null; await closeSheet(); toast(`${name}: the testing template${kinds.length > 1 ? 's' : ''} ✓`, 3000);
  }
