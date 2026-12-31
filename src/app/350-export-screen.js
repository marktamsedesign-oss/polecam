  /* ================= export ================= */
  let lastResult = null;
  /* ---- Android APK (Capacitor): the in-app browser cannot download files, so exports are written
     to the phone's Documents/PoleCam folder and shared through Android's share sheet. ---- */
  async function blobChunkB64(blob, start, end) {
    const u = new Uint8Array(await blob.slice(start, end).arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }
  /** Write a blob to a native folder in 3 MB pieces (large KMZ/PDF files would not fit through the bridge at once). */
  async function nativeWrite(blob, path, directory, what) {
    const CH = 3 * 1024 * 1024; let uri = '', started = false;
    try {
      for (let off = 0; off < Math.max(1, blob.size); off += CH) {
        const data = await blobChunkB64(blob, off, Math.min(blob.size, off + CH));
        if (off === 0) { uri = (await nativeCall('Filesystem', 'writeFile', { path, data, directory, recursive: true })).uri; started = true; }
        else await nativeCall('Filesystem', 'appendFile', { path, data, directory });
        if (blob.size > CH) busy(`${what || 'Saving'} ${Math.min(100, Math.round(((off + CH) / blob.size) * 100))}%…`, Math.min(1, (off + CH) / blob.size));
      }
    } catch (e) { // v2.42.4: a file cut short (phone full) is removed, not left under its name (a ZIP that would not open)
      if (started) await Promise.resolve(nativeCall('Filesystem', 'deleteFile', { path, directory })).catch(() => {});
      throw e;
    }
    return uri;
  }
  /** Where Save puts files (Settings → Where saved files go). */
  function savePath(name, base) {
    const folder = String(S.saveFolder || 'G-eSAA').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'G-eSAA';
    const sub = S.saveByProject !== false ? `${folder}/${C.safeName(S.project)}` : folder;
    return (base || S.saveBase) === 'DOWNLOAD'
      ? { directory: 'EXTERNAL_STORAGE', path: `Download/${sub}/${name}`, shown: `Download/${sub}/${name}` }
      : { directory: 'DOCUMENTS', path: `${sub}/${name}`, shown: `Documents/${sub}/${name}` };
  }
  /** Save: a copy in the chosen shared folder (visible to file managers). Falls back to Documents if Download is refused. */
  async function nativeSave(r) {
    if (r.uri) return r;
    const sp = savePath(r.name);
    try { r.uri = await nativeWrite(r.blob, sp.path, sp.directory); r.where = sp.shown; }
    catch (e) {
      if (sp.directory === 'DOCUMENTS') throw e;
      const d = savePath(r.name, 'DOCUMENTS');
      r.uri = await nativeWrite(r.blob, d.path, d.directory); r.where = `${d.shown} (Download folder was not allowed)`;
    } finally { busy(false); }
    return r;
  }
  /** Share: the file goes only to the app's private cache (other apps cannot browse it) and is handed to the chosen app. */
  async function nativePrivate(r) {
    if (r.cacheUri) return r;
    try { r.cacheUri = await nativeWrite(r.blob, `share/${r.name}`, 'CACHE', 'Preparing to send'); }
    finally { busy(false); }
    return r;
  }
  /** Remembers which outputs were made from this project and when, for the workflow checklist. */
  function noteExport(kind, project) {
    S.meta = S.meta || {}; const m = { ...pmeta(project || S.project) }; m.exports = { ...(m.exports || {}), [kind]: new Date().toISOString() }; S.meta[project || S.project] = m; persist();
    xMetaSoon(); // beta 6.7 (UX step 3 fixes)
  }
  /** beta 6.7 (UX step 3; critic): the plan drawing made (the template ZIP, its One PDF): the next step Export the plan drawing is done.
      Kept beside the export kinds (the ZIP stays 'zip', the One PDF 'pdf'), so the completion report's list of exports is unchanged. */
  function notePlan() { S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), planAt: new Date().toISOString() }; persist(); xMetaSoon(); }
  /* beta 6.7 (UX step 3 fixes; review): a file made with Export open: its badges anew (★ Next step moves on from the Plan drawing to
     Back up the project once the plan is made) and the Completion report's button (Make the report again once complete). Once, after
     the export noted what it made. */
  let xMetaT = 0;
  function xMetaSoon() {
    if (xMetaT) return;
    xMetaT = setTimeout(() => { xMetaT = 0; if ($('export').hidden || !stack.includes('export')) return; try { xBadges(xNextKey()); complRender(); } catch (e) { LOG.warn('export.badges', errInfo(e)); } }, 0);
  }
  let xBtnKey = '', xResKey = ''; // beta 6.7 (UX step 3 fixes; review): the row whose button was pressed; the row the file in Your file is ready came from ('*': Several at once)
  let xCollect = null; // v2.28: while exporting several formats at once, the files are gathered here
  let resultInside = null; // v2.42.28: the plan's files in plain words, shown with the result
  function offerResult(blob, name) {
    if (xCollect) { resultInside = null; xCollect.push({ blob, name }); const kind0 = /_completion_report\.pdf$/i.test(name) ? 'completion' : /_BACKUP\.zip$/i.test(name) ? 'backup' : /_DXF_photos\.zip$/i.test(name) ? 'dxf' : (name.split('.').pop() || '').toLowerCase(); noteExport(kind0); return; }
    lastResult = { blob, name };
    LOG.info('export.ready', { kind: (name.split('.').pop() || '').toLowerCase(), mb: +(blob.size / 1048576).toFixed(2) });
    const kind = /_BACKUP\.zip$/i.test(name) ? 'backup' : /_PAT_for_FAT_/i.test(name) ? 'sent' : /_completion_report\.pdf$/i.test(name) ? 'completion' : /_DXF_photos\.zip$/i.test(name) ? 'dxf' : (name.split('.').pop() || '').toLowerCase();
    noteExport(kind);
    $('resultName').textContent = `${name} · ${(blob.size / 1048576).toFixed(2)} MB`;
    $('resultCredit').textContent = creditNote; $('resultCredit').hidden = !creditNote; creditNote = ''; // v2.42.7: what this export used
    $('resultBox').hidden = false; $('resSteps').hidden = true; $('resSteps').open = false;
    { const ins = resultInside; resultInside = null; $('resultInsideBox').hidden = !ins; $('resultInsideBox').open = false; $('resultInside').innerHTML = ins ? ins.map(([ic, n, t]) => `<div><span class="ic">${ic}</span><span><b>${C.xmlEsc(n)}</b><small>${C.xmlEsc(t)}</small></span></div>`).join('') : '';
      if (ins) { // v2.43: folded to one line (the files are listed when it is opened)
        const n = (k) => ins.filter((x) => x[0] === k).length;
        $('resultInsideSum').textContent = /\.pdf$/i.test(name) ? `What's in the PDF: ${ins.filter((x) => !x[3]).map((x) => x[1]).join(' · ')}${ins.some((x) => x[3]) ? ` · not in it: ${ins.filter((x) => x[3]).map((x) => x[1]).filter((v, i, a) => a.indexOf(v) === i).join(', ')}` : ''}` // beta 4.6: the One PDF, its parts in order (x[3]: a plan not in it, said too)
          : `What's in the ZIP: ${[n('DXF') ? `${n('DXF')} DXF` : '', n('PDF') ? `${n('PDF')} PDF` : '', n('JPG') ? 'photos' : '', n('CEF') ? 'CEF plans' : '', n('TXT') ? 'README' : '', ...ins.filter((x) => x[0] === 'OUT').map((x) => x[1].replace(/^Left/, 'left'))].filter(Boolean).join(' · ')}`; // ((beta 7.57, C10, C11) what the export left out: on the folded line too
      } }
    $('resSave').textContent = NATIVE ? 'Save to Documents' : `Save to ${DEV}`;
    $('resShare').hidden = false; // v2.30: always offered; a browser that cannot share this kind of file says what to do instead
    // beta 6.7 (UX step 3 fixes; review): Your file is ready stays under the row it came from (the row whose button made it, else the open
    // row; Several at once: at the foot), not under whichever row is opened next (a CSV under Make the Google Earth map)
    { const oc = document.querySelector('#export .xcard.xopen'); xResKey = xMany ? '*' : xBtnKey || (oc ? xKey(oc) : '*'); xBtnKey = ''; if (!$('export').hidden) xLayout(); }
    $('resultBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('resSave').addEventListener('click', async () => {
    if (!lastResult) return;
    if (NATIVE) {
      const t0 = Date.now(); LOG.step('file.save', { name: lastResult.name.replace(/^.*?(_[A-Za-z]+\.\w+)$/, '…$1'), mb: +(lastResult.blob.size / 1048576).toFixed(2) });
      try {
        const r = await nativeSave(lastResult);
        LOG.info('file.save.done', { ms: Date.now() - t0 }); LOG.done('file.save');
        toast(`Saved to ${r.where}`, 5000);
      } catch (e) { LOG.error('file.save.fail', { ms: Date.now() - t0, ...errInfo(e) }); LOG.done('file.save'); toast(`Could not save the file (${e.message || e}) — use Share to send it instead`, 7000); }
      return;
    }
    const a = document.createElement('a'), u = URL.createObjectURL(lastResult.blob);
    a.href = u; a.download = lastResult.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast('Saved to Downloads');
  });
  $('resShare').addEventListener('click', () => {
    if (!lastResult) return;
    if (NATIVE) { guard(() => shareFile(lastResult.blob, lastResult.name, lastResult.blob.type)); return; } // v2.30: one send path for every Share button
    /* beta 6.7 (UX step 3; UX spec §1.6): on the website, Your file is ready is the one box: Share… opens the phone's share sheet straight
       from the tap; a browser that cannot hand this file to another app shows the 3 steps here, behind ⓘ. The Ready to send panel
       (sendSheet) stays for every Share outside Export: Projects, Share several projects, Hand on, the CEF and splicing hand-offs. */
    const r = lastResult, file = new File([r.blob], r.name, { type: r.blob.type || 'application/octet-stream' }), ext = (r.name.split('.').pop() || '').toLowerCase();
    const can = !!(navigator.share && navigator.canShare && (() => { try { return navigator.canShare({ files: [file] }); } catch (e) { return false; } })());
    const steps = (why) => { $('resStepsWhy').textContent = why; $('resStepsName').textContent = r.name; $('resSteps').hidden = false; $('resSteps').open = true; try { $('resSteps').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* old WebView */ } };
    if (!can) { steps(`This browser cannot pass a .${ext} file straight to another app: send it in 3 steps`); return; }
    navigator.share({ files: [file], title: r.name }).catch((e) => {
      if (e && e.name === 'AbortError') return; // the user closed the share sheet
      LOG.warn('web.share.fail', { name: e && e.name, msg: String(e && e.message).slice(0, 120) });
      steps(`The share sheet refused this file (${(e && (e.name || e.message)) || 'unknown reason'}): send it in 3 steps`);
    });
  });
  /* ---- beta 6.7 (UX step 3; the owner: "make the Export button user friendly, intuitive and easy to understand by the non-technical
     users"): one screen, "What do you need?". Each .xcard is a row named by its purpose under a plain heading (data-group; in a PAT,
     cleanup or FAT data-group-acc when it differs); its head is the row button. One row is open at a time: the project's next step when
     that step is an export (★ Next step), else the row used last (S.xLast, survey / acceptance / CEF-Plan), else the first. An open row
     shows You get, a few choices, More options and its own button, sticky at the foot. Several at once (one ZIP) turns the rows into
     ticks (#xMultiList keeps them, as before: a change there still opens the row, or Several at once for two or more); the last set
     is offered again (Again, S.xMulti). Nothing that makes a file changed. ---- */
  let exportPick = null;
  const xKey = (card) => { const b = card.querySelector(':scope > button[id^="do"], :scope > #xShare'); return b ? b.id : ''; };
  const xMode = () => (isAcc() ? 'acc' : S.project && isCefProj() ? 'cef' : 'survey');
  function exportCards() {
    const acc = isAcc(), cef = !acc && !!S.project && isCefProj();
    return [...document.querySelectorAll('#export .xcard')].filter((c) => {
      const g = c.closest('#accExports, #surveyExports'); if ((g && g.hidden) || c.hidden) return false;
      if (c.id === 'cefCard') return cef; // (a CEF-Plan project: its CEF plan and its backup; the owner, UX spec §7.4)
      if (cef) return xKey(c) === 'doBackup';
      if (xKey(c) === 'doRectPdf' && taskCat() === 'PAT') return false; // (beta 6.7, UX step 3: Progress of the fixes: in a cleanup and a FAT)
      return (c.id !== 'boqCard' || boqOn()) && (c.id !== 'prCard' || !acc); // (beta 3.5: the Photo report: surveys) // v2.26.1: the BOQ in As-Plan and As-Built only
    });
  }
  const xName = (c) => c.querySelector('.head b').textContent;
  const xTicked = () => [...$('xMultiList').querySelectorAll('input:checked')].map((c) => c.value);
  const xCard = (key) => (key ? [...document.querySelectorAll('#export .xcard')].find((c) => xKey(c) === key) || null : null);
  const xSolo = (c) => !!c && 'solo' in c.dataset; // (the Hand on and CEF plan rows make no file here: not in Several at once)
  /** beta 6.7 (UX step 3): the ticks of before (S.xPick) read once: the first is the row used last, two or more the Again set. */
  function xMigrate() {
    if (!S.xPick) return;
    const L = { ...(S.xLast || {}) }, M = { ...(S.xMulti || {}) };
    ['survey', 'acc'].forEach((m) => { const v = S.xPick[m], a = (Array.isArray(v) ? v : v ? [v] : []).filter((x) => typeof x === 'string'); if (a.length && !L[m]) L[m] = a[0]; if (a.length > 1 && !M[m]) M[m] = a; });
    S.xLast = L; S.xMulti = M; delete S.xPick; persist();
  }
  xMigrate();
  /* ---- v2.43 beta 2.1: what the plan drawing reads from this phone that is not downloaded yet: the road pack of the project's
     region (its roads, and the barangays and cities of the RoW table) and an offline map of its area (the vicinity map). Each says
     what is missing and opens Maps at that download. ---- */
  function planNeeds(name) {
    const xh = xHiddenIds(name || S.project), pts = points.filter((p) => p.project === (name || S.project) && !xh.has(p.id) && Number.isFinite(p.lat) && Number.isFinite(p.lon)); // (beta 6.2: not the poles hidden from the exports)
    if (!pts.length) return null;
    const inB = (b, p) => Array.isArray(b) && b[0] <= p.lon && p.lon <= b[2] && b[1] <= p.lat && p.lat <= b[3];
    const done = Object.values(S.packs || {}).filter((k) => k && k.done && !k.short && !k.damaged && k.bbox);
    const roads = done.filter((k) => isRoadPack(k)), maps = done.filter((k) => !isRoadPack(k));
    const noRoad = pts.filter((p) => !roads.some((k) => inB(k.bbox, p))), noMap = pts.filter((p) => !maps.some((k) => inB(k.bbox, p)));
    return { roads: noRoad.length ? { n: noRoad.length, regions: [...new Set(noRoad.map((p) => regionAt(p.lat, p.lon)))].slice(0, 3) } : null, map: noMap.length ? { n: noMap.length } : null, all: pts.length };
  }
  function renderDxfNeed() {
    const box = $('dxfNeed'); if (!box) return;
    let N = null; try { N = planNeeds(S.project); } catch (e) { N = null; }
    const tpl = dxfMode() === 'tpl', H = [], e = (x) => C.xmlEsc(String(x == null ? '' : x));
    if (N && N.roads && (tpl || $('dxfRoads').checked)) {
      N.roads.regions.forEach((rg) => {
        const R = REGION_BY[rg], nm = R ? `Roads · ${R[2]}` : 'A road pack for this area';
        H.push(`<div class="r"><span class="ic" aria-hidden="true">🛣</span><span class="tx"><b>${e(nm)}</b> is not on this ${DEV}. Without it ${tpl ? 'the barangay and city / municipality table stays blank, and ' : ''}the roads come from the internet (none without signal).</span><button class="btn sm primary" type="button" data-need="roads" data-region="${e(rg)}">Get the roads</button></div>`);
      });
    }
    if (tpl && !S.dxfSeed && !seedBusy && !tplTestFor('geo') && !projTpl(S.project)) H.push(`<div class="r"><span class="ic" aria-hidden="true">📐</span><span class="tx"><b>No company template on this ${DEV}</b>${seedId() ? `: your admin shares it. Get it now (once: it stays on this ${DEV}), or the plan drawing gets it first.` : ': the plan is drawn on it. Ask your admin to share it, or load the file they sent you.'}</span><button class="btn sm primary" type="button" data-need="tpl">Get it</button></div>`); // beta 6.7 (UX step 3)
    if (N && N.map && tpl) H.push(`<div class="r"><span class="ic" aria-hidden="true">🗺</span><span class="tx"><b>The offline map of this area</b> is not on this ${DEV}. The vicinity map then needs the internet${navigator.onLine === false ? ' (offline now: it is drawn from the roads only)' : '; without signal it is drawn from the roads only'}.</span><button class="btn sm" type="button" data-need="map">Download the map</button></div>`);
    box.innerHTML = H.length ? `<p class="hd">Not downloaded yet for this drawing</p>${H.join('')}` : '';
    box.hidden = !H.length;
  }
  /** Maps, opened over Export at the download the drawing needs: the region's road pack (else how to get one), or the project's area. */
  async function mapsGuide(what, region) {
    openSheet('offline'); $('offGuide').hidden = true; await renderOffline();
    await Promise.all([loadPackIndex(), cloudSync(false)]).catch(() => {}); await renderOffline();
    const g = $('offGuide'), R = REGION_BY[region], rn = R ? R[2] : '', proj = S.project;
    let target = null, found = false;
    if (what === 'roads') {
      const keys = R ? [R[2], R[1]] : [], rx = (k) => new RegExp(`(^|[^A-Za-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9])`, 'i');
      target = [...$('packList').querySelectorAll('.area-card')].find((r) => { const t = ((r.querySelector('.t') || {}).textContent || '').trim(); return /^roads\b/i.test(t) && keys.some((k) => rx(k).test(t)); }) || null;
      found = !!target;
      g.textContent = target ? `For the plan drawing of “${proj}”: under Road packs, tap the download button (↓) of ${target.querySelector('.t').textContent} below (Wi-Fi is best), then go back to Export.`
        : `For the plan drawing of “${proj}”: no road pack for ${rn || 'its area'} is listed yet. Ask your admin to add “Roads · ${rn || 'your region'}” (Settings → Admin settings › Setup → Offline map packs) and tap Sync in Settings → Maps, or Import a pack file they sent you.`;
      if (!target) target = $('packImport');
    } else {
      target = $('areaDl');
      g.textContent = `For the plan drawing of “${proj}”: tap Download an area for offline use, then The project’s area (Wi-Fi is best), then go back to Export.`;
    }
    g.hidden = false;
    document.querySelectorAll('#offline .guide').forEach((x) => x.classList.remove('guide'));
    target.classList.add('guide'); target.scrollIntoView({ block: 'center' });
    LOG.info('plan.need.guide', { what, region, found });
  }
  $('dxfNeed').addEventListener('click', (ev) => { const b = ev.target.closest('[data-need]'); if (!b) return;
    if (b.dataset.need === 'tpl') { if (seedId()) { $('dxfTplGet').click(); return; } openStyle('advanced', 'stFile'); setTimeout(() => DSP.toRow($('psTpl')), 120); return; } // beta 6.7 (UX step 3): the template, as Plan style › Plan file › Get the template does
    guard(() => mapsGuide(b.dataset.need, b.dataset.region || ''), 'Maps not opened'); });
  $('dxfRoads').addEventListener('change', () => { try { renderDxfNeed(); } catch (e) { /* not shown */ } });
  /* ---- beta 6.7 (UX step 3): the rows, their groups and badges, which one is open, Several at once ---- */
  // ((beta 7.8, Export picks): the group headings (For the client or office, Photos, Lists and quantities, Finish and keep, For the app team) and their
  // fold went: the tiles name each file, More exports holds the rest)
  let xMany = false;
  /** The rows in their groups: CSS order (the body is a flex column; the cards stay where they are), the headings, the fold; the Ready
      box under the row it came from. (beta 7.8, Export picks): the rows picked, in the tiles' order, under What you get; no headings (the tiles
      name each file); Your file is ready under the row it came from, else just above the button at the foot. */
  function xLayout() {
    const cards = exportCards(), shown = new Set(cards);
    document.querySelectorAll('#export .xcard').forEach((c) => { c.classList.toggle('xoff', !shown.has(c)); c.style.order = ''; c.classList.remove('xfold'); });
    const P = xPicked(); P.forEach((c, k) => { c.style.order = String(500 + k * 2); });
    $('xGetH').hidden = !P.length;
    const rc = xResKey && xResKey !== '*' ? xCard(xResKey) || (xResKey === 'xOnePdf' ? $('dxfCard') : null) : null, at = !xMany && rc && P.includes(rc) ? rc : null;
    $('resultBox').style.order = at ? String(+at.style.order + 1) : '';
  }
  /** The row of the project's next step when that step is an export ('' otherwise). */
  const wfExportKey = () => (isAcc() ? 'doPdf' : drawOn() ? 'doDxf' : 'doKmz');
  function xNextKey() {
    let W = null; try { W = workflowModel(); } catch (e) { return ''; }
    const n = W && W.next && W.next.later ? W.steps.find((x) => !x.done && !x.later) : W && W.next; if (!n) return ''; // ((beta 7.69) a CEF plan or splicing details to make: not an export; the mark stays on the next export)
    return { export: wfExportKey(), backup: 'doBackup', complete: 'doCompletion', share: 'xShare', cef: 'doCef', cefx: 'doCef' }[n.go] || '';
  }
  /** beta 6.8 (UX step 6; reviewer): does an export of this project use credits (credits on, not the sample, not free, not acceptance)?
      The Uses credits badge and the One PDF hint ask the same. */
  function xCredits() { const c0 = creditOf(); return !isAcc() && !pmeta().sample && !creditFree() && !!(c0 && c0.on); }
  /** The One PDF hint: credits only where the badge says so; the splicing lock only when the project has splicing details. */
  function xOneHint() {
    const el = $('xOneHint'); if (!el) return; const name = S.project, spl = !!name && !isAcc() && !!splCables(name) && spliceStarted(name);
    el.textContent = ['Only the drawing shown on the Drawing.', xCredits() ? 'Uses credits, as the plan drawing does.' : '', spl ? 'The first one locks the splicing fibers as issued.' : ''].filter(Boolean).join(' ');
  }
  /** The badges: ★ Next step; Uses credits (credits on, a project that is not the sample or free); Finishes the task; Locks the PAT; Marks it sent. */
  function xBadges(next) {
    const acc = isAcc(), cat = taskCat(), cr = xCredits(); try { xOneHint(); } catch (e) { LOG.warn('export.onehint', errInfo(e)); }
    document.querySelectorAll('#export .xcard').forEach((c) => {
      const k = xKey(c), want = (c.dataset.badge || '').split(/\s+/), B = [];
      if (k && k === next) B.push(['next', '★ Next step']);
      if ((want.includes('credits') || k === 'doCompletion') && cr) B.push(['credits', 'Uses credits']); // (the completion report: the KMZ in it)
      if (want.includes('finish')) B.push(['finish', 'Finishes the task']);
      if ((want.includes('finish') || want.includes('lock')) && cat === 'PAT') B.push(['lock', 'Locks the PAT']);
      if (want.includes('sent')) B.push(['sent', 'Marks it sent']);
      const box = c.querySelector('.xbadges'); if (box) box.innerHTML = B.map(([cl, t]) => `<span class="xbadge ${cl}">${t}</span>`).join('');
    });
  }
  /** The ticks of #xMultiList (one per row that makes a file), ids ticked. */
  function xBoxes(ids) {
    const box = $('xMultiList'), cards = exportCards().filter((c) => !xSolo(c)), keys = cards.map(xKey).join(',');
    if (box.dataset.keys !== keys) {
      box.innerHTML = ''; box.dataset.keys = keys;
      cards.forEach((c) => { const l = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = xKey(c); l.append(cb, document.createTextNode(xName(c))); box.appendChild(l); });
    }
    box.querySelectorAll('input').forEach((cb) => { cb.checked = ids.includes(cb.value); });
  }
  function xRemember(k) { if (!k) return; const m = xMode(); if ((S.xLast || {})[m] === k) return; S.xLast = { ...(S.xLast || {}), [m]: k }; persist(); }
  /** Brings a row to the top of the sheet (its head; a row near the top: the sheet from its top, What do you need? in view). */
  function xScrollTo(c, smooth) {
    const body = $('export').querySelector('.body');
    requestAnimationFrame(() => { // ((beta 7.8, Export picks): the row picked under What you get, its title at the top: its choices and button under it)
      const t = c.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8, top = t < body.clientHeight * 0.3 ? 0 : t;
      if (smooth && body.scrollTo) body.scrollTo({ top, behavior: 'smooth' }); else body.scrollTop = top; });
  }
  /* ---- (Export picks; the owner: "make Plan style and Exports be: 1. Simple, intuitive and ease of use by the users (non technical, new
     users)"): What do you need? as tiles, quick picks (For the client, For the drafter, Everything), More exports folded; the rows
     picked under What you get, each with its You get and Change › (its choices); the checks before export, each with its Fix ›; one
     button at the foot: one file picked, its own row's button as before (Make the Google Earth map…); two or more, Several at once's
     (one ZIP, each with its own choices). The Plan drawing row gives two tiles: Plan to print (its One PDF, with the Drawing) and Plan
     for AutoCAD (its AutoCAD files). Nothing that makes a file changed. ---- */
  let xSel = []; // the tiles picked: their keys (the id of the button that makes the file), in the tiles' order
  const XMAIN = new Set(['doDxf', 'doKmz', 'doBoq', 'doPhotos', 'doCef', 'xShare', 'doPdf', 'doXlsx', 'doAccKmz']); // (the others under More exports)
  const XIC = { Excel: 'XLS', 'PDF · AutoCAD · Both': 'CEF' };
  /** The tiles of this project, in the screen's order: { k, c (its row), n, d, ic, main, solo (it makes no file here: alone) }. */
  function xTileList() {
    const cards = exportCards(), few = cards.length <= 3, out = [];
    cards.forEach((c) => {
      const k = xKey(c); if (!k) return;
      const tag = ((c.querySelector(':scope > .head .xtag') || {}).textContent || '').trim(), hint = ((c.querySelector(':scope > .head .xhint') || {}).textContent || '').trim();
      const b = { c, solo: xSolo(c), main: few || XMAIN.has(k) };
      if (k === 'doDxf') {
        if (drawOn() && !isAcc()) out.push({ ...b, k: 'xOnePdf', n: 'Plan to print', d: 'One PDF of the plan, for the client', ic: 'PDF' });
        out.push({ ...b, k: 'doDxf', n: 'Plan for AutoCAD', d: 'AutoCAD files (ZIP), for the drafter', ic: 'DXF' });
        return;
      }
      out.push({ ...b, k, n: xName(c), d: hint, ic: XIC[tag] || tag.split(/[\s·+]/)[0].slice(0, 4).toUpperCase() });
    });
    return out;
  }
  const xTileCard = (k) => (k === 'xOnePdf' ? $('dxfCard') : xCard(k));
  /** The rows picked, in the tiles' order. */
  const xPicked = () => [...new Set(xSel.map(xTileCard))].filter((c) => c && exportCards().includes(c));
  /** A row's tile for its key: the Plan drawing's AutoCAD files or One PDF, as What to make says. */
  const xTileOf = (k) => (k === 'doDxf' && planOut() === 'onepdf' && drawOn() && !isAcc() ? 'xOnePdf' : k);
  /** The quick picks (a survey): For the client, For the drafter, Everything. */
  const XPICKS = [
    { k: 'client', n: 'For the client', keys: (H) => [H.has('xOnePdf') ? 'xOnePdf' : 'doDxf', 'doBoq'] },
    { k: 'drafter', n: 'For the drafter', keys: () => ['doDxf', 'doKmz', 'doPhotos'] },
    { k: 'every', n: 'Everything', keys: (H, T) => T.filter((t) => t.main && !t.solo).map((t) => t.k) }];
  const XSHORT = { xOnePdf: 'plan PDF', doDxf: 'AutoCAD', doKmz: 'Google Earth', doBoq: 'materials', doPhotos: 'photos' };
  /** Picks these tiles (keys; a solo tile goes alone). o: open, its choices open (one row: Change ›, as a row opened before); scroll,
      smooth: the row brought into view; focus: on its title; keep: not remembered (S.xSel, per survey, acceptance or CEF plan). */
  function xPickSet(keys, o) {
    o = o || {}; const T = xTileList(), have = new Set(T.map((t) => t.k).filter((k) => permOk(xPermOf(k)))); // (beta 7.16, Permissions) a locked tile is never picked
    let K = [...new Set(keys || [])].filter((k) => have.has(k));
    const solo = K.filter((k) => T.find((t) => t.k === k).solo); if (solo.length && K.length > 1) K = [solo[solo.length - 1]];
    K = T.map((t) => t.k).filter((k) => K.includes(k));
    xSel = K; if (!o.keep) { S.xSel = { ...(S.xSel || {}), [xMode()]: K }; persist(); }
    const cad = K.includes('doDxf'), pr = K.includes('xOnePdf'); // the Plan drawing: AutoCAD files, the One PDF, or both (Several at once)
    if (cad !== pr) { const v = pr ? 'onepdf' : 'files'; if (planOut() !== v) { S.exp.planOut = v; persist(); } }
    xMany = K.length > 1;
    const P = xPicked(), one = K.length === 1;
    document.querySelectorAll('#export .xcard').forEach((c) => {
      const on = P.includes(c); c.classList.toggle('xsel', on); c.classList.toggle('xmany', on && xMany);
      if (!on || (o.open && !one)) c.classList.remove('xopen'); else if (o.open) c.classList.add('xopen');
      xChgLbl(c);
    });
    $('export').classList.toggle('xone', one);
    xBoxes(P.map(xKey)); dxfOutRender(); xTilesRender(); xChecksRender(); xGoRender(); xLayout();
    const c = one ? P[0] : null;
    if (c && o.scroll) xScrollTo(c, o.smooth);
    if (c && o.focus) requestAnimationFrame(() => { const h = c.querySelector(':scope > .head'); if (h && !$('export').hidden) try { h.focus({ preventScroll: true }); } catch (e) { /* old WebView */ } });
  }
  /** A row's choices: shown (Change ›) or folded. */
  function xChange(c, on) { c.classList.toggle('xopen', !!on); xChgLbl(c); xGoRender(); if (on) xScrollTo(c, true); }
  function xChgLbl(c) {
    const h = c.querySelector(':scope > .head'); if (!h) return; let l = h.querySelector('.xchgl');
    if (!l) { l = document.createElement('span'); l.className = 'xchgl'; l.setAttribute('aria-hidden', 'true'); h.appendChild(l); }
    const open = c.classList.contains('xopen'); l.textContent = open ? 'Close' : 'Change ›'; h.setAttribute('aria-expanded', String(open));
  }
  /** The quick picks, the tiles (More exports folded, opened when a tile of it is picked) and the Everything tile ((beta 7.80, interface fix 16) where the quick picks, a survey's, don't have it already). */
  function xTilesRender() {
    const T = xTileList(), H = new Set(T.map((t) => t.k).filter((k) => permOk(xPermOf(k)))), e = (x) => C.xmlEsc(String(x == null ? '' : x)), sel = new Set(xSel), same = (K) => K.length === xSel.length && K.every((k) => sel.has(k));
    const main = T.filter((t) => t.main), more = T.filter((t) => !t.main), every = main.filter((t) => !t.solo && H.has(t.k)).map((t) => t.k);
    // (beta 7.16, Permissions) a locked tile: shown, with 🔒 and what to do; a tap says it (the click gate); not in Everything nor the quick picks
    const tile = (t) => { const pk = xPermOf(t.k), lk = !H.has(t.k); return `<button type="button" class="xtile${lk ? ' permlock' : ''}" data-xt="${e(t.k)}"${lk ? ` data-perm="${pk}" aria-disabled="true" title="${e(permAsk(pk))}"` : ''} aria-pressed="${sel.has(t.k)}"><span class="fi" aria-hidden="true">${e(t.ic)}</span><b>${e(t.n)}</b><small>${e(lk ? `🔒 ${permAsk(pk)}` : t.d)}</small></button>`; };
    $('xTiles').innerHTML = main.map(tile).join('') + (every.length > 1 && xMode() !== 'survey' ? `<button type="button" class="xtile" data-xt="*all" aria-pressed="${same(every)}"><span class="fi" aria-hidden="true">ZIP</span><b>Everything</b><small>All of these in one ZIP</small></button>` : '');
    $('xTiles2').innerHTML = more.map(tile).join(''); $('xMoreT').hidden = !more.length;
    $('xMoreTSum').textContent = more.map((t) => t.n).join(', ');
    if (more.some((t) => sel.has(t.k))) $('xMoreT').open = true;
    const P = xMode() === 'survey' ? XPICKS.map((q) => ({ ...q, K: [...new Set(q.keys(H, T))].filter((k) => H.has(k)) })).filter((q) => q.K.length > 1) : [];
    $('xPicks').hidden = !P.length;
    const sum = (K) => { const t = K.map((k) => XSHORT[k] || k).join(' + '); return t.charAt(0).toUpperCase() + t.slice(1); };
    $('xPicks').innerHTML = P.map((q) => `<button type="button" class="xpk" data-xp="${q.k}" aria-pressed="${same(q.K)}"><b>${e(q.n)}</b><small>${e(q.k === 'every' ? 'All of these in one ZIP' : sum(q.K))}</small></button>`).join('');
  }
  /** The button at the foot, always on the screen: none picked, Pick what you need; one, worded as its row's own button, which it presses
      (that button shows itself, at the foot of its row, once the row's choices are open); two or more, one ZIP. */
  function xGoRender() {
    const n = xSel.length, P = xPicked(), b1 = n === 1 ? $(xSel[0]) : null;
    $('xGoBox').hidden = n === 1 && !!P[0] && P[0].classList.contains('xopen');
    $('xMultiGo').disabled = !n; $('xMultiGo').textContent = n >= 2 ? `Export ${n} files (one ZIP)` : b1 ? b1.textContent.trim() : 'Pick what you need';
    $('xMultiInfo').hidden = n < 2;
  }
  /** The checks before export, from the app's own: the poles on no cable (Fix ›: on the map, one at a time), the poles left out of the
      files (Show ›: the Records list); with the plan picked, the company template and the road pack and offline map of the area (as
      under the plan's You get: Get it, Get the roads, Download the map). ✓: what is fine. */
  let xChk = [];
  function xChecksRender() {
    const box = $('xChecks'); if (!box) return; const acc = isAcc(), cef = !acc && !!S.project && isCefProj(), L = [], e = (x) => C.xmlEsc(String(x == null ? '' : x));
    if (S.project && !acc && !cef) {
      const on = onCableIds(), loose = loosePoles(), left = new Set((pmeta().xLeft || []).map(String)), nw = loose.filter((p) => !left.has(String(p.id)));
      const np = xNow(projPoints).filter((p) => elemOf(p) === 'Pole').length, hid = xHiddenIds().size;
      if (loose.length) L.push(['no', `${loose.length} pole${loose.length === 1 ? '' : 's'} on no cable${nw.length ? '' : ' (exported as they are)'}`, 'Fix ›', 'loose']);
      else if (on.size && np) L.push(['ok', np === 1 ? 'The pole is on a cable' : `${np} poles, all on a cable`]);
      if (hid) L.push(['no', `${hid} left out of the files (on no cable)`, 'Show ›', 'hidden']);
      if (isOdn()) { let T = null; try { T = odnTree(); } catch (x) { T = null; } const nt = T ? T.notes : [], B = nt.filter((x) => x.k === 'bare').map((x) => { const p = points.find((q) => String(q.id) === String(x.rec)); return (p && p.poleId) || 'a pole with no ID'; }); // ((beta 7.76, data links 24 and 29) said here too: nothing is stopped by them
        if (B.length) L.push(['no', `Cables are spliced at ${B.slice(0, 6).join(', ')}${B.length > 6 ? ` and ${B.length - 6} more` : ''} and ${B.length === 1 ? 'it has' : 'they have'} no closure`, 'Show ›', 'odnnet']);
        nt.filter((x) => x.k === 'odf').forEach((x) => L.push(['no', x.t, 'Show ›', 'odnnet'])); const X = oltCheck(S.project); if (X) L.push(['no wide', X.t, X.k === 'none' ? 'Take the pin\u2019s' : 'Make them the same', 'olt']); }
      if (svPurpose() === 'As-built') L.push(...asbChecks(S.project)); // ((beta 7.76.1, data links 20 and 40) its As-Plan has changed since
      if (xSel.includes('doDxf') || xSel.includes('xOnePdf')) {
        const tpl = dxfMode() === 'tpl'; let N = null; try { N = planNeeds(S.project); } catch (x) { N = null; }
        const ctp = tplTestFor('geo'); // ((stage 11, templates) the testing template on this admin phone)
        if (tpl && ctp) L.push(['no', `${TPL_TEST_SAY}: on ${ctp.name} (its files say TEST)`]); // (a warning, not a tick: a calibration plan)
        else if (tpl && projTpl(S.project)) L.push(['ok', 'On the plan template that came with this project']); // ((beta 7.57, matching shares))
        else if (tpl && !S.dxfSeed && !seedBusy) L.push(['no', `No company template on this ${DEV}`, 'Get it ›', 'tpl']);
        else if (tpl && S.dxfSeed) L.push(['ok', 'On your company’s plan template']);
        if (N && N.roads && (tpl || $('dxfRoads').checked)) L.push(['no', `The road pack of ${N.roads.regions.length === 1 && REGION_BY[N.roads.regions[0]] ? REGION_BY[N.roads.regions[0]][2] : 'this area'} is not on this ${DEV}`, 'Get it ›', 'roads', N.roads.regions[0] || '']);
        if (N && N.map && tpl) L.push(['no', `The offline map of this area is not on this ${DEV}`, 'Get it ›', 'map']);
        const RK = tpl && $('dxfRoads').checked ? rkKnown(S.project) : null; // ((beta 7.14, Roads again) the roads the plan keeps (since its first preview or export), got again from here too)
        if (RK) L.push(['ok', `Roads kept with this project since ${dateOnly(RK.at)} (${RK.from})`, 'Get again ›', 'roadsAgain']);
      }
    }
    xChk = L; box.hidden = !L.length;
    box.innerHTML = L.map(([k, t, b, a, v], n) => `<div class="xchk ${k}"><i aria-hidden="true">${k === 'ok' ? '✓' : '!'}</i><span>${e(t)}</span>${b ? `<button type="button" class="btn sm" data-xfix="${n}" aria-label="${e(`${b.replace(' ›', '')}: ${t}`)}">${e(b)}</button>` : ''}</div>`).join('');
  }
  $('xChecks').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-xfix]'); if (!b) return; const x = xChk[+b.dataset.xfix]; if (!x) return; const what = x[3];
    LOG.info('export.check.fix', { what });
    if (what === 'loose') { const ids = loosePoles().map((p) => p.id); if (ids.length) xfStart(ids, null, false); }
    else if (what === 'odnnet') guard(() => odnOpen(), 'Not opened'); else if (what === 'olt') guard(() => oltFix(S.project), 'Not changed');
    else if (what === 'asbTake') guard(() => asbTake(S.project), 'Not taken'); else if (what === 'asbUndo') guard(() => asbTakeBack(S.project), 'Not undone');
    else if (what === 'hidden') { $('listSearch').value = 'not exported'; renderList(); openSheet('list'); }
    else if (what === 'tpl') { if (seedId()) $('dxfTplGet').click(); else openStyle('advanced', 'stFile'); }
    else if (what === 'roadsAgain') { if (!rkAgainOn) guardRun(() => roadsAgain('export'), 'Roads not got again'); } // ((beta 7.14, Roads again) asked first, as on the Drawing)
    else guard(() => mapsGuide(what, x[4] || ''), 'Maps not opened');
  });
  // a tile: picked or not (a solo tile alone); Everything: every main tile, or none; a quick pick: its tiles
  $('export').addEventListener('click', (ev) => {
    const t = ev.target.closest && ev.target.closest('#export [data-xt], #export [data-xp]'); if (!t) return;
    const T = xTileList(), every = T.filter((x) => x.main && !x.solo).map((x) => x.k);
    if (t.dataset.xp) { const q = XPICKS.find((x) => x.k === t.dataset.xp), H = new Set(T.map((x) => x.k)); if (q) xPickSet(q.k === 'every' && t.getAttribute('aria-pressed') === 'true' ? [] : q.keys(H, T)); return; } // ((beta 7.80) Everything tapped again: none, as its tile did)
    const k = t.dataset.xt;
    if (k === '*all') { xPickSet(t.getAttribute('aria-pressed') === 'true' ? [] : every); return; }
    const x = T.find((y) => y.k === k); if (!x) return;
    if (xSel.includes(k)) xPickSet(xSel.filter((y) => y !== k));
    else xPickSet(x.solo ? [k] : [...xSel.filter((y) => !(T.find((z) => z.k === y) || {}).solo), k]);
    xRemember(k === 'xOnePdf' ? 'doDxf' : k);
  });
  /** Opens one row and closes the others ('' : none open). (beta 7.8, Export picks): picks it alone, its choices open (the Plan drawing as What to
      make says). */
  function xOpen(key, how) {
    how = how || {};
    if (!key) { xPickSet([], { keep: true }); return; }
    xPickSet([xTileOf(key)], { open: true, scroll: how.scroll !== false, smooth: how.smooth, focus: how.focus });
  }
  /** Several at once: every row a tick (its head), the ticked rows open with their names and choices, their own buttons hidden; one
      button for a ZIP with them all. (beta 7.8, Export picks): the tiles of these rows picked. */
  function xManyOn(ids) { xPickSet((ids || []).map(xTileOf)); }
  function xManyOff(key) { xOpen(key || ''); }
  function applyXPick() { xPickSet(xTicked().map(xTileOf)); }
  // ((beta 7.8, Export picks): Several at once (one ZIP)… and Again went: the tiles picked are one ZIP, and are picked again next time)
  /** The project's line of the Completion report: its button (again, once complete) and what it does in this kind of task. */
  function complRender() {
    const m = pmeta(), cat = taskCat();
    $('doCompletion').textContent = m.completedAt ? 'Make the report again' : 'Finish the task and make the report';
    $('complGet').textContent = cat === 'PAT' ? 'page 1 with the sign-off, then the photos of each deficiency. This also completes and locks the PAT, and sends the date to the online sheet.'
      : cat === 'FAT' ? 'page 1 with the sign-off and the inspector’s approval (it needs the inspector’s approval QR), then the photos of each deficiency. This also marks the FAT complete.'
        : cat === 'Cleanup' ? 'page 1 with the sign-off, then the photos of each item as found and fixed. This also marks the cleanup complete.'
          : 'page 1 with the sign-off, then the photos and the BOQ. This also marks the task complete and sends the date to the online sheet.';
  }
  function showExport(pick, opts) {
    opts = opts || {};
    permRows(); // (beta 7.16, Permissions) a locked feature's rows: 🔒 and what to do
    renderDxfTpl(); // v2.30
    try { renderDxfNeed(); } catch (e) { LOG.warn('plan.need', errInfo(e)); } // v2.43 beta 2.1
    const cards = exportCards(), acc = isAcc(), keys = cards.map(xKey), next = xNextKey(), last = (S.xLast || {})[xMode()];
    xBadges(next); complRender();
    $('boqCardText').textContent = svPurpose() === 'As-built' && !acc // v2.26.1
      ? 'what was built, by size, against the As-Plan (its KMZ as this project’s reference): planned, built and the difference, with the IDs, the planned elements not found and what was built outside the plan. The same BOQ is in the Completion report and in Route and span lengths.'
      : 'what the plan needs, by size: new Globe poles by size and class, clamps by size and pole owner, clamp types by size, ODF by size and connector, closures by size, with the IDs, and what has no size yet. The same BOQ is in the Completion report and in Route and span lengths.';
    // (beta 7.8, Export picks): a row asked for (Export plan, the next step's button, Show me…): its tile alone, its choices open; else the project's
    // next step when it is an export, else the tiles picked last, else the first tile
    if (pick && keys.includes(pick) && !permOk(xPermOf(pick))) { permSay(xPermOf(pick), `export:${pick}`); pick = null; } // (beta 7.16, Permissions)
    if (pick && keys.includes(pick)) { xRemember(pick); xOpen(pick, { focus: !opts.noFocus }); return; }
    const T = xTileList(), kept = ((S.xSel || {})[xMode()] || []).filter((k) => T.some((t) => t.k === k));
    const want0 = next && keys.includes(next) ? [xTileOf(next)] : kept.length ? kept : last && keys.includes(last) ? [xTileOf(last)] : T.length ? [T[0].k] : [];
    const free = (k) => permOk(xPermOf(k)), T1 = T.find((t) => free(t.k)), want = want0.filter(free).length ? want0.filter(free) : T1 ? [T1.k] : []; // ((beta 7.16, Permissions) a locked tile: the first one allowed instead)
    xPickSet(want, { keep: true });
    requestAnimationFrame(() => { const b = $('export').querySelector('.body'); if (b && !$('export').hidden) b.scrollTop = 0; });
  }
  /** beta 6.7 (UX step 3 fixes; review): Export on top again after a screen opened over it (Look › Change ›: Plan settings and its Drawing
      style; Get the roads: Maps; the CEF editor, the splicing details): what they change is shown anew. Before, the Look line still said
      "Your own · 1 change: Pole labels: Standard" after Tidy was chosen there. The open row, the ticks and the scroll stay. */
  function xBackOn() {
    if ($('export').hidden) return;
    try { renderDxfTpl(); renderDxfNeed(); xBadges(xNextKey()); complRender(); xTilesRender(); xChecksRender(); } catch (e) { LOG.warn('export.back', errInfo(e)); } // ((beta 7.8, Export picks): + the tiles and checks)
  }
  // a row's head: opens it (closes the others), or closes it; in Several at once, its tick. (beta 7.8, Export picks): a row picked: Change › (its
  // choices shown or folded); a row not picked (a test's click): picked alone, its choices open
  $('export').addEventListener('click', (e) => {
    const h = e.target.closest && e.target.closest('#export .xcard > .head'); if (!h) return;
    const c = h.parentElement, k = xKey(c); if (!k) return;
    if (!c.classList.contains('xsel')) { xRemember(k); xOpen(k, { smooth: true }); return; }
    xChange(c, !c.classList.contains('xopen'));
  });
  // the row used: kept (the bar's Export opens on it next time); not while Several at once makes its files. beta 6.7 (UX step 3 fixes):
  // the row whose button was pressed (a tap, Show me, the next step, the tests' click()) is where Your file is ready goes
  $('export').addEventListener('click', (e) => { if (xCollect) return; const b = e.target.closest && e.target.closest('#export .xcard > button:not(.head)'); if (!b) return; xBtnKey = xKey(b.parentElement); if (e.isTrusted) xRemember(xBtnKey); }, true);
  $('xMultiList').addEventListener('change', () => { // (the tests tick here: one ticked opens its row, two or more open Several at once; (beta 7.8, Export picks): their tiles)
    const ids = xTicked();
    if (ids.length > 1) xManyOn(ids); else if (ids.length === 1) { xRemember(ids[0]); xOpen(ids[0]); } else xPickSet([]);
  });
  $('xOther').addEventListener('click', () => { $('export').classList.add('planall'); $('xOther').hidden = true; xLayout(); }); // Export plan: the other rows too
  $('xMultiGo').addEventListener('click', async () => {
    if (xSel.length === 1) { const b = $(xSel[0]); if (b) b.click(); return; } // ((beta 7.8, Export picks): one file: its row's own button)
    const ids = xSel.length > 1 ? xSel.slice() : [...$('xMultiList').querySelectorAll('input:checked')].map((c) => c.value); // ((beta 7.8, Export picks): the tiles picked)
    if (ids.length < 2) { toast('Pick two or more (one file: its own button)', 4000); return; }
    { const lk = ids.map(xPermOf).find((k) => !permOk(k)); if (lk) { permSay(lk, 'several'); xPickSet(xSel.filter((k) => permOk(xPermOf(k)))); return; } } // (beta 7.16, Permissions) nothing made half
    const permDone = permFreeze(); // (beta 7.16, Permissions) a sync meanwhile does not stop it half-made
    xCollect = []; const failed = [];
    try {
      for (const id of ids) {
        const n0 = xCollect.length; lastGuard = null; $(id).click(); await (lastGuard || Promise.resolve());
        if (xCollect.length === n0) failed.push((exportCards().find((c) => c.querySelector('#' + id)) || { querySelector: () => ({ textContent: id }) }).querySelector('.head b').textContent);
      }
    } finally { const files = xCollect; xCollect = null; if (files.length) {
      busy('Putting the files in one ZIP…');
      const parts = []; for (const f of files) parts.push({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) });
      busy(false);
      offerResult(new Blob(C.makeZipParts(parts), { type: 'application/zip' }), `${fileBase()}_exports_${stamp8()}.zip`);
      LOG.info('export.multi', { files: files.length, failed: failed.length });
      if (failed.length) toast(`In the ZIP: ${files.length} file${files.length === 1 ? '' : 's'}. Not made: ${failed.join(', ')} (see the message above)`, 7000);
    } else toast(`No file was made${failed.length ? `: ${failed.join(', ')}` : ''}`, 6000); permDone(); }
  });
