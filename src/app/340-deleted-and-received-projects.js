  /* ================= (beta 7.59) Recently deleted =================
     The owner's review (15 Dec): one wrong tap on Delete lost a day's survey. Delete keeps the project's whole-project file (bundleZip: the file Share and
     backups use, with its records, photos, Drawing, Plan style, plan template, splicing details, CEF plans, the notes and photos on the plan and its KMZ
     reference) in IndexedDB ('packs', BIN_PRE), with what is this phone's own about it (its folder, its share and update numbers, its team), before anything
     is deleted; then deleteProjectNow as before (the offline map packs are the phone's, not the project's: Delete never touches them, so a restored
     project has them as before; only an older version's per-project area entries, S.areas, go as before). For 7 days Undo (the bar, 6 s)
     or Restore (Projects › Recently deleted) opens it through the path of a shared file (restoreMeta; a project of that name here: Replace / Keep both /
     Cancel); Empty now, or 7 days, removes it for good. S.bin lists them (the file stays in IndexedDB only). */
  const BIN_PRE = '~bin:', BIN_DAYS = 7, BIN_OWN = ['shares', 'recv', 'updates', 'team', 'chg', 'lookSaid']; // (BIN_OWN: what Replace also keeps, deleteProjectNow)
  const binList = () => (Array.isArray(S.bin) ? S.bin.filter((x) => x && typeof x.k === 'string' && x.k.startsWith(BIN_PRE) && x.name) : []);
  const binEnds = (x) => (Date.parse(x.deletedAt) || 0) + BIN_DAYS * 86400000;
  const binShared = (m) => !!(m && (m.shares || m.recv || m.team));
  /** What the question says (also in Project details). */
  const binText = (name) => `It moves to Recently deleted for ${BIN_DAYS} days, then it's removed from this ${DEV}.${binShared(pmeta(name)) ? ' Teammates keep their own copy.' : ''}`;
  /** Keeps the project in Recently deleted, then deletes it as before (with no room: asked whether to delete it for good). Returns whether it was deleted. */
  async function binDelete(name) {
    let kept = null;
    try { kept = await binKeep(name); } catch (e) { LOG.warn('project.bin.keep.fail', errInfo(e)); kept = null; } finally { busy(false); }
    if (!kept && !(await ask('Delete for good?', `There isn't room to keep “${name}” in Recently deleted. Delete it for good?`, [{ label: 'Keep', value: false }, { label: 'Delete for good', value: true, primary: true, danger: true }]))) return false;
    await deleteProjectNow(name, { bin: !!kept });
    if (kept) binBar(kept); renderBinRow();
    return true;
  }
  /** The project's file and what is this phone's own about it, kept (its line in S.bin), or an error (nothing kept, nothing deleted). */
  async function binKeep(name, o) { // (o.replaced: (beta 7.83, gap N1) a Replace takes its place; o.exact: its details as they are, for the way back)
    const m = pmeta(name), recs = points.filter((p) => p.project === name).length, photos = projPhotos(name), ownLook = !!lookOf(name).own;
    const zip = await bundleZip([name]); // (its file carries the Plan style its plans are made with: this phone's when it has none of its own (ownLook))
    const info = { k: `${BIN_PRE}${uid()}`, name, kind: projKind(name), records: recs, photos, deletedAt: new Date().toISOString(), folder: m.folder || '', shared: binShared(m), added: (S.pfAdded || {})[name] || '', ...(o && o.replaced ? { replaced: 1 } : {}) };
    await dbPut('packs', { ...info, ...(o && o.exact ? { exact: o.exact } : {}), own: JSON.parse(JSON.stringify(Object.fromEntries(BIN_OWN.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])))), ownLook, zip }); // (resolves once IndexedDB has it: the transaction completed)
    S.bin = [...binList(), info]; persist();
    LOG.info('project.bin.keep', { kind: info.kind, records: recs, photos, kb: Math.round(zip.size / 1024) });
    return info;
  }
  /** After Delete: "Deleted “<name>”" with Undo, 6 seconds. */
  let binBarT = null;
  function binBar(info) {
    $('binBarText').textContent = `Deleted “${info.name}”`; $('binBar').dataset.k = info.k; $('binBar').hidden = false;
    clearTimeout(binBarT); binBarT = setTimeout(() => { $('binBar').hidden = true; }, 6000);
  }
  $('binUndo').addEventListener('click', () => guard(async () => {
    const k = $('binBar').dataset.k; $('binBar').hidden = true; clearTimeout(binBarT);
    const x = binList().find((y) => y.k === k); if (x) await binRestore(x);
  }, 'Not restored'));
  const binLook = (rec, meta) => { if (rec.ownLook === false && meta.drawing && meta.drawing.stores && meta.drawing.stores.look) { delete meta.drawing.stores.look; if (meta.drawing.at) delete meta.drawing.at.look; } };
  /** Opens a kept project through the path of a shared file (restoreMeta); a project of that name here: 7.57's Replace / Keep both / Cancel. Then its copy goes. */
  async function binRestore(x) {
    if (pointsLost) throw new Error(`The records did not load from the ${DEV}\u2019s storage at start: close and reopen G-eSAA first`);
    const rec = await dbGet('packs', x.k).catch(() => null);
    if (!rec || !(rec.zip instanceof Blob)) { S.bin = binList().filter((y) => y.k !== x.k); persist(); renderBin(); renderBinRow(); throw new Error(`its kept copy is no longer on this ${DEV}`); }
    let z, b, meta;
    busy('Reading file…');
    try { const dec = (u) => new TextDecoder().decode(u); z = await zipReader(rec.zip); b = JSON.parse(dec(await z.get('bundle.json'))); meta = JSON.parse(dec(await z.get(b.projects[0].file))); } finally { busy(false); }
    binLook(rec, meta); // (it had no Plan style of its own: the file carries this phone's; it uses this phone's again, as before)
    const name = meta.project || x.name; let mode = 'new';
    if (!allProjects().includes(name) && S.meta && S.meta[name]) mode = 'replace'; // (only details left of a project of that name: they go, as restoreZip's Replace)
    else if (allProjects().includes(name)) {
      const H = fileHolds(meta, { who: 'Recently deleted', first: 'Recently deleted', company: '', at: x.deletedAt, by: b.exportedBy || {}, n: 0, tplHere: await tplHashHere(), cefHere: await cefHashHere(), has: (pid) => z.has(`photos/${pid}.jpg`) || z.has(`thumbs/${pid}.jpg`) });
      mode = await openAsk(name, H, ''); if (!mode) return null;
      if (mode === 'replace') await closeAll(); // (no screen of the project that is about to be replaced stays open)
    }
    let proj = null;
    try { proj = await restoreMeta(z, meta, '', { quiet: true, mode, who: 'Recently deleted', shared: false }); } finally { busy(false); }
    proj = proj || name;
    if (S.meta && S.meta[proj]) { // what was this phone's own about it: back as it was (Replace: the one it replaces keeps its own; Keep both: a copy of its own)
      const back = {}; if (mode === 'new') for (const [k, v] of Object.entries(rec.own || {})) if (BIN_OWN.includes(k) && S.meta[proj][k] === undefined) back[k] = v;
      if (mode !== 'replace' && x.folder && (S.projFolders || []).some((f) => f && f.id === x.folder)) back.folder = x.folder; // (its folder when it is still there; else the top level)
      if (Object.keys(back).length) { S.meta[proj] = { ...S.meta[proj], ...back }; if (back.folder) delete S.meta[proj].pfPath; }
      if (mode === 'new' && rec.exact) replExact(proj, rec.exact); // ((beta 7.83, gap N1) one a Replace could not put back: word for word, with its reference KMZ)
    }
    if (mode !== 'replace' && x.added && S.pfAdded) S.pfAdded[proj] = x.added; // ((beta 7.67) the day it came, as it was)
    await dbDel('packs', x.k).catch(() => {}); S.bin = binList().filter((y) => y.k !== x.k); persist();
    LOG.info('project.bin.restore', { mode, kind: x.kind, records: meta.points.length });
    renderPoles(); fitProject(); renderProjects(); renderBin();
    toast(`Restored “${proj}”`, 3500);
    return proj;
  }
  /** Each kept copy older than 7 days removed for good (at the start, and when Recently deleted opens), and a copy with no line in S.bin (a delete cut short). */
  async function binSweep() {
    const now = Date.now(), L = binList(), old = L.filter((x) => !(binEnds(x) > now));
    for (const x of old) await dbDel('packs', x.k).catch(() => {});
    if (old.length || L.length !== (Array.isArray(S.bin) ? S.bin.length : 0)) { S.bin = L.filter((x) => !old.includes(x)); persist(); }
    if (old.length) LOG.info('project.bin.sweep', { removed: old.length, left: binList().length });
    try {
      const have = new Set(binList().map((x) => x.k)), stray = (await dbKeys('packs')).map(String).filter((k) => k.startsWith(BIN_PRE) && !have.has(k));
      for (const k of stray) await dbDel('packs', k).catch(() => {}); if (stray.length) LOG.info('project.bin.stray', { removed: stray.length });
    } catch (e) { /* at the next start */ }
    renderBinRow(); if (!$('binSheet').hidden) renderBin();
  }
  /** Projects: "Recently deleted · N" at the end of the list, when there is one. */
  function renderBinRow() { const n = binList().length; $('binRowBox').hidden = !n; $('binRowT').textContent = `Recently deleted · ${n}`; }
  const binDay = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; const n = new Date(), y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1); return d.toDateString() === n.toDateString() ? 'today' : d.toDateString() === y.toDateString() ? 'yesterday' : dateOnly(iso); };
  /** Recently deleted: each project (its name, records, when deleted and when it is removed for good) with Restore; Empty now. */
  function renderBin() {
    const L = binList().slice().sort((a, b) => (a.deletedAt < b.deletedAt ? 1 : -1)), box = $('binList'); box.innerHTML = '';
    L.forEach((x) => {
      const r = document.createElement('div'), t = document.createElement('span'), nm = document.createElement('b'), n = document.createElement('span'), w = document.createElement('span'), b = document.createElement('button');
      r.className = 'binrow'; r.dataset.k = x.k; t.className = 't'; nm.textContent = x.name; n.className = 'bn'; n.textContent = pl1(+x.records || 0, x.kind === 'survey' ? 'record' : 'element');
      w.className = 'bw'; w.textContent = `${x.replaced ? 'Replaced' : 'Deleted'} ${binDay(x.deletedAt)} · removed for good on ${dateOnly(new Date(binEnds(x)).toISOString())}`; t.append(nm, n, w);
      b.type = 'button'; b.className = 'btn sm'; b.textContent = 'Restore'; b.addEventListener('click', () => guard(() => binRestore(x), 'Not restored'));
      r.append(t, b); box.appendChild(r);
    });
    $('binNone').hidden = !!L.length; $('binEmpty').disabled = !L.length;
  }
  $('binRow').addEventListener('click', () => { openSheet('binSheet'); renderBin(); binSweep().catch((e) => LOG.warn('project.bin.sweep', errInfo(e))); });
  $('binEmpty').addEventListener('click', () => guard(async () => {
    const L = binList(); if (!L.length) return;
    if (!(await ask(`Remove ${L.length} project${L.length === 1 ? '' : 's'} for good?`, 'This frees the space now. It can\'t be undone.', [{ label: 'Cancel', value: false }, { label: 'Remove for good', value: true, primary: true, danger: true }]))) return;
    for (const x of L) await dbDel('packs', x.k).catch(() => {});
    S.bin = binList().filter((x) => !L.some((y) => y.k === x.k)); persist();
    LOG.info('project.bin.empty', { removed: L.length });
    renderBin(); renderBinRow(); toast('Removed for good', 2500);
  }, 'Not removed'));
  /** (beta 7.57, no merge) o.replace: a project from a file takes its place (Replace). Everything of this phone's copy goes as in Delete, but its offline
      maps (they are of the place) and its place in the list; nothing is said or drawn (the file's project follows). What is this phone's own about it is
      handed back, to be kept: its share and update numbers, its team, its folder. */
  async function deleteProjectNow(name, o) {
    const rep = !!(o && o.replace), hold = rep && !!S.repl && S.repl.name === name; // ((beta 7.83, gap N1) hold: a Replace under way: its reference KMZ, roads and places stay in the storage until it is done, for the way back)
    if (rhV && rhV.proj === name) rhViewOut(); // (the Drawing on another plan of it: the project's own details first)
    const pts = points.filter((p) => p.project === name), m = pmeta(name);
    LOG.info(rep ? 'project.replace' : 'project.delete', { cat: projKind(name), completed: !!m.completedAt, records: pts.length, sample: !!m.sample });
    let i = 0;
    const ids = new Set(pts.map((p) => p.id)), pids = [];
    for (const p of pts) { busy(`${rep ? 'Replacing' : 'Deleting'} ${++i} / ${pts.length}`, i / pts.length); await dbDel('points', p.id); pids.push(...allPids(p)); }
    await deletePhotosIfUnused(pids, ids); if (!rep) busy(false);
    points = points.filter((p) => p.project !== name);
    if (cefHooks.drop) await cefHooks.drop(name); // v2.44: the photos of its CEF plans
    if (splHooks.drop) await splHooks.drop(name); // ((stage 28) the photos of its splicing)
    { const used = new Set(); for (const [k, v] of Object.entries(S.meta || {})) if (k !== name) for (const n of notesOf(v)) if (n.photo && n.photo.pid) used.add(n.photo.pid); // ((beta 7.57) but one that a copy kept beside it still shows)
      for (const n of notesOf(m)) if (n.photo && n.photo.pid && !used.has(n.photo.pid)) await dbDel('photos', n.photo.pid).catch(() => {}); } // ((beta 7.12, Drawing edit) the photos added on its plan)
    { const rid = (m.planRoads || {}).id; if (rid && !hold) { await dbDel('packs', RK_PRE + rid).catch(() => {}); rkMem.delete(rid); } } // ((beta 7.10, Plan kept) the roads kept with its plan)
    { const lid = (m.plLock || {}).id; if (lid && !hold) { await dbDel('packs', LK_PRE + lid).catch(() => {}); lkMem.delete(lid); } } // ((beta 7.21, fast edits) the places kept with its plan)
    for (const k of ['b', 'm']) { const Q = ((((m.rtaEd || {})[k] || {}).one) || {}).plLock; if (Q && Q.id && !hold) { await dbDel('packs', LK_PRE + Q.id).catch(() => {}); lkMem.delete(Q.id); } } // ((beta 7.57) and with its other plans (the proposed poles, the merged plan))
    drwPhMem.delete(name); psDrop(name); // ((stage 35, item 123) its plan kept, in memory and on the phone)
    drwRef.delete(name); // ((beta 7.57) its Drawing's items as last seen: a project of that name later is not compared with them)
    for (const A of [drwUndoStack, drwRedoStack]) for (let j = A.length - 1; j >= 0; j--) if (A[j].project === name) A.splice(j, 1); // (and its Drawing's Undo and Redo steps)
    for (const k of [...rhStk.keys()]) if (k.startsWith(`${name}|`)) rhStk.delete(k);
    const keep = {}; if (rep) for (const k of ['shares', 'recv', 'updates', 'team', 'chg', 'folder', 'lookSaid']) if (m[k] !== undefined) keep[k] = m[k]; // (lookSaid: “came with its own Plan style” was said for it once)
    if (S.meta) delete S.meta[name];
    await tplSweep(); // ((beta 7.57, matching shares) the template and logo that came with it, when no other project uses them)
    if (!rep) for (const ar of (S.areas || []).filter((x) => x.project === name)) await deleteArea(ar.id);
    if (refInfo(name)) { if (!hold) await dbDel('packs', refKey(refInfo(name).id)).catch(() => {}); const r = { ...S.refs }; delete r[name]; S.refs = r; if (refFor === name) { refGeo = null; refFor = null; } }
    if (rep) { if (S.lookOn === name) { lookPut(S.lookMine); delete S.lookMine; delete S.lookOn; } persist(); return keep; } // (its Plan style in use: this phone's own back, until the file's project brings its own)
    S.projects = S.projects.filter((x) => x !== name); if (S.pfAdded) delete S.pfAdded[name]; // ((beta 7.67) made again: added again)
    if (S.project === name) S.project = allProjects()[0] || '';
    persist();
    renderPoles(); drawAreas(); renderProjects();
    if (!(o && o.bin)) toast(`Deleted "${name}"`); // ((beta 7.59) kept in Recently deleted: the bar with Undo says it)
    return null;
  }
  function openTask(name, o) {
    if (!name || name === S.project) return;
    S.project = name; persist(); renderPoles(); if (!(o && o.keepView)) fitProject(); $('curMore').open = false; renderProjects(); // v2.42.28: keepView (Open from another project's pole)
    const body = $('projects').querySelector('.body'); if (body) body.scrollTop = 0;
    toast(`Now working on: ${name}`);
    if (cefHooks.isCef && cefHooks.isCef(name)) closeAll().then(() => cefHooks.open(name)); // v2.44: a CEF-Plan project opens its plan
  }
  $('tmNew').addEventListener('click', () => openNewProject());
  $('tmStepsBtn').addEventListener('click', () => { S.tmSteps = !S.tmSteps; persist(); renderProjects(); });
  /** The next stage from this PAT or cleanup on this phone: start it, or open the one already started. */
  const childOf = (name, stage) => allProjects().find((x) => pmeta(x).mode === 'acceptance' && pmeta(x).stage === stage && pmeta(x).fromPat === (pmeta(name).fromPat || name) && (stage === 'Cleanup' || pmeta(x).fromStage === (pmeta(name).stage || 'PAT')));
  /** The FAT of a PAT (started from it or from its cleanup) or of a cleanup. */
  const fatOf = (name) => childOf(name, 'FAT') || ((pmeta(name).stage || 'PAT') === 'PAT' && childOf(name, 'Cleanup') ? childOf(childOf(name, 'Cleanup'), 'FAT') : null);
  function renderStageActs(m) {
    const st = m.stage || 'PAT', done = !!m.completedAt, cl = st === 'PAT' ? childOf(S.project, 'Cleanup') : null, fat = fatOf(S.project);
    const sc = $('startCleanup'), sf = $('startFat'), hint = $('stageHint');
    if (m.noDefects) { // v2.23: nothing to rectify: no cleanup, no FAT
      sc.hidden = true; sf.hidden = true; $('sendPat').hidden = true; $('shareWarn').hidden = true; hint.hidden = false;
      hint.textContent = `No deficiencies found: the PAT and the FAT are done (${dateOnly(m.completedAt)}). No defect cleanup or FAT is needed.`; return;
    }
    sf.hidden = false; $('sendPat').hidden = false;
    // v2.23: the FAT only after the contractor's cleanup is completed (on this phone); else no FAT button
    const clDone = st === 'Cleanup' ? done : !!(cl && pmeta(cl).completedAt);
    if (!fat && !clDone) sf.hidden = true;
    sc.hidden = !(st === 'PAT' && (done || cl));
    sc.textContent = cl ? `🛠 Open the defect cleanup “${cl}”` : '🛠 Start the defect cleanup (photo each fix)';
    sf.textContent = fat ? `✓ Open the FAT “${fat}”` : cl ? '✓ Start the FAT from the completed cleanup' : '✓ Start the FAT (check each fix on site)';
    sf.classList.toggle('primary', done && (st === 'Cleanup' || !!cl));
    sc.classList.toggle('primary', !cl);
    hint.hidden = !done;
    hint.textContent = st === 'PAT' ? (cl && !clDone ? `PAT completed. The defect cleanup “${cl}” is in progress: the FAT starts once it is completed.` : 'PAT completed. Next: the defect cleanup — the contractor photographs each fixed item (with a note if needed) — then, once the cleanup is completed, the FAT, where the inspector checks each fix on site with a photo.')
      : 'Cleanup completed. Next: the FAT — the inspector checks each fix on site with a photo (share the cleanup KMZ, or start the FAT here).';
    if (st === 'Cleanup' && !done) { hint.hidden = false; hint.textContent = 'When every item is fixed and photographed, mark the cleanup complete: the FAT starts only from a completed cleanup (here, or from its shared KMZ).'; }
  }
  $('startCleanup').addEventListener('click', () => guard(async () => {
    const cl = childOf(S.project, 'Cleanup'); if (cl) { openTask(cl); return; }
    if (!(await shareGate('fix'))) return;
    await startStageFrom(S.project, 'Cleanup');
  }, 'Defect cleanup not started'));
  /** Inspection types: all ticked unless the user unticks some (v2.10). */
  const allInspTypes = () => inspList().slice();
  /** (beta 7.59, lists) The inspection types: the online sheet's Lists tab, else the company list's (Company look), else the built-in ones. */
  function inspList() { return sheetList('insp') || formText().types || []; }
  /** (beta 7.59, lists) A project's inspection types: the list's, then those the project has ticked that the list no longer has. */
  function inspFor(m) { return [...new Set([...inspList(), ...(m && Array.isArray(m.inspTypes) ? m.inspTypes : [])])]; }
  /** Before the KMZ goes to the next stage: nothing recorded or no deficiency blocks it; missing photos are flagged. */
  function shareCheck() {
    const recs = projPoints(), stage = pmeta().stage || 'PAT', items = recs.flatMap((r) => counting(r)), flags = [];
    const err = !recs.length ? 'No element recorded yet' : !items.length ? 'No deficiency (N, D or MD) recorded' : '';
    if (stage === 'PAT') { const n = items.filter((d) => !d.pid).length; if (n) flags.push(`${n} deficienc${n === 1 ? 'y' : 'ies'} without an as-found photo`); }
    else {
      const fixed = items.filter((d) => defStatusOf(d) !== 'Open'), n = fixed.filter((d) => !d.afterPid).length, open = items.length - fixed.length;
      if (n) flags.push(`${n} fix${n === 1 ? '' : 'es'} without a photo`);
      if (open) flags.push(`${open} item${open === 1 ? '' : 's'} still open`);
    }
    return { err, flags };
  }
  function renderShareWarn(id) {
    const c = shareCheck(), el = $(id);
    el.textContent = c.err ? `⚠ ${c.err}: nothing to share yet.` : c.flags.length ? `⚠ ${c.flags.join(' · ')}` : '';
    el.hidden = !el.textContent;
  }
  /** Stops the hand-over when there is nothing to hand over, and asks when photos are missing. */
  async function shareGate(what) {
    const c = shareCheck();
    if (c.err) { toast(`${c.err}: nothing to ${what} yet. Record the defects first.`, 5500); return false; }
    if (!c.flags.length) return true;
    return ask('Check before you continue', `${c.flags.join('\n')}\n\nContinue anyway?`, [{ label: 'Cancel', value: false }, { label: 'Continue', value: true, primary: true }]);
  }
  function openProjects() { renderProjects(); openSheet('projects'); cloudSync(false); if (tmHooks.openProjects) tmHooks.openProjects(); }
  $('projectBtn').addEventListener('click', openProjects);
  /* v2.21: many projects on one phone: a search (name, category, site, vendor, task ID, notes) */
  const projWords = (name) => { const m = pmeta(name); return [name, STAGE_LABEL[projKind(name)], PURPOSE_LABEL[m.purpose] || '', m.site, m.contractor, m.taskId, remarksOf(m), m.fromPat].filter(Boolean).join(' ').toLowerCase(); };
  const projMatch = (name, q) => { const w = projWords(name); return String(q || '').toLowerCase().split(/\s+/).filter(Boolean).every((t) => w.includes(t)); };
  $('projSearch').addEventListener('input', renderTaskList);

  /* v2.21: several projects in one file, for a colleague of the same company (safe keeping, a handover when someone leaves) */
  let bsSel = new Set(), bsKind = 'all';
  const projPhotos = (name) => new Set(points.filter((p) => p.project === name).flatMap(allPids)).size;
  function renderBulk() {
    const q = $('bsSearch').value.trim(), list = $('bsList'); list.innerHTML = '';
    const kinds = [['all', 'All'], ['survey', 'Survey'], ['PAT', 'PAT'], ['Cleanup', 'Defect Cleanup'], ['FAT', 'FAT']].filter(([k]) => k === 'all' || allProjects().some((n) => projKind(n) === k));
    const kb = $('bsKinds'); kb.innerHTML = '';
    kinds.forEach(([k, lbl]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.textContent = lbl; b.setAttribute('aria-pressed', String(bsKind === k)); b.addEventListener('click', () => { bsKind = k; renderBulk(); }); kb.appendChild(b); });
    const shown = allProjects().filter((n) => (bsKind === 'all' || projKind(n) === bsKind) && (!q || projMatch(n, q)));
    shown.forEach((name) => {
      const l = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = bsSel.has(name);
      cb.addEventListener('change', () => { if (cb.checked) bsSel.add(name); else bsSel.delete(name); bulkCount(); });
      const d = document.createElement('div'), t = document.createElement('b'); t.textContent = name;
      const sub = document.createElement('span'); sub.className = 's'; const m = pmeta(name); sub.textContent = [projSummary(name), `${projPhotos(name)} photo${projPhotos(name) === 1 ? '' : 's'}`, m.site && m.site !== name ? m.site : ''].filter(Boolean).join(' · ');
      d.append(t, sub); l.append(cb, d); list.appendChild(l);
    });
    if (!shown.length) { const p0 = document.createElement('p'); p0.className = 'hint'; p0.textContent = 'No project matches.'; list.appendChild(p0); }
    $('bsAll').onclick = () => { shown.forEach((n) => bsSel.add(n)); renderBulk(); };
    bulkCount();
  }
  function bulkCount() {
    const names = [...bsSel].filter((n) => allProjects().includes(n)), recs = names.reduce((t, n) => t + points.filter((p) => p.project === n).length, 0), ph = names.reduce((t, n) => t + projPhotos(n), 0);
    $('bsCount').textContent = names.length ? `${names.length} project${names.length === 1 ? '' : 's'} · ${recs} records · ${ph} photos` : 'None chosen';
    $('bsGo').disabled = !names.length; $('bsGo').textContent = names.length ? `Share ${names.length} project${names.length === 1 ? '' : 's'}` : 'Share';
  }
  $('bulkShareBtn').addEventListener('click', () => { bsSel = new Set(S.project ? [S.project] : []); bsKind = 'all'; $('bsSearch').value = ''; openSheet('bulkShare'); renderBulk(); });
  $('bsSearch').addEventListener('input', renderBulk);
  $('bsNone').addEventListener('click', () => { bsSel.clear(); renderBulk(); });
  $('bsGo').addEventListener('click', () => guard(async () => {
    const names = [...bsSel].filter((n) => allProjects().includes(n)); if (!names.length) return;
    if (!profileOk()) { toast('Enter your details first (Settings → You)'); return; }
    const blob = await bundleZip(names); busy(false);
    const who = String((S.user && S.user.name) || 'G-eSAA').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'G-eSAA';
    LOG.info('bundle.share', { projects: names.length, mb: +(blob.size / 1048576).toFixed(1) });
    await shareFile(blob, `G-eSAA_${who}_${names.length}_projects_${todayIso()}.zip`, 'application/zip'); // v2.42.4: the phone's date
  }, 'Projects not shared'));
  /** The chosen projects as one ZIP: bundle.json (what is inside, who sent it), each project as a backup (p1/points.json…), the photos once. */
  async function bundleZip(names, opt) {
    const U = opt && opt.update ? { ...opt.update, full: true, since: '', pts: null } : null; // v2.42.18: one project with its update number ((beta 7.57, the Dec 14 scan, E21) always the whole project, with every photo its records, Drawing, CEF plans and splicing details use: no path (Share, the team mailbox, a hook) sends only what changed since a date)
    const say = (opt && opt.say) || busy; // v2.43 beta 2.1: the Send screen shows the packing itself
    const now = new Date().toISOString(), files = [], list = [], seen = new Set(), seenT = new Set(); let bytes = 0, k = 0;
    const allP = U && U.pts ? new Set(U.pts.flatMap(allPids)).size : names.reduce((t, n) => t + projPhotos(n), 0); let done = 0;
    for (const name of names) {
      k++;
      const pts = (U && U.pts ? U.pts.slice() : points.filter((p) => p.project === name)).sort((a, b) => (a.created < b.created ? -1 : 1));
      if (!isAcc(name)) projKey(name); // v2.42.6: the credits' project key travels with it
      const D = isAcc(name) ? null : await drwPack(name, U); // ((beta 7.24, Drawing edits shared) its Drawing's edits (the whole project: all; only the changes: those made since))
      const TP = isAcc(name) || (U && !U.full) ? { tpl: null, files: [] } : await tplOut(name, '', seenT); files.push(...TP.files); // ((beta 7.57, matching shares) the template its plans are made on and their logo, once per file)
      files.push({ name: `p${k}/points.json`, data: JSON.stringify({ app: 'PoleCam', version: 2, project: name, meta: shareMeta(name, U), exported: now, by: byLine(), exportedBy: fileBy(), points: pts, ...(U ? { update: { n: U.n, full: !!U.full, since: U.since || '', ...(U.fixAns && U.fixAns.length ? { fixAns: U.fixAns } : {}) } } : {}), ...(D ? { drawing: D } : {}), ...(TP.tpl ? { tpl: TP.tpl } : {}) }, null, 1) });
      for (const pid of new Set(pts.flatMap(allPids).concat(cefHooks.pids ? cefHooks.pids(name, U && !U.full ? U.since || '' : '') : [], drwPackPids(D), splHooks.pids && !isAcc(name) ? splHooks.pids(name, U && !U.full ? U.since || '' : '') : []))) { // ((stage 28) + its splicing's photos; with only the changes, when saved since) // (… and its Drawing's photos sent with them) // (v2.44: + the photos of its CEF plans; with only the changes, of the plans saved since)
        say(`Packing photos ${++done} / ${allP}`, done / Math.max(1, allP));
        if (seen.has(pid)) continue; seen.add(pid);
        const ph = await dbGet('photos', pid).catch(() => null);
        if (ph && ph.clean) { const d = new Uint8Array(await ph.clean.arrayBuffer()); bytes += d.length; files.push({ name: `photos/${pid}.jpg`, data: d }); }
        if (ph && ph.thumb) { const d = new Uint8Array(await ph.thumb.arrayBuffer()); bytes += d.length; files.push({ name: `thumbs/${pid}.jpg`, data: d }); }
        if (bytes > 1.5e9) throw new Error('more than 1.5 GB of photos: share fewer projects at a time');
      }
      list.push({ name, file: `p${k}/points.json`, kind: projKind(name), records: pts.length });
    }
    if (opt && opt.ref && names.length === 1 && refInfo(names[0])) { // v2.43 beta 2: a task through the team mailbox carries its KMZ reference
      const info = refInfo(names[0]), rec = await dbGet('packs', refKey(info.id)).catch(() => null);
      if (rec && rec.geo) files.push({ name: 'ref.json', data: JSON.stringify({ name: info.name, at: info.at, n: info.n, geo: rec.geo }) });
    }
    files.unshift({ name: 'bundle.json', data: JSON.stringify({ app: 'G-eSAA', kind: 'bundle', v: 1, exported: now, by: byLine(), exportedBy: fileBy(), team: S.team ? S.team.id : '', projects: list, ...(U ? { update: { n: U.n, full: !!U.full, sender: U.sender || '' } } : {}) }, null, 1) });
    files.push({ name: 'exported_by.txt', data: exporterText().replace(/^Project: .*$/m, `Projects: ${names.join(', ')}`) });
    say('Making the file…');
    return new Blob(C.makeZipParts(files), { type: 'application/zip' });
  }
  /* (beta 7.50, shares shown) A project file says which app made it (exportedBy.app 'G-eSAA 2.45.51'; from this one on its beta too). An app older than the file's
     reads only what it knows: what the newer one added (Drawing edits before beta 7.24, the splicing details' and CEF plan's parts…) is left out without a
     word, and looks lost on that phone. A file from a newer app is now said before it is opened, with what to do (update the app first). */
  /** Who made a file, as exporterInfo, with this app's beta number in G-eSAA Beta. */
  const fileBy = () => ({ ...exporterInfo(), ...(BETA ? { beta: APP_BETA } : {}) });
  const verNums = (s) => { const m = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(s == null ? '' : s)); return m ? [+m[1], +m[2], +(m[3] || 0)] : null; };
  /** Whether a file's app (by: its exportedBy) is newer than this one (its version; the same version: its beta in G-eSAA Beta). */
  function fileNewer(by, me0) {
    const me = me0 || { app: APP_VER, beta: BETA ? APP_BETA : '' }, a = verNums(by && by.app), b = verNums(me.app); if (!a || !b) return false;
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
    const fb = verNums(by.beta), mb = verNums(me.beta); if (!fb || !mb) return false; // (the same version: a later beta of it, between two G-eSAA Betas)
    for (let i = 0; i < 3; i++) if (fb[i] !== mb[i]) return fb[i] > mb[i]; return false;
  }
  /** The line said for a file from a newer app ('' when it is not). */
  const fileNewerSay = (by) => (fileNewer(by) ? `This file was made with a newer G-eSAA (${String(by.app).replace(/^G-eSAA\s*/, '')}${by.beta ? ` · Beta ${by.beta}` : ''}) than this ${DEV}’s (${APP_VER}${BETA ? ` · Beta ${APP_BETA}` : ''}). Update G-eSAA on this ${DEV} first: an older app leaves out what the newer one added (Drawing edits, the CEF plan, the splicing details).` : '');
  /* ================= (beta 7.57, no merge) A project that comes in a file is never put together with the one on this phone =================
     The owner: "two users' edits are never merged." A project in a file (Share, a backup) under a name this phone already has is asked about, with what
     the file holds (fileHolds): Replace (this phone's copy goes, deleteProjectNow, and the file's opens exactly as sent), Keep both (the file's opens as
     its own project, "<name> (from <sender>)", with its own copy of everything) or Cancel (nothing changes). A file made with a newer G-eSAA is not
     opened (fileLocked: update first), and a file with only the changes (an app before this one) is not applied. The team mailbox asks the same
     (mbxOpenItem: openAsk, then restoreMeta with its mode): nothing is put together there either. */
  /* (beta 7.57, no merge) the pure part (tests/regression/share-replace-keepboth.test.cjs runs it on its own) */
  /** "2.45.58 · Beta 7.57": the app that made a file. */
  const fileApp = (by) => (by && by.app ? `${String(by.app).replace(/^G-eSAA\s*/, '')}${by.beta ? ` · Beta ${by.beta}` : ''}` : '');
  /** The name a project from a file opens under beside the one already here: "<name> (from <who>)", then "(from <who> 2)"… (taken: whether a name is in use). */
  const bothNameOf = (name, who, taken) => { const w = String(who || '').trim() || 'a colleague'; let nm = `${name} (from ${w})`, k = 2; while (taken(nm)) nm = `${name} (from ${w} ${k++})`; return nm; };
  const ID_LONG = /[A-Za-z0-9]{8,}/g;
  /** A file's points.json with its ids swapped (map: old → new) wherever a text or a key names them: as a whole text, or as a whole run of 8 or more letters
      and digits inside one ("a|b", "id_o"); a shorter id only as a whole text; numbers never. Its roads, KMZ reference and template name no id: as they are. */
  function idsSwap(meta, map) {
    const swap = (s) => (map.has(s) ? map.get(s) : s.length < 8 ? s : s.replace(ID_LONG, (t) => map.get(t) || t));
    const walk = (v) => (typeof v === 'string' ? swap(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([key, x]) => [swap(key), walk(x)])) : v);
    const D0 = meta.drawing, out = walk({ ...meta, drawing: null, tpl: null });
    if (D0 && typeof D0 === 'object') out.drawing = { ...walk({ ...D0, roads: null, ref: null }), ...(D0.roads ? { roads: D0.roads } : {}), ...(D0.ref ? { ref: D0.ref } : {}) }; else delete out.drawing;
    if (D0 && typeof D0 === 'object') { if (!D0.roads) delete out.drawing.roads; if (!D0.ref) delete out.drawing.ref; }
    if (meta.tpl) out.tpl = meta.tpl; else delete out.tpl;
    out.points = out.points.map((p) => (map.has(String(p.id)) ? { ...p, id: map.get(String(p.id)) } : p)); // (an id kept as a number)
    return out;
  }
  /** A photo's name in the file as it was before its id was swapped (back: new → old). */
  const idsOldName = (nm, back) => { const i = nm.lastIndexOf('/'), jpg = /\.jpg$/i.test(nm), base = jpg ? nm.slice(i + 1, -4) : nm.slice(i + 1); return `${nm.slice(0, i + 1)}${back.has(base) ? back.get(base) : base.replace(ID_LONG, (t) => back.get(t) || t)}${jpg ? '.jpg' : ''}`; };
  /* (beta 7.57, no merge) the end of the pure part */
  /** A file made with a newer G-eSAA than this phone's: said, and not opened (true). Update: the website's newest version, or the page of the new APK. */
  async function fileLocked(by) {
    if (!fileNewer(by)) return false;
    const x = fileApp(by), can = navigator.onLine !== false; // (no internet: nothing to update from)
    LOG.info('share.locked', { file: x, app: APP_VER, ...(BETA ? { beta: APP_BETA } : {}) });
    const up = await ask('Update G-eSAA first', `This file was made with G-eSAA ${x}. Update G-eSAA on this ${DEV} to ${x} or newer to open it.${can ? '' : '\n\nNo internet now: update when you have a signal.'}`,
      [{ label: 'Close', value: false }, ...(can ? [{ label: 'Update', value: true, primary: true }] : [])]);
    if (up) await appUpdate();
    return true;
  }
  /** The Drawing edits a pack carries (its Plan style and the project's own details apart). */
  const drwEdits = (D) => (D && D.kind === 'drawing' ? drwEditsIn(D.stores || {}) : 0);
  /** What a project in a file holds (meta: its points.json; W: who sent it and when): said before it is opened. */
  function fileHolds(meta, W) {
    const fm = meta.meta || {}, acc = fm.mode === 'acceptance', pts = meta.points || [];
    const D = meta.drawing && meta.drawing.kind === 'drawing' ? meta.drawing : { kind: 'drawing', stores: Object.fromEntries(DRW_SH.filter((k) => fm[k] != null).map((k) => [k, fm[k]])) }; // (a backup of an app before beta 7.24: in its details)
    return { ...W, kind: acc ? fm.stage || 'PAT' : 'survey', acc, records: pts.length, photos: [...new Set(pts.flatMap(allPids))].filter((pid) => !W.has || W.has(pid)).length, drw: acc ? 0 : drwEdits(D), look: !acc && !!((D.stores && D.stores.look) || fm.look),
      tpl: !acc && meta.tpl && meta.tpl.name ? { name: String(meta.tpl.name), same: !!(meta.tpl.hash && W.tplHere === meta.tpl.hash) } : null,
      cefTpl: meta.tpl && meta.tpl.cef && meta.tpl.cef.name ? { name: String(meta.tpl.cef.name), same: !!(meta.tpl.cef.hash && W.cefHere === meta.tpl.cef.hash) } : null, // ((beta 7.57, E17))
      spl: !acc && splHooks.inFile ? splHooks.inFile(fm) : 0, cef: cefHooks.inFile ? cefHooks.inFile(fm) : 0, app: fileApp(meta.exportedBy || W.by) };
  }
  /** The lines of it: who sent it, when, the app that made it, then each thing it holds. */
  const holdsText = (H) => [
    H.backup ? 'From your backup' : `From ${H.who}${H.company ? ` · ${H.company}` : ''}`,
    `${H.backup ? 'Made' : H.who === 'Recently deleted' ? 'Deleted' : 'Shared'} ${fmtTime(H.at) || 'at an unknown time'}${H.n ? ` · update ${H.n}` : ''}`, // ((beta 7.59) who 'Recently deleted': a project restored from Recently deleted)
    H.app ? `Made with G-eSAA ${H.app}` : 'Made with an older G-eSAA',
    '',
    `${STAGE_LABEL[H.kind] || H.kind} · ${pl1(H.records, H.acc ? 'element' : 'record')} · ${pl1(H.photos, 'photo')}`,
    ...(H.acc ? [] : [`Drawing edits: ${H.drw || 'none'}`, `Plan style: ${H.look ? 'comes with it' : `none in the file (this ${DEV}’s is used)`}`,
      `Plan template: ${H.tpl ? `${H.tpl.name}${H.tpl.same ? ` (the same as this ${DEV}’s)` : ' (comes with it)'}` : H.tplHere ? `none in the file (this ${DEV}’s is used)` : `none in the file, and this ${DEV} has no plan template yet. The Drawing’s edits are kept, and show on the plan once it has one`}`, `Splicing details: ${H.spl ? 'yes' : 'none'}`]),
    `CEF plans: ${H.cef || 'none'}${H.cefTpl ? ` · CEF template: ${H.cefTpl.name}${H.cefTpl.same ? ` (the same as this ${DEV}’s)` : ' (comes with it)'}` : ''}`,
  ].join('\n');
  /** One line of it (a file of several projects). */
  const holdsLine = (H) => [STAGE_LABEL[H.kind] || H.kind, pl1(H.records, H.acc ? 'element' : 'record'), pl1(H.photos, 'photo'), H.drw && pl1(H.drw, 'Drawing edit'), H.look && 'Plan style', H.tpl && 'plan template', H.spl && 'splicing details', H.cef && pl1(H.cef, 'CEF plan'), H.cefTpl && 'CEF template'].filter(Boolean).join(' · ');
  /** This phone's copy of a project, in one line. */
  const hereLine = (name) => { const pts = points.filter((p) => p.project === name), last = pts.reduce((t, p) => (String(p.updated || p.created || '') > t ? String(p.updated || p.created || '') : t), '');
    return `On this ${DEV}: ${pl1(pts.length, isAcc(name) ? 'element' : 'record')} · ${pl1(projPhotos(name), 'photo')}${last ? `, last changed ${fmtTime(last)}` : ''}.`; };
  /** The name a project from a file opens under beside the one already here: "<name> (from <who>)", then "(from <who> 2)"… */
  const bothName = (name, who) => bothNameOf(name, who, (nm) => allProjects().includes(nm) || !!(S.meta && S.meta[nm]));
  /** Asked before a project from a file is opened (H: fileHolds'): '' (Cancel: nothing changes), 'new' (not on this phone: Open), 'replace' or 'both'. */
  async function openAsk(name, H, extra, can) {
    if (!allProjects().includes(name)) return (await ask(H.backup ? 'Project from your backup' : `Project from ${H.who}`, `${name}\n${holdsText(H)}${extra || ''}`, [{ label: 'Cancel', value: '' }, { label: 'Open', value: 'new', primary: true }])) || '';
    const r = H.n && H.sender ? (pmeta(name).recv || {})[H.sender] : null, older = r && +r.n > +H.n ? `\n\n⚠ This is update ${H.n}, older than update ${r.n} from ${H.first || H.who}, opened on this ${DEV}${r.at ? ` (shared ${fmtTime(r.at) || dateOnly(r.at)})` : ''}. Replace would bring back the older copy.` : ''; // ((beta 7.57, no merge) an older update opened after a newer one: said before Replace)
    const cefOnlyOk = !!(can && can.cef) && H.cef > 0 && !H.acc && !H.backup && !isAcc(name); // ((beta 7.61, G) a shared file (not your own backup) with CEF plans, the project here: its CEF plans alone can be taken
    const text = `${holdsText(H)}${older}\n\n${hereLine(name)}\n\nReplace: this ${DEV}’s copy is overwritten by the one in the file. Changes made on this ${DEV} that were never shared are lost.\n\nKeep both: the one in the file opens as “${bothName(name, H.first)}”, with its own copy of everything. This ${DEV}’s copy is not touched.${cefOnlyOk ? `\n\nTake its CEF plans only: this ${DEV}’s CEF plans are replaced by the file’s ${pl1(H.cef, 'CEF plan')}, whole (none of this ${DEV}’s is kept beside them). The survey, the route, the photos, the Drawing and the splicing details on this ${DEV} stay as they are.` : ''}\n\nCancel: nothing changes.${extra || ''}`;
    const B = [{ label: 'Cancel', value: '', row: true }, { label: 'Keep both', value: 'both', primary: true }, { label: 'Replace', value: 'replace' }]; if (cefOnlyOk) B.push({ label: 'Take its CEF plans only', value: 'cef', full: true }); // ((beta 7.61, G) after Replace
    return (await ask(`${name} is already on this ${DEV}`, text, B)) || '';
  }
  /** What was opened, said after (mode: how; name: as it is called now). */
  const openedSay = (mode, name, H) => (mode === 'cef' ? cefOnlySay(H) : `${mode === 'replace' ? `“${name}” replaced with the one ${H.backup ? 'from your backup' : `from ${H.first}`}` : `“${name}” opened`}${H.n ? ` (update ${H.n})` : ''}: ${holdsLine(H)}`);
  /** (beta 7.61, G) Said after "Take its CEF plans only". */
  const cefOnlySay = (H) => `Took ${pl1(H.cef, 'CEF plan')} from ${H.backup ? 'your backup' : `${H.first}'s file`}. Survey and splicing kept.`;
  const openedLog = (mode) => (mode === 'replace' ? 'replaced' : mode === 'both' ? 'kept beside' : mode === 'cef' ? 'CEF plans taken' : 'opened');
  /** Opens a file of projects (from bundleZip: Share, Share several projects): what each holds first, then Open, or Replace / Keep both / Cancel. */
  async function openBundle(z, f) {
    const b = JSON.parse(new TextDecoder().decode(await z.get('bundle.json')));
    if (!b || b.kind !== 'bundle' || !Array.isArray(b.projects) || !b.projects.length) throw new Error('This is not a G-eSAA projects file');
    const from = b.exportedBy || {}, mine = (S.user && S.user.company) || '';
    if (await fileLocked(from)) return; // (a newer app's file: update first)
    const other = !!(from.company && mine && normCo(from.company) !== normCo(mine)); // “ABC Builders Inc.” = “ABC Builders, Inc”
    const who = from.name || 'a colleague', first = from.name ? String(from.name).trim().split(/\s+/)[0].slice(0, 30) : 'a colleague', U = b.update && b.projects.length === 1 ? b.update : null; // v2.42.18: a project shared with its update number
    const L = [], tplHere = await tplHashHere(), cefHere = await cefHashHere();
    busy('Reading file…');
    try {
      for (const p of b.projects) {
        const raw = await z.get(p.file); if (!raw) continue;
        const meta = fileIn(JSON.parse(new TextDecoder().decode(raw))); if (!meta || !Array.isArray(meta.points)) continue;
        const name = meta.project || p.name || (meta.points[0] && meta.points[0].project); if (!name) continue;
        L.push({ name, meta, H: fileHolds(meta, { who, first, company: from.company || '', at: b.exported || meta.exported || '', by: from, n: U ? U.n : 0, sender: U ? String(U.sender || '') : '', tplHere, cefHere, has: (pid) => z.has(`photos/${pid}.jpg`) || z.has(`thumbs/${pid}.jpg`) }) });
      }
    } finally { busy(false); }
    if (!L.length) throw new Error('This file has no project in it');
    if ((U && !U.full) || L.some((x) => x.meta.update && x.meta.update.full === false)) { // (a file of an app before this one, or of the team mailbox, with only the changes: not applied)
      LOG.info('share.changes.refused', { n: U ? U.n : 0 });
      await ask('Only the changes', `This file holds only the changes of “${L[0].name}”${U ? ` (update ${U.n} from ${who})` : ''}, not the project. Changes are no longer added to a project on this ${DEV}. Ask ${first} to share the whole project (Projects → Share), then open that file.`, [{ label: 'Close', value: false, primary: true }]);
      return;
    }
    const warn = other ? `\n\n⚠ This file is from ${from.company}, not from your company (${mine}).` : '', picks = new Map();
    if (L.length === 1) { const pick = await openAsk(L[0].name, L[0].H, warn, { cef: true }); if (!pick) return; picks.set(L[0], pick); }
    else {
      const clash = L.filter((x) => allProjects().includes(x.name));
      const lines = L.slice(0, 8).map((x) => `• ${x.name} · ${holdsLine(x.H)}`).join('\n') + (L.length > 8 ? `\n• and ${L.length - 8} more` : '');
      const text = `${L.length} projects from ${who}${from.company ? ` · ${from.company}` : ''}, shared ${fmtTime(b.exported) || dateOnly(b.exported)}${fileApp(from) ? ` · made with G-eSAA ${fileApp(from)}` : ''}:\n${lines}`
        + (clash.length ? `\n\n${clash.length} of them ${clash.length === 1 ? 'is' : 'are'} already on this ${DEV}: you are asked about ${clash.length === 1 ? 'it' : 'each'} next (Replace, Keep both or Cancel). Nothing changes before you have answered.` : '') + warn;
      if (!(await ask(`Projects from ${who}`, text, [{ label: 'Cancel', value: false }, { label: `Open the ${L.length} projects`, value: true, primary: true }]))) return;
      for (const x of L) { const pick = clash.includes(x) ? await openAsk(x.name, x.H, '', { cef: true }) : 'new'; if (!pick) return; picks.set(x, pick); }
    }
    if (other && !(await ask('Another company’s projects', `Open projects of ${from.company} on your ${DEV}? Only do this if you are allowed to keep them.`, [{ label: 'Cancel', value: false }, { label: 'Open anyway', value: true, primary: true }]))) return;
    if (f && sharedDefer(f)) return;
    await closeAll(); // (no screen of a project that is about to be replaced stays open)
    let n = 0, recs = 0, last = ''; const cnt = { replace: 0, both: 0, new: 0, cef: 0 };
    try {
      for (const x of L) {
        busy(`Opening ${x.name}…`, n / L.length);
        const mode = picks.get(x), o = { quiet: true, mode, who: first, shared: true, said: x.H, ...(U ? { update: { n: U.n, full: true, sender: String(U.sender || ''), from: who, at: b.exported || '' } } : {}) };
        last = (await restoreMeta(z, x.meta, '', o)) || x.name; n++; recs += x.meta.points.length; cnt[mode]++;
      }
    } finally { busy(false); }
    LOG.info('bundle.open', { projects: n, records: recs, other, replaced: cnt.replace, both: cnt.both, ...(cnt.cef ? { cefOnly: cnt.cef } : {}), ...(U ? { update: U.n } : {}) });
    renderPoles(); fitProject();
    if (L.length === 1) { const mode = picks.get(L[0]); toast(openedSay(mode, last, L[0].H), 6500, `Project ${openedLog(mode)}: ${holdsLine(L[0].H)}`); }
    else toast(`${n} projects opened · ${recs} records${cnt.replace ? ` · ${cnt.replace} replaced` : ''}${cnt.both ? ` · ${cnt.both} kept beside the ones here` : ''}${cnt.cef ? ` · CEF plans only taken for ${cnt.cef}` : ''}`, 6000);
  }
  [['mSite', 'site'], ['mContractor', 'contractor'], ['mGlobe', 'globeRep'], ['mDate', 'date'], ['curNotes', 'notes']].forEach(([id, key]) => {
    $(id).addEventListener('change', () => { if (key === 'notes') notesMove(S.project, true); const m = { ...pmeta() }; m[key] = $(id).value.trim(); if (key === 'site') m.siteAuto = ''; S.meta = S.meta || {}; S.meta[S.project] = m; persist(); }); // ((beta 7.16, Fixes) the remarks: the Drawing's notes (drwNotes) as they are)
  });
  $('startFat').addEventListener('click', () => guard(async () => {
    const f = fatOf(S.project); if (f) { openTask(f); return; }
    // v2.22: after a defect cleanup, the FAT starts from the cleanup, which carries the fixes and their photos
    const cl = taskCat() === 'PAT' ? childOf(S.project, 'Cleanup') : null;
    // v2.23: only from a completed cleanup
    if (taskCat() === 'PAT') { if (cl && pmeta(cl).completedAt) await startFatFrom(cl); else toast('The FAT starts from the completed defect cleanup: start the cleanup and complete it first.', 5500); return; }
    if (!pmeta().completedAt) { toast('Mark the defect cleanup complete first: the FAT starts from a completed cleanup.', 5500); return; }
    if (await shareGate('verify')) await startFatFrom(S.project);
  }, 'FAT not started'));
  $('curFolder').addEventListener('click', () => { const l = C.driveLink(pmeta().siteLink); if (l) openExternal(l); });
  $('curRegion').addEventListener('change', () => { S.meta = S.meta || {}; const m = { ...pmeta() }; if ($('curRegion').value) m.region = $('curRegion').value; else delete m.region; S.meta[S.project] = m; persist(); renderProjects(); }); // v2.29
  $('curStart').addEventListener('change', () => { S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), startDate: $('curStart').value }; persist(); queueProgress(S.project, ['surveyStart']); renderProjects(); });
  $('doneBtn').addEventListener('click', async () => {
    const m = pmeta(), col = progressFields(S.project).filter(([f]) => f !== 'surveyStart').map(([f]) => PROGRESS_COL[f])[0];
    if (!m.completedAt && taskCat() === 'PAT' && patNoDefects()) { await completeNoDefects(); return; } // v2.23
    if (!m.completedAt) { const gaps = await completeGaps(); if (gaps.length) { await notReady(gaps); return; } }
    if (!m.completedAt && taskCat() === 'FAT') { try { await completeFat('approved'); } catch (e) { toast(e.message || String(e), 7000); } return; } // v2.42.5: with the inspector's approval QR
    const pat = taskCat() === 'PAT';
    if (m.completedAt && pat && !canReopenPat()) { toast('A completed PAT is locked. Only the admin of the company list can reopen it.', 5000); return; }
    // v2.22: reopening a completed project on a user's phone needs an admin's approval (then so that it did not get round the delete approval;
    // (stage 11, small) the delete no longer asks for one, the reopen still does: the owner asked only about the delete)
    if (m.completedAt && S.team && !isAdmin() && !(await adminApproves(`Reopening the completed project “${S.project}”`))) return;
    const ok = m.completedAt
      ? await ask('Undo complete?', `The task is no longer marked complete${col ? `, and the ${col} is cleared in the online sheet` : ''}.${pat ? ' The PAT is unlocked: its elements and items can be changed and removed again.' : ''}`, [{ label: 'Cancel', value: false }, { label: 'Undo', value: true, primary: true }])
      : await ask(pat ? 'Complete and lock the PAT?' : 'Mark the task complete?', `Today is recorded as the completion date${col ? ` (${col} in the online sheet)` : ''}. The Completion report does this too (Export › Completion report).${pat ? `\n\nThe PAT is then locked: no element or item can be added, changed or removed, by anyone on this ${DEV}. Items are tagged as fixed in the defect cleanup and the FAT.${S.team ? ' Only the admin of the company list can reopen it.' : ''}` : ''}`, [{ label: 'Cancel', value: false }, { label: pat ? 'Complete and lock' : 'Mark complete', value: true, primary: true }]);
    if (!ok) return;
    if (pat) LOG.info('pat.lock', { on: !m.completedAt, admin: isAdmin() });
    markComplete(!m.completedAt, 'tagged'); renderProjects(); renderPoles();
    toast(m.completedAt ? 'No longer marked complete' : 'Task marked complete', 3000);
  });
  /* ---- task completion and progress in the online sheet (v2.11) ---- */
  const PROGRESS_COL = { surveyStart: 'Survey Start Date', surveyDone: 'Survey Completion Date', pat: 'PAT Date', fat: 'FAT Date' };
  /** The dates the online sheet keeps for the site of a project: the As-Plan survey's start and completion, the PAT and the FAT. */
  function progressFields(name) {
    const m = pmeta(name); if (!m.taskId) return [];
    if (m.mode !== 'acceptance') return (m.purpose || 'As-plan') === 'As-plan' ? [['surveyStart', m.startDate || ''], ['surveyDone', m.completedAt || '']] : [];
    const st = m.stage || 'PAT';
    // v2.23: a PAT with no defects is also the FAT: both dates go to the online sheet
    return st === 'PAT' ? [['pat', m.completedAt || ''], ...(m.noDefects ? [['fat', m.completedAt || '']] : [])] : st === 'FAT' ? [['fat', m.completedAt || '']] : [];
  }
  const pendingFor = (name) => (S.syncQ || []).some((q) => q.project === name);
  function markComplete(on, how) {
    const m = { ...pmeta() };
    if (on) {
      if (m.completedAt) return; m.completedAt = todayIso(); m.completedHow = how;
      if (taskCat() === 'PAT' && patNoDefects()) m.noDefects = { at: new Date().toISOString(), by: byLine() }; // v2.23: the FAT is done too
    } else { delete m.completedAt; delete m.completedHow; delete m.approval; } // v2.28: reopened: the on-site approval no longer stands
    S.meta[S.project] = m; persist(); LOG.info('task.complete', { on, how, cat: taskCat(), noDefects: !!m.noDefects }); queueProgress(S.project, ['surveyDone', 'pat', 'fat']);
    if (!on && m.noDefects) { delete m.noDefects; S.meta[S.project] = m; persist(); } // reopened: its FAT date was cleared above, with the PAT date
  }
  /** v2.23: a PAT where no defect was found: something recorded (the site photo), no deficiency (N, D or MD) in it. */
  const patNoDefects = (name) => { const pts = points.filter((p) => p.project === (name || S.project)); return pts.length > 0 && !pts.some((r) => counting(r).length); };
  /** Completes a PAT where no defect was found: the PAT is locked and the FAT is recorded as done on the same date. */
  async function completeNoDefects() {
    if (taskCat() !== 'PAT' || pmeta().completedAt) return;
    if (!canRecord()) { toast('Only the admin company records the PAT on this company list.', 5000); return; }
    if (!patNoDefects()) { toast('Deficiencies are recorded in this PAT: complete it with Mark task complete.', 5000); return; }
    const gaps = await completeGaps(); if (gaps.length) { await notReady(gaps); return; }
    const col = progressFields(S.project).length || pmeta().taskId;
    const ok = await ask('Complete the PAT — no defects found?', `Today is recorded as the PAT date and as the FAT date${col ? ' (both in the online sheet)' : ''}: with no deficiency there is nothing to rectify, so no defect cleanup and no FAT are needed.\n\nThe PAT is locked. The Deficiency List, the completion report and the KMZ say “No deficiencies found”.${S.team ? ' Only the admin of the company list can reopen it.' : ''}`,
      [{ label: 'Cancel', value: false }, { label: 'Complete — no defects', value: true, primary: true }]);
    if (!ok) return;
    LOG.info('pat.nodefects', { records: projPoints().length });
    markComplete(true, 'nodefects'); renderProjects(); renderPoles();
    toast('PAT completed: no defects found · FAT recorded as done', 4500);
  }
  $('noDefBtn').addEventListener('click', () => guard(async () => {
    if (taskCat() !== 'PAT' || pmeta().completedAt) return;
    if (!canRecord()) { toast('Only the admin company records the PAT on this company list.', 5000); return; }
    if (projPoints().some((r) => counting(r).length)) { toast('Deficiencies are recorded in this PAT: complete it with Mark task complete.', 5000); return; }
    const gaps = await completeGaps(); if (gaps.length) { await notReady(gaps); return; }
    if (patNoDefects()) { await completeNoDefects(); return; } // a site photo is already there
    const go = await ask('No defects found', 'You confirm that the inspection found no deficiency at this site.\n\nTake one photo of the site: it is kept with its GPS position, time and your name as the evidence of the inspection. After Save, the PAT is completed and locked, and the FAT is recorded as done on the same date.',
      [{ label: 'Cancel', value: false }, { label: 'Take the site photo', value: true, primary: true }]);
    if (!go) return;
    await closeAll(); openCamera('nodef'); toast('Site photo: the inspected site or element, no defect', 3500);
  }, 'Not completed'));
  let flushing = null, syncErr = '';
  /** fields: only these (e.g. ['surveyStart'] when the start date is set), so another phone's dates are not cleared. */
  function queueProgress(name, fields) {
    const m = pmeta(name), list = progressFields(name).filter(([f]) => !fields || fields.includes(f)); if (!list.length) return;
    S.syncQ = (S.syncQ || []).filter((q) => !(q.id === m.taskId && list.some(([f]) => f === q.field)));
    list.forEach(([field, date]) => S.syncQ.push({ id: m.taskId, field, date, project: name }));
    persist(); renderSyncBtn(); flushProgress(false);
  }
  /** Sends the waiting dates: phones with a company key (their own sites) or the admin phone. Offline, they wait here. */
  function flushProgress(force) {
    if (!force && syncMode() !== 'change') return Promise.resolve(false); // hourly or manual: sent with the next sync
    if (flushing) return flushing;
    const q = (S.syncQ || []).slice(), src = S.team && S.team.src, admin = isAdmin() && admKeyed();
    if (!q.length || !src || !navigator.onLine) return Promise.resolve(false);
    if (!keyMode() && !admin) { syncErr = 'needs a company key to write to the sheet'; return Promise.resolve(false); }
    flushing = (async () => {
      try {
        const j = await cloudRequest({ url: src.url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'progress', updates: q.map(({ id, field, date }) => ({ id, field, date })), ...(keyMode() ? { ckey: S.companyKey } : {}), ...(admin ? admBody({}) : {}) }) });
        if (!j || !j.ok) throw new Error(j && (j.error === 'action' || j.error === 'key') ? 'the online sheet needs the v2.11 script' : (j && j.error) || 'no answer');
        const failed = (j.results || []).filter((r) => !r.ok);
        S.syncQ = (S.syncQ || []).filter((x) => !q.includes(x)); persist(); // answered: a refused row is logged, not sent again
        syncErr = failed.length ? `${failed.length} not written (${failed[0].error})` : '';
        LOG.info('progress.sent', { n: q.length, failed: failed.map((r) => `${r.field}:${r.error}`) });
        return true;
      } catch (e) { syncErr = e.message || String(e); LOG.warn('progress.fail', errInfo(e)); return false; }
      finally { flushing = null; renderSyncBtn(); if (!$('projects').hidden) renderProjects(); }
    })();
    return flushing;
  }
  function renderSyncBtn() {
    const n = (S.syncQ || []).length;
    $('syncBtn').hidden = !(S.team && S.team.src); $('syncDot').hidden = !n;
    const mb = !!(tmHooks.mbxOn && tmHooks.mbxOn()); // v2.43 beta 2.2: and the team mailbox
    $('syncBtn').setAttribute('aria-label', n ? `Sync: ${n} update${n === 1 ? '' : 's'} waiting${mb ? ', and check the team mailbox' : ''}` : `Sync with the online sheet${mb ? ' and check the team mailbox' : ''}`);
    $('syncBtn').title = $('syncBtn').getAttribute('aria-label');
  }
  $('syncBtn').addEventListener('click', async () => {
    const b = $('syncBtn'); if (b.classList.contains('spin')) return;
    b.classList.add('spin');
    try {
      const mbP = navigator.onLine !== false && tmHooks.syncMbx ? tmHooks.syncMbx() : Promise.resolve(null); // v2.43 beta 2.2: the team mailbox, at the same time
      const n = (S.syncQ || []).length, sent = n ? await flushProgress(true) : false, ok = await cloudSync(true), mb = await mbP.catch(() => null);
      if (!$('newProj').hidden) renderSites(); if (!$('projects').hidden) renderProjects();
      const mbSay = !mb ? '' : mb.ok ? ` · team mailbox: ${[mb.say, mb.n ? `${mb.n} waiting (Projects)` : mb.say ? '' : 'nothing waiting'].filter(Boolean).join(' · ')}` : ` · team mailbox not checked (${mb.why})`; // (beta 3.4: what Sync brought in and sent)
      toast(!navigator.onLine ? `No internet${n ? `: ${n} update${n === 1 ? '' : 's'} wait on this ${DEV}` : ''}`
        : ok ? `Synced with the online sheet${n ? ` · ${sent ? `${n} update${n === 1 ? '' : 's'} sent` : `updates not sent: ${syncErr}`}` : ''}${sent && syncErr ? ` (${syncErr})` : ''}${mbSay}`
          : `Not synced: ${cloudErr || syncErr || 'no answer'}${mbSay}`, mb && mb.say ? 8000 : 5000);
    } finally { b.classList.remove('spin'); renderSyncBtn(); }
  });
  /* ---- completion report (v2.11) ---- */
  /** Photo pages of the completion report. Survey (v2.12): every photo as a collage, the poles first, then the site, ODC, ODF,
      NAP, closures and handholes (v2.13), each captioned with its element and status. */
  async function polePhotos(pts) {
    const list = pts.flatMap((r) => phOf(r, 'compl').map((p) => ({ r, p }))), poles = [], other = []; // (beta 3.5: All / Main)
    let done = 0, missing = 0;
    for (const { r, p } of list) {
      busy(`Preparing photos ${++done} / ${list.length}…`, done / list.length);
      const jpeg = await pdfJpeg(p.pid, 640).catch(() => null);
      if (!jpeg) { missing++; continue; }
      const q = p.at ? p.q : r.q, el = elemOf(r);
      (el === 'Pole' ? poles : other).push({ jpeg, head: el === 'Pole' ? `${r.poleId || 'No ID'}${r.status === 'Proposed' || r.status === 'New' ? ` · ${svStatusLabel(r.status)}` : ''}${p.label && !['Overview', 'Photo'].includes(p.label) ? ` · ${p.label}` : ''}` : `${r.poleId || 'No ID'} · ${svDesc(r)}`,
        lines: [`${shortTime(p.at || r.takenAt || r.created)}${(p.pid === r.id ? r.boxes : (p.marks || []).length + (p.old || 0)) ? ' · red box' : ''}`], /* ((beta 7.16, Photo marks) each photo's own marks) */ warn: q && q.flags && q.flags.length ? `Camera warning when taken: ${q.flags.join(', ')}` : '' });
    }
    busy(false);
    const sections = [];
    if (poles.length) sections.push({ title: 'Poles', layout: 'collage', sub: 'One tile per photo, in capture order.', items: poles });
    if (other.length) sections.push({ title: 'Site, ODC, ODF, NAP, closures, handholes', layout: 'collage', sub: 'Each with its element and status (proposed, new or existing); red boxes mark the spot.', items: other });
    const parts = [poles.length && `${poles.length} pole photo${poles.length === 1 ? '' : 's'}`, other.length && `${other.length} other photo${other.length === 1 ? '' : 's'}`].filter(Boolean);
    return { sections, line: parts.length ? `${parts.join(' · ')} (from page 2)` : `No photos on this ${DEV}`, missing };
  }
  /** PAT, defect cleanup and FAT (v2.12.1): only the deficiency photos of each punchlist item — as found, rectified (or the
      rejected fix) and verified — with the item, element and time burned in, as in Annex A of the Deficiency List. */
  async function defectPhotos(M) {
    const items = [], n = { found: 0, fixed: 0, verified: 0, rejected: 0 }, none = [];
    for (let i = 0; i < M.items.length; i++) {
      busy(`Preparing photos · item ${i + 1} / ${M.items.length}…`, (i + 1) / M.items.length);
      const b = await evidenceBlock(M.items[i], 1200, 0.82);
      const photos = b.stages.concat(b.more || []).filter((st) => st.jpeg).map((st) => { // (beta 3.5: and the other photos of each stage)
        const k = /^AS FOUND/.test(st.label) ? 'found' : /REJECTED/.test(st.label) ? 'rejected' : /^RECTIFIED/.test(st.label) ? 'fixed' : 'verified'; if (!/PHOTO \d/.test(st.label)) n[k]++;
        const lines = st.lines || [];
        return { label: st.label, tone: st.tone, jpeg: st.jpeg, lines: lines.filter((l, j) => !(j && /^By /.test(l) && / by /.test(lines[0]))) };
      });
      const notes = b.stages.filter((st) => !st.jpeg && !st.pending).map((st) => `${st.label}: ${st.note}${st.lines && st.lines[0] ? ` — ${st.lines[0]}` : ''}`);
      if (!photos.length && b.code !== 'N') none.push(`#${b.no}`); // an observation (note) needs no photo
      items.push({ head: `#${b.no} · ${b.loc ? `${b.loc} · ` : ''}${b.text}`, right: `${b.code} · ${b.status}`, rightTone: b.statusTone, notes, photos });
    }
    busy(false);
    const parts = [[n.found, 'as found'], [n.fixed, 'rectified'], [n.rejected, `rejected fix${n.rejected === 1 ? '' : 'es'}`], [n.verified, 'verified']].filter(([c]) => c).map(([c, t]) => `${c} ${t}`);
    const noneTxt = none.length ? ` · no photo: item ${none.join(', ')}` : '';
    if (!parts.length) return { sections: [], line: (items.length ? `No deficiency photos on this ${DEV}` : 'No deficiencies recorded') + noneTxt, missing: 0 };
    return { sections: [{ title: 'Deficiencies', count: `${items.length} item${items.length === 1 ? '' : 's'}`, layout: 'chain', items,
      sub: 'Each punchlist item as found, rectified and verified (the photos taken so far), with the item, element and time burned into each photo.' }],
      line: `${parts.join(' · ')} (from page 2)${noneTxt}`, missing: 0 };
  }
  $('doCompletion').addEventListener('click', () => xguard(async () => {
    const pts = projPoints(), acc = isAcc();
    if (!pts.length && !pmeta().completedAt) { toast(`Nothing recorded yet: capture at least one ${acc ? 'element' : 'pole'} before the task can be completed.`, 5000); return; } // v2.22
    if (!pmeta().completedAt) {
      const gaps = await completeGaps(); if (gaps.length) { await notReady(gaps); return; }
      // v2.16: the report completes the task, and completing a PAT locks it: asked first
      if (taskCat() === 'PAT' && patNoDefects()) { await completeNoDefects(); if (!pmeta().completedAt) return; } // v2.23: no defects: PAT and FAT done
      else if (taskCat() === 'FAT') { if (!(await completeFat('report'))) return; } // v2.42.5: the FAT is completed with the inspector's approval QR
      else if (taskCat() !== 'PAT' && !(await ask('Finish the task?', `The completion report marks “${S.project}” complete${progressFields(S.project).some(([f]) => f === 'surveyDone') ? ' and sends today\u2019s date to the online sheet' : ''}. It can be undone in Projects (Undo complete).`, [{ label: 'Cancel', value: false }, { label: 'Finish and make the report', value: true, primary: true }]))) return; // beta 6.7 (UX step 3): asked first, as in a PAT
      else if (taskCat() === 'PAT' && !(await ask('Complete and lock the PAT?', `The completion report marks the PAT complete. It is then locked: no element or item can be added, changed or removed, by anyone on this ${DEV}. Items are tagged as fixed in the defect cleanup and the FAT.${S.team ? ' Only the admin of the company list can reopen it.' : ''}`, [{ label: 'Cancel', value: false }, { label: 'Complete and lock', value: true, primary: true }]))) return;
      markComplete(true, 'report');
    }
    if (taskCat() === 'FAT' && !pmeta().approval) { // v2.42.5: a FAT completed before (or its approval cancelled since): the report waits for the inspector's approval
      const r = await fatApproval(); if (!r) return;
      await recordApproval(r[0], r[1]);
    }
    const m = pmeta(), R = window.PoleReports, k = acc ? m.stage || 'PAT' : 'survey';
    const catLabel = STAGE_LABEL[k], purpose = PURPOSE_LABEL[acc ? k : m.purpose || 'As-plan'];
    let summary = [];
    if (!acc) { const Rt = routeModel(), len = Rt.spans.reduce((t, s) => t + s.len, 0); summary = [['Poles captured', pts.filter((p) => elemOf(p) === 'Pole').length], ['Other points', pts.filter((p) => elemOf(p) !== 'Pole').length], ['Spans linked', Rt.spans.length], ['Route length (m)', Math.round(len)], ['Long spans', Rt.long, Rt.long ? 'bad' : 'good']]; }
    else { const M = accModel(); summary = !M.counted.length && k === 'PAT' // v2.23: no defects found
      ? [['Elements', M.recs.length], ['Deficiencies', 0, 'good'], ['To rectify', 0, 'good'], ['FAT', 'Done', 'good']]
      : [['Elements', M.recs.length], ['Deficiencies', M.counted.length], ['Still open', M.open.length, M.open.length ? 'bad' : 'good'], ...(k === 'FAT' ? [['Fixed, not accepted yet', M.rectified, M.rectified ? 'bad' : 'good']] : []), [k === 'FAT' ? 'Verified' : 'Rectified', k === 'FAT' ? M.verified : M.rectified + M.verified, 'blue']]; } // v2.42.4: FAT: fixes not accepted (showed Still open 0)
    const ex = m.exports || {}, made = Object.entries(ex).filter(([kk]) => kk !== 'completion').map(([kk, at]) => `${kk.toUpperCase()} ${shortTime(at)}`).join(' · ');
    const info = [['Project', S.project], ['Task category', catLabel], ['Location / site', m.site || ''], ['Purpose', purpose], ['Vendor (contractor)', m.contractor || (S.user && S.user.company) || ''], ['Site ID (online sheet)', m.taskId || '—'],
      [acc ? 'Inspection date' : 'Started', longDate(acc ? m.date : m.startDate) || '—'], ['Completed', longDate(m.completedAt)]];
    const ph = $('complPhotos').checked && pts.length ? await (acc ? defectPhotos(accModel()) : polePhotos(pts)) : null;
    const photoLine = ph ? ph.line + (ph.missing ? ` · ${ph.missing} record photo${ph.missing === 1 ? '' : 's'} missing on this ${DEV}` : '') : pts.length ? 'Not included' : '—';
    const npl = pts.filter((p) => elemOf(p) === 'Pole').length;
    if (!acc && boqOn()) await splBoqLoad(S.project); // (stage 26: the splicing group)
    const boqT = !acc && boqOn() && pts.length ? boqTable(pts, await boqPlan()) : null; // v2.26.1: the BOQ of the As-Plan / As-Built, on its own page
    const photoAt = (t) => (boqT ? t.replace('(from page 2)', '(after the BOQ / BOM page)') : t);
    const details = [['Records', acc ? `${pts.length} element${pts.length === 1 ? '' : 's'}` : `${npl} pole${npl === 1 ? '' : 's'}${pts.length > npl ? ` · ${svCountText(pts)}` : ''}`], ['Recorded by', peopleText() || byLine()],
      ['Photos', photoAt(photoLine)], ['Exports made', made || '—'], ['Reference KMZ', (refInfo() && refInfo().name) || '—'],
      ...(boqT ? [['BOQ / BOM', `${boqT.rows.length ? `${boqT.rows.length} line${boqT.rows.length === 1 ? '' : 's'}${boqT.compare ? ', planned against built' : ''}` : 'no size recorded yet'} \u2014 see the BOQ / BOM page`]] : []), ...(m.fromPat ? [['From', `${m.fromStage || 'PAT'} “${m.fromPat}”`]] : []), ...(siteFieldsOf().length ? [['Site details', siteFieldsOf().filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ') || '—']] : []), ['Remarks / notes', m.notes || '—']]; // v2.41: the site's details
    const same = purpose === catLabel; // PAT, FAT: the purpose is the category
    const ap = m.approval || null; // v2.28: the on-site approval (signed QR code)
    const pdf = R.completionPdf({ title: 'TASK COMPLETION REPORT', stageLong: same ? catLabel : `${catLabel} · ${purpose}`, statement: `${catLabel}${same ? '' : ` (${purpose})`} of ${m.site || S.project} completed on ${longDate(m.completedAt)}.${m.noDefects ? ' No deficiencies were found: the FAT is recorded as done on the same date.' : ''}`,
      info, summary, details, signers: [{ role: 'Prepared by (contractor representative)', name: m.vendorRep || (S.user && S.user.name) || '' }, { role: 'Accepted by (Globe representative)', name: (ap && ap.n) || m.globeRep || '', ...(ap ? { note: `Approved on site (signed QR) ${fmtTime(ap.at)}` } : {}) }],
      approval: ap ? { title: `APPROVED ON SITE BY ${ap.n.toUpperCase()}`, lines: apprLines(ap) } : null, // v2.28
      footer: `${S.project} · completion report`, footer2: exporterLine(), photos: ph ? ph.sections : [],
      tables: boqT ? [{ title: boqT.title, sub: `${S.project}${m.site ? ` \u00b7 ${m.site}` : ''}`, head: boqT.head, widths: boqT.compare ? [17, 14, 15, 9, 8, 11, 26] : [18, 15, 18, 10, 39],
        rows: boqT.rows.map((r) => ({ cells: r.cells, tones: boqT.compare ? r.cells.map((v, i) => (i === 5 && r.diff != null ? (r.diff ? 'bad' : 'good') : null)) : null })), notes: boqT.notes.filter((n) => n.pdf !== false).map((n) => ({ t: n.pdf || n.t, tone: n.tone })) }] : [], attach: await reportKmz(), logos: await formLogos() }); // v2.41: short notes only
    LOG.info('completion.pdf', { pages: pdf.pages.length, photos: ph ? ph.line : 'off', missing: ph ? ph.missing : 0 });
    offerResult(new Blob(pdf.output({ title: `${S.project} completion report` }), { type: 'application/pdf' }), `${fileBase()}_completion_report.pdf`);
  }, 'Completion report not made'));
  $('curPurpose').addEventListener('change', () => { S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), purpose: $('curPurpose').value }; persist(); renderProjects(); });
  /** Copies a PAT or defect-cleanup project (on this phone) into a new FAT project; the source stays unchanged. */
  const startFatFrom = (pat, extraMeta, wantName) => startStageFrom(pat, 'FAT', extraMeta, wantName);
  /** v2.22: a defect cleanup or a FAT started on this phone from a PAT (or a FAT from a cleanup) kept here. */
  async function startStageFrom(pat, stage, extraMeta, wantName) {
    const m = pmeta(pat);
    if (m.mode !== 'acceptance' || !['PAT', 'Cleanup'].includes(m.stage || 'PAT')) throw new Error(`“${pat}” is not a PAT or defect cleanup project`);
    if (stage === 'Cleanup' && (m.stage || 'PAT') !== 'PAT') throw new Error('A defect cleanup starts from a PAT');
    if (stage === 'Cleanup' && !m.completedAt) throw new Error('The PAT is not completed yet: complete and lock it first (Mark task complete), so that the defect cleanup has every item.'); // v2.42.5
    if (stage === 'FAT' && (m.stage || 'PAT') === 'PAT') throw new Error('The FAT starts from the completed defect cleanup, not from the PAT'); // v2.23
    if (stage === 'FAT' && !m.completedAt) throw new Error('The defect cleanup is not completed yet: the FAT starts from a completed cleanup'); // v2.23
    if (m.noDefects) throw new Error('No deficiencies were found in this PAT: the FAT is done with it.'); // v2.23
    const base = wantName || `${m.fromPat || pat} – ${stage}`;
    let name = base, k = 2;
    while (allProjects().includes(name)) name = `${base} ${wantName ? `(${k++})` : k++}`;
    const src = points.filter((p) => p.project === pat), now = new Date().toISOString();
    busy(`Starting ${stage === 'FAT' ? 'FAT' : 'defect cleanup'}…`);
    const copies = src.map((r) => ({ ...JSON.parse(JSON.stringify(r)), id: uid(), project: name, updated: now, patId: r.patId || r.id }));
    for (const c of copies) { await dbPut('points', c); points.push(c); }
    // the PAT's own online task, inspection date, exports and completion are not this stage's (v2.22: a completed PAT no longer makes the new stage “completed”)
    const { taskId, date, exports, completedAt, completedHow, approval, ...patMeta } = m; // v2.42.4: + its on-site approval (it carried over to the next stage)
    const extra = Object.fromEntries(Object.entries(extraMeta || {}).filter(([, v]) => v !== '' && v != null)); // blank task cells keep the PAT's details
    S.meta[name] = { ...patMeta, stage, fromPat: m.fromPat || pat, fromStage: m.stage || 'PAT', vendorRep: (S.user && S.user.name) || m.vendorRep || '', date: todayIso(), ...extra };
    S.projects.push(name); S.project = name; persist();
    renderPoles(); renderProjects(); busy(false);
    const open = copies.reduce((t, r) => t + openCount(r), 0);
    LOG.info('stage.start', { stage, from: m.stage || 'PAT', records: copies.length, open });
    toast(stage === 'FAT' ? `FAT started: ${copies.length} elements, ${open} open item${open === 1 ? '' : 's'} to re-check` : `Defect cleanup started: ${open} open item${open === 1 ? '' : 's'}. Tap Next defect, fix it and take its photo.`, 5000);
    return name;
  }
  $('doRename').addEventListener('click', () => guard(async () => {
    const name = $('renameProject').value.trim(), old = S.project;
    if (!name || name === old) return;
    if (allProjects().includes(name)) { toast('A project with that name already exists'); return; }
    busy('Renaming…'); const asbs = allProjects().filter((n) => n !== old && (pmeta(n).fromPlan || {}).name && svPurpose(n) === 'As-built' && asbFrom(n) === old && asbHas(n, old)); // ((beta 7.78, the owner's gap 28) the As-Builts started from it, found before its records get the new name
    for (const p of points.filter((x) => x.project === old)) { p.project = name; await dbPut('points', p); }
    S.projects = S.projects.map((x) => (x === old ? name : x));
    if (S.meta && S.meta[old]) { S.meta[name] = S.meta[old]; delete S.meta[old]; }
    pfAutoRenamed(old, name); // ((beta 7.66) it stays in its folder
    Object.values(S.meta || {}).forEach((m) => { if (m.fromPat === old) m.fromPat = name; }); asbs.forEach((n) => { S.meta[n] = { ...S.meta[n], fromPlan: { ...S.meta[n].fromPlan, name } }; });
    (S.areas || []).forEach((x) => { if (x.project === old) x.project = name; });
    if (S.refs && S.refs[old]) { S.refs[name] = S.refs[old]; delete S.refs[old]; if (refFor === old) refFor = name; }
    if (S.refHidden && old in S.refHidden) { S.refHidden[name] = S.refHidden[old]; delete S.refHidden[old]; }
    S.project = name; persist(); renderPoles(); renderProjects(); drawAreas();
    toast(`Renamed to "${name}"`);
  }, 'Rename failed'));
  $('delProject').addEventListener('click', () => guard(async () => {
    // (stage 11, small) a completed project (any category) is deleted as any other: no admin's approval (v2.22 to beta 7.17 asked for one)
    $('delProjText').textContent = `Delete “${S.project}”? ${binText(S.project)}`; // ((beta 7.59) as the card's Delete: Recently deleted)
    $('delProjConfirm').hidden = false; $('delProject').hidden = true;
  }, 'Not deleted'));
  $('delProjNo').addEventListener('click', () => { $('delProjConfirm').hidden = true; $('delProject').hidden = false; });
  $('delProjYes').addEventListener('click', () => guard(async () => {
    const name = S.project;
    if (pointsLost) throw new Error(`The records did not load from the ${DEV}\u2019s storage at start: close and reopen G-eSAA first`); // ((beta 7.59) as the card's Delete)
    await binDelete(name); // v2.26: the same as Delete on the project card ((beta 7.59) Recently deleted)
  }, 'Delete failed'));

