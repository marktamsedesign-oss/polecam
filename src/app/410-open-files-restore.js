  $('doPhotos').addEventListener('click', () => xguard(async () => {
    const pts = needPoints(); if (!pts) return;
    if (isAcc()) {
      const M = accModel(), files = [], list = accPhotoList(M, 'zip');
      for (let i = 0; i < list.length; i++) {
        busy(`Stamping photos ${i + 1} / ${list.length}`, i / list.length);
        const ph = await dbGet('photos', list[i].pid);
        if (ph && ph.clean) files.push({ name: list[i].name, data: await exportPhoto(list[i].rec, ph.clean, list[i].title, list[i].meta) });
      }
      files.push({ name: 'exported_by.txt', data: exporterText() });
      offerResult(new Blob(C.makeZipParts(files), { type: 'application/zip' }), fileBase() + '_photos.zip');
      return;
    }
    const files = [], used = {};
    for (let i = 0; i < pts.length; i++) {
      busy(`Preparing photos ${i + 1} / ${pts.length}`, i / pts.length);
      const ph = await dbGet('photos', pts[i].id);
      if (!ph || !ph.clean) continue;
      let name = photoFileName(pts[i]), k = 2; const base = name;
      while (used[name.toLowerCase()]) name = `${base}_${k++}`;
      used[name.toLowerCase()] = 1;
      files.push({ name: name + '.jpg', data: await exportPhoto(pts[i], ph.clean) });
      if (phDoc('zip') === 'all' && pts[i].photos && pts[i].photos.length > 1) { // beta 3.5: the other photos of the pin: ID_2.jpg, ID_3.jpg…
        for (let j = 1; j < pts[i].photos.length; j++) {
          const x = await dbGet('photos', pts[i].photos[j].pid).catch(() => null); if (!x || !x.clean) continue;
          let nm = `${name}_${j + 1}`, kk = 2; while (used[nm.toLowerCase()]) nm = `${name}_${j + 1}_${kk++}`;
          used[nm.toLowerCase()] = 1; files.push({ name: nm + '.jpg', data: await exportPhoto(pts[i], x.clean) });
        }
      }
    }
    files.push({ name: 'exported_by.txt', data: exporterText() });
    offerResult(new Blob(C.makeZipParts(files), { type: 'application/zip' }), fileBase() + '_photos.zip');
  }));

  /** Records + original photos of a project, as files for a backup ZIP (prefix '') or inside a shareable KMZ (prefix 'polecam/'). */
  async function projectFiles(name, prefix) {
    const pre = prefix || '', pts = points.filter((p) => p.project === name).sort((a, b) => (a.created < b.created ? -1 : 1));
    if (!isAcc(name)) projKey(name); // v2.42.6: the credits' project key travels with it
    const D = isAcc(name) ? null : await drwPack(name, null); // ((beta 7.24, Drawing edits shared) the owner's "persistent file": its Drawing whole, the places kept and the roads too (meta keeps its edits as before))
    const TP = isAcc(name) || prefix ? { tpl: null, files: [] } : await tplOut(name, pre, new Set()); // ((beta 7.57, matching shares) a backup: the template its plans are made on and their logo (a KMZ's G-eSAA data: not, it also goes to people who do not use the app))
    const files = [{ name: `${pre}points.json`, data: JSON.stringify({ app: 'PoleCam', version: 2, project: name, meta: pfMetaOut(name, pre) /* ((beta 7.57, project folders) a backup carries the folders the project is in; the data inside a shareable KMZ does not) */, exported: new Date().toISOString(), by: byLine(), exportedBy: fileBy(), points: pts, ...(D ? { drawing: D } : {}), ...(TP.tpl ? { tpl: TP.tpl } : {}) }, null, 1) }, ...TP.files];
    const pids = [...new Set(pts.flatMap(allPids).concat(cefHooks.pids ? cefHooks.pids(name) : [], notesOf(pmeta(name)).map((n) => n.photo && n.photo.pid).filter(Boolean), splHooks.pids ? splHooks.pids(name) : []))]; // ((stage 28) + the photos of its splicing) (v2.44: + the photos of its CEF plans) ((beta 7.16, Fixes) + the photos added on its Drawing: drwNotes)
    for (let i = 0; i < pids.length; i++) {
      busy(`Packing photos ${i + 1} / ${pids.length}`, i / pids.length);
      const ph = await dbGet('photos', pids[i]);
      if (ph && ph.clean) files.push({ name: `${pre}photos/${pids[i]}.jpg`, data: new Uint8Array(await ph.clean.arrayBuffer()) });
      if (ph && ph.thumb) files.push({ name: `${pre}thumbs/${pids[i]}.jpg`, data: new Uint8Array(await ph.thumb.arrayBuffer()) });
    }
    return files;
  }
  async function projectZip(name) { return new Blob(C.makeZipParts(await projectFiles(name)), { type: 'application/zip' }); }
  /** Opens a ZIP / KMZ. get(name) gives the bytes of one entry (or null). */
  async function zipReader(f) {
    const entries = C.readZip(new Uint8Array(await f.arrayBuffer())), byName = {};
    for (const en of entries) byName[en.name] = en;
    const get = async (name) => {
      const en = byName[name]; if (!en) return null;
      if (en.method === 0) return en.data;
      if (en.method === 8 && 'DecompressionStream' in window) {
        const st = new Blob([en.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(st).arrayBuffer());
      }
      throw new Error('Unsupported compression in the file');
    };
    return { names: Object.keys(byName), has: (n) => !!byName[n], get };
  }
  /** The PoleCam data inside a backup ZIP or a shareable KMZ: {meta, pre}. */
  /** (beta 7.85) A project as a file has it, made safe before anything reads it (core.js takeIn). */
  function fileIn(o) { const gone = new Set(), r = C.takeIn(o, gone); if (gone.size) LOG.warn('file.fields.unknown', { n: gone.size, names: [...gone].slice(0, 20).map((x) => x.slice(0, 40)) }); return r; }
  async function readPackage(z0) {
    const z = z0.has('polecam/seal.json') ? await unsealZip(z0, 'polecam/') : z0; // v2.22: a locked PAT / cleanup / FAT KMZ
    const pre = z.has('polecam/points.json') ? 'polecam/' : z.has('points.json') ? '' : null;
    if (pre == null) throw new Error(z.names.some((n) => /\.kml$/i.test(n)) ? 'This KMZ has no G-eSAA data. Export it again from G-eSAA (Projects → Project details → Share the KMZ), or tick “Include the PoleCam data” under the KMZ options.' : 'This is not a G-eSAA (PoleCam) file');
    const meta = fileIn(JSON.parse(new TextDecoder().decode(await z.get(`${pre}points.json`))));
    if (!meta || !Array.isArray(meta.points)) throw new Error('This is not a G-eSAA (PoleCam) file');
    const unsealed = !z.sealed && z.names.some((n) => /(^|\/)doc\.kml$/i.test(n)) && (meta.meta || {}).mode === 'acceptance';
    return { meta, pre, z, sealed: !!z.sealed, unsealed };
  }
  /** v2.22: a PAT / cleanup / FAT KMZ that is not locked, while this company locks them: asked once per file. */
  async function unsealedOk(f, r) {
    if (!r.unsealed || !S.team || !kmzPassNow() || (f && f._unsealedOk)) return true;
    LOG.warn('seal.missing', { ext: (/\.[A-Za-z0-9]+$/.exec((f && f.name) || '') || [''])[0] }); // v2.42.4: not the file's name (it can carry a person's name)
    const ok = await ask('This KMZ is not locked', `Your company locks the G-eSAA data in PAT, cleanup and FAT KMZ files, but this one is not locked. It was made by an older version or on a phone without the company list — or its data was taken out and changed. Open it only if you trust where it came from.`,
      [{ label: 'Cancel', value: false, primary: true }, { label: 'Open anyway', value: true }]);
    if (ok && f) f._unsealedOk = true;
    return !!ok;
  }
  async function importPhotos(z, pre, recs, have) {
    const pids = [...new Set(recs.flatMap(allPids))], had = have ? new Set((await dbKeys('photos')).map(String)) : null; // ((beta 7.66, B8.1) have: the photos of this phone: one copy each, by its id
    for (let i = 0; i < pids.length; i++) {
      if (had && had.has(String(pids[i]))) continue;
      busy(`Copying photos ${i + 1} / ${pids.length}`, i / pids.length);
      const clean = await z.get(`${pre}photos/${pids[i]}.jpg`), thumb = await z.get(`${pre}thumbs/${pids[i]}.jpg`);
      if (clean || thumb) await dbPut('photos', { id: pids[i], clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) });
    }
  }
  const STAGE_FROM = { Cleanup: ['PAT', 'Cleanup'], FAT: ['PAT', 'Cleanup', 'FAT'] };
  const STAGE_NAME = { PAT: 'PAT', Cleanup: 'defect cleanup', FAT: 'FAT', survey: 'survey' };
  /** Starts a defect cleanup or a FAT from a PAT / cleanup KMZ (or an older PAT ZIP) made on another phone. */
  async function importStageFile(f, stage, extraMeta, wantName, opt) { // ((beta 7.66, B7.2) opt.fromProject: the PAT or cleanup of this phone (Add a task): its photos are this phone's already, used by their ids
    busy('Reading file…');
    const rp = await readPackage(await zipReader(f)), { meta, pre, z } = rp;
    if (!(await unsealedOk(f, rp))) { busy(false); return null; }
    const fm = meta.meta || {}, from = fm.mode === 'acceptance' ? fm.stage || 'PAT' : 'survey';
    if (from === 'PAT' && fm.noDefects) throw new Error('No deficiencies were found in this PAT: the FAT is done with it, so there is no defect cleanup or FAT to start.'); // v2.23
    if (stage === 'FAT' && from === 'PAT') throw new Error('The FAT starts from the completed defect cleanup, not from the PAT: start the defect cleanup first.'); // v2.23
    if (stage === 'Cleanup' && from === 'PAT' && !fm.completedAt) throw new Error('This PAT is not completed yet: the defect cleanup starts from a completed PAT, so that it has every item. Ask the inspector to complete the PAT and share it again.'); // v2.42.5 (items added after it was shared never reached the cleanup)
    if (stage === 'FAT' && from === 'Cleanup' && !fm.completedAt) throw new Error('This defect cleanup is not completed yet: the FAT starts from a completed cleanup. The contractor marks it complete and shares it again.');
    if (!STAGE_FROM[stage].includes(from)) throw new Error(`This file is a ${STAGE_NAME[from]} project. A ${STAGE_NAME[stage]} starts from a ${STAGE_FROM[stage].map((x) => STAGE_NAME[x]).join(' or ')} KMZ.`);
    const pat = fm.fromPat || meta.project || 'PAT', base = wantName || `${pat} – ${stage}`;
    let name = base, k = 2;
    while (allProjects().includes(name)) name = `${base} (${k++})`;
    await importPhotos(z, pre, meta.points, !!(opt && opt.fromProject));
    const now = new Date().toISOString();
    const copies = meta.points.map((r) => ({ ...r, id: uid(), project: name, updated: now, patId: r.patId || r.id }));
    busy('Saving…');
    for (const c of copies) { await dbPut('points', c); points.push(c); }
    const { taskId, date, exports, links, completedAt, completedHow, approval, ...rest } = fm; // v2.22: the sender's completion is not this stage's (v2.42.4: nor its on-site approval)
    const extra = Object.fromEntries(Object.entries(extraMeta || {}).filter(([, v]) => v !== '' && v != null));
    S.meta = S.meta || {};
    // v2.23: started straight from the file: the same site row of the online sheet (its task ID) is kept
    S.meta[name] = { ...rest, ...(!extraMeta && taskId ? { taskId } : {}), mode: 'acceptance', stage, fromPat: pat, fromStage: from, ...(opt && opt.fromProject ? { fromProject: opt.fromProject } : { fromFile: f.name || '' }), vendorRep: (S.user && S.user.name) || rest.vendorRep || '', date: todayIso(), ...extra };
    S.projects.push(name); S.project = name; persist();
    renderPoles(); fitProject(); busy(false);
    const open = copies.reduce((t, r) => t + openCount(r), 0), toCheck = copies.reduce((t, r) => t + counting(r).filter((d) => defStatusOf(d) === 'Rectified').length, 0);
    LOG.info('stage.import', { stage, from, records: copies.length, open, toCheck, mb: +(f.size / 1048576).toFixed(1) });
    toast(stage === 'Cleanup' ? `Defect cleanup started: ${open} open item${open === 1 ? '' : 's'} on ${copies.filter((r) => openCount(r)).length} pin${copies.length === 1 ? '' : 's'}. Tap a red pin to start.`
      : `FAT started: ${copies.length} element${copies.length === 1 ? '' : 's'} · ${toCheck} to verify · ${open} still open`, 5500);
    return name;
  }
  $('doBackup').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const files = await projectFiles(S.project), withG = window.GeGlobe && window.GeGlobe.backupWith ? await window.GeGlobe.backupWith(files) : null; // ((beta 7.57, C7) on a computer: the Globe's plan in the same ZIP (globe/…); a phone, or no plan: as before)
    offerResult(withG || new Blob(C.makeZipParts(files), { type: 'application/zip' }), `${fileBase()}_BACKUP.zip`);
  }));
  $('doRestore').addEventListener('click', () => { $('restoreInput').value = ''; $('restoreInput').click(); });
  $('restoreInput').addEventListener('change', (e) => guard(async () => {
    const f = e.target.files[0]; if (!f) return;
    const GG = window.GeGlobe, gk = GG && GG.restoreKind ? await GG.restoreKind(f) : ''; // ((beta 7.57, C7) on a computer: a backup of the Globe alone, or a project's that holds it too)
    if (gk === 'only') { await GG.restoreOffer(f); return; }
    const done = await restoreZip(f, { backup: true }); // ((beta 7.57, no merge) asked first; null: cancelled)
    if (done && !$('export').hidden) { // (its project replaced, the screens closed: nothing more to show here)
      $('exportScope').textContent = `Project “${S.project}” · ${projPoints().length} records`;
      $('accExports').hidden = !isAcc(); $('surveyExports').hidden = isAcc(); showExport('doBackup'); }
    if (gk === 'with') await GG.restoreOffer(f); // (the project first; then the Globe's plan, asked on its own)
  }, 'Restore failed'));
  /** Whether a file was made by this phone's user (the same name and mobile or email): then it is "your backup". */
  const fileMine = (by) => { const u = S.user || {}, n = (s) => String(s || '').trim().toLowerCase(); return !!(by && n(by.name) && n(by.name) === n(u.name) && ((n(by.mobile) && n(by.mobile) === n(u.mobile)) || (n(by.email) && n(by.email) === n(u.email)) || (!n(by.mobile) && !n(by.email)))); };
  /** Restores a backup / a one-project file (a PAT KMZ…) as its project and makes it current. (beta 7.57, no merge) With no o.mode it asks first, as a
      shared project is asked about (what the file holds; a project of that name here: Replace, Keep both or Cancel), and returns null when cancelled.
      o.backup: from Export → Restore backup ("from your backup"). o.mode given: 'replace' | 'both' | 'new' (asked by the caller). */
  async function restoreZip(f, opts) {
    const o = { ...(opts || {}) };
    busy('Reading file…');
    const rp = await readPackage(await zipReader(f)), { meta, pre, z } = rp;
    if (!(await unsealedOk(f, rp))) { busy(false); return null; }
    const fm = meta.meta || {}, kind = (m) => (m.mode === 'acceptance' ? m.stage || 'PAT' : 'survey');
    if (o.expectPat && kind(fm) !== 'PAT') throw new Error(`This file is ${kind(fm) === 'survey' ? 'a survey backup' : `a ${kind(fm)} project`}, not a PAT. On the PAT phone use Projects → Send this PAT to another ${DEVO}.`);
    if (!o.mode) {
      busy(false);
      const by = meta.exportedBy || {}, name = meta.project || (meta.points[0] && meta.points[0].project) || '';
      if (await fileLocked(by)) return null;
      if (meta.update && meta.update.full === false) { await ask('Only the changes', `This file holds only the changes of “${name}”, not the project. Changes are no longer added to a project on this ${DEV}. Ask the sender to share the whole project (Projects → Share), then open that file.`, [{ label: 'Close', value: false, primary: true }]); return null; }
      const backup = !!o.backup || fileMine(by) || !by.name, first = backup ? 'your backup' : String(by.name).trim().split(/\s+/)[0].slice(0, 30);
      const H = fileHolds(meta, { who: by.name || 'a colleague', first, company: by.company || '', at: meta.exported || by.at || '', by, n: 0, backup, tplHere: await tplHashHere(), cefHere: await cefHashHere(), has: (pid) => z.has(`${pre}photos/${pid}.jpg`) || z.has(`${pre}thumbs/${pid}.jpg`) });
      const pick = name ? await openAsk(name, H, o.note ? `\n\n${o.note}` : '', { cef: true }) : 'new'; if (!pick) return null;
      if (pick === 'replace' || pick === 'cef') await closeAll(); // (no screen of the project that is about to be replaced stays open)
      o.mode = pick; o.who = first; o.said = H; busy('Reading file…');
    }
    return restoreMeta(z, meta, pre, o);
  }
  /** (beta 7.57, no merge) A project from a file beside what this phone has: each of its records whose id is a record of this phone gets a new id (the
      records are kept by id: the phone's own would be overwritten), and for Keep both (allPh) each of its photos this phone has too, so the copy has its
      own of everything. The ids are swapped wherever the file's points.json names them (the route, the Drawing's edits, the splicing details…); the
      file's photos are still read under their old names. Returns { meta, z } (the ones given when nothing is the same). */
  async function idsApart(z, meta, pre, allPh) {
    const have = new Set(points.map((p) => String(p.id))), map = new Map(); let k = 0;
    const fresh = (old) => { const m = /^(cefp|splp|drwn|opmp)/.exec(old); return `${m ? m[1] : ''}${uid()}${(k++).toString(36)}`; }; // (a CEF plan's, a splicing's, a Drawing note's, a power meter test's photo: still told by its start)
    for (const p of meta.points) { const id = String(p.id); if (have.has(id) && !map.has(id)) map.set(id, fresh(id)); }
    const nRec = map.size;
    if (allPh) {
      const here = new Set((await dbKeys('photos')).map(String));
      for (const nm of z.names) {
        const d = [`${pre}photos/`, `${pre}thumbs/`].find((x) => nm.startsWith(x)); if (!d || !/\.jpg$/i.test(nm)) continue;
        const pid = nm.slice(d.length, -4); if (!here.has(pid) || map.has(pid)) continue;
        const T = pid.match(ID_LONG) || []; if (T.some((t) => map.has(t))) continue; // (a record's own photo: it goes with its record)
        for (const t of T.length ? T : [pid]) if (!map.has(t)) map.set(t, fresh(t));
      }
    }
    if (!map.size) return { meta, z };
    const out = idsSwap(meta, map), back = new Map([...map].map(([x, y]) => [y, x]));
    LOG.info('share.ids.apart', { records: nRec, photos: map.size - nRec });
    return { meta: out, z: { ...z, has: (nm) => z.has(nm) || z.has(idsOldName(nm, back)), get: async (nm) => (z.has(nm) ? z.get(nm) : z.get(idsOldName(nm, back))) } };
  }
  /** Puts one project's records and photos (meta = a backup's points.json; photos under pre) on this phone. o.quiet: no toast (several projects).
      (beta 7.57, no merge) o.mode: 'replace' (this phone's copy of that name goes first: deleteProjectNow), 'both' (under bothName, beside it), 'new' (no
      project of that name here: the mode when none is given): the file's project as it was sent, nothing put together. There is no other way in:
      a share, a backup, the team mailbox and the sample project all come through here after the user chose (until beta 7.56 a project of the same
      name was merged: the newer record won, deletions carried over, the Drawing's edits, the splicing details and the CEF plans joined item by item). */
  async function restoreMeta(z, meta, pre, o) {
    const n = meta.project || (meta.points[0] && meta.points[0].project) || ''; // ((beta 7.83, gap N1) Replace of a project that is here (not the sample): never without this device's copy kept first)
    return (o.mode === 'replace' && n && allProjects().includes(n) && !pmeta(n).sample) ? replSafe(z, meta, pre, o, n) : restoreIn(z, meta, pre, o);
  }
  /* ================= (beta 7.83, the owner's gap N1) Replace never leaves half a project =================
     Replace took this device's copy away first and then wrote the file's records one by one: a storage that filled up on the way, or the app closed, left neither. Now: the whole file is read first
     (every photo unpacks and is a picture); this device's copy is kept in Recently deleted, its details as they are beside it; S.repl says in the settings that a Replace is under way, and only when
     that is really kept is anything taken away; then Replace as before (restoreIn), and every record of the file must be in the storage. Anything else: this device's copy is put back as it was
     (at the next start too: replResume), or, when that is not possible either, it is in Recently deleted, whole. Of the replaced copies of a project only the newest stays. */
  const replKeys = (m, ref) => { const L = [], id = (q) => q && q.id; if (ref) L.push(refKey(ref.id)); if (id((m || {}).planRoads)) L.push(RK_PRE + m.planRoads.id); if (id((m || {}).plLock)) L.push(LK_PRE + m.plLock.id); for (const k of ['b', 'm']) { const Q = ((((m || {}).rtaEd || {})[k] || {}).one || {}).plLock; if (id(Q)) L.push(LK_PRE + Q.id); } return L; };
  const replRoom = (n) => new Error(`There isn\u2019t room to replace \u201c${n}\u201d safely. Your copy is unchanged. Free some space, then open the file again.`);
  const replBin = (n) => `The new copy did not fit. Your \u201c${n}\u201d is in Recently deleted: free some space, then restore it.`;
  async function replRead(z, pre, n) { // (every photo of the file unpacks and starts like a JPEG)
    try { for (const f of (z.names || []).filter((x) => (x.startsWith(`${pre}photos/`) || x.startsWith(`${pre}thumbs/`)) && /\.jpe?g$/i.test(x))) { const u = await z.get(f); if (!u || u.length < 4 || u[0] !== 0xFF || u[1] !== 0xD8) throw new Error(f); } }
    catch (e) { LOG.warn('project.replace.file', errInfo(e)); throw new Error(`The file is damaged or not whole. Your \u201c${n}\u201d is unchanged. Ask for the file again.`); }
  }
  /** Every record of the project just taken in is in the storage, and no other. */
  async function replWhole(meta, proj) { const want = new Set(meta.points.map((p) => String(p.id))), L = (await dbAll('points')).filter((p) => p.project === proj); if (L.length !== want.size || L.some((p) => !want.has(String(p.id)))) throw new Error(`not whole: ${L.length} of ${want.size}`); }
  async function replSafe(z, meta, pre, o, n) {
    busy('Checking the file\u2026'); await replRead(z, pre, n); const m0 = JSON.parse(JSON.stringify(pmeta(n))), ref = refInfo(n) ? { ...refInfo(n) } : null, was = S.project; let info = null;
    try { info = await binKeep(n, { replaced: true, exact: { meta: m0, ref, was } }); } catch (e) { LOG.warn('project.replace.room', errInfo(e)); throw replRoom(n); }
    const drop = async (k) => { await dbDel('packs', k).catch(() => {}); S.bin = binList().filter((x) => x.k !== k); };
    S.repl = { name: n, k: info.k, at: new Date().toISOString(), use: { tplUse: m0.tplUse, logoUse: m0.logoUse, cefTplUse: m0.cefTplUse } }; if (!(await persistSure())) { delete S.repl; await drop(info.k); persist(); throw replRoom(n); }
    let proj;
    try { proj = await restoreIn(z, meta, pre, { ...o, sure: replWhole, ret: o }); }
    catch (e) {
      LOG.warn('project.replace.fail', errInfo(e)); const pids = meta.points.flatMap(allPids); let back = true;
      try { await replBack(n, info.k); await deletePhotosIfUnused(pids, new Set()).catch(() => {}); } catch (x) { LOG.warn('project.replace.back', errInfo(x)); back = false; await replOut(n); }
      throw new Error(back ? `The new copy did not fit or could not be read. Your \u201c${n}\u201d is back as it was.` : replBin(n));
    }
    delete S.repl; const now = new Set(replKeys(pmeta(n), refInfo(n))); for (const k of replKeys(m0, ref)) if (!now.has(k)) await dbDel('packs', k).catch(() => {});
    for (const x of binList()) if (x.replaced && x.name === n && x.k !== info.k) await drop(x.k); persist(); renderBinRow(); tplSweep().catch(() => {}); return proj;
  }
  /** The details of a kept copy as they were, word for word, and its reference KMZ. */
  function replExact(n, x) { S.meta[n] = JSON.parse(JSON.stringify(x.meta)); if (x.ref) { S.refs = { ...(S.refs || {}), [n]: { ...x.ref } }; if (refFor === n) { refGeo = null; refFor = null; } } }
  /** This device's copy put back as it was, from what binKeep kept (k); an error: it could not be. */
  async function replBack(n, k) {
    busy('Putting your copy back\u2026'); const rec = await dbGet('packs', k); if (!rec || !(rec.zip instanceof Blob)) throw new Error('no kept copy'); const dec = (u) => new TextDecoder().decode(u), z = await zipReader(rec.zip), b = JSON.parse(dec(await z.get('bundle.json'))), meta = JSON.parse(dec(await z.get(b.projects[0].file)));
    binLook(rec, meta); const part = replKeys(pmeta(n), refInfo(n)); await restoreIn(z, meta, '', { quiet: true, mode: 'replace', who: 'this device', shared: false, sure: replWhole });
    if (rec.exact) { replExact(n, rec.exact); const own = new Set(replKeys(rec.exact.meta, rec.exact.ref)); for (const q of part) if (!own.has(q)) await dbDel('packs', q).catch(() => {}); if (rec.exact.was && allProjects().includes(rec.exact.was)) S.project = rec.exact.was; }
    delete S.repl; S.bin = binList().filter((x) => x.k !== k); persist(); await dbDel('packs', k).catch(() => {}); renderPoles(); renderBinRow(); refFor = null;
  }
  /** Neither could be kept: no half of a project stays; the copy in Recently deleted is whole. */
  async function replOut(n) { delete S.repl; await deleteProjectNow(n, { bin: true }).catch((e) => LOG.warn('project.replace.out', errInfo(e))); persist(); renderBinRow(); }
  /** At the start: a Replace that was cut short (the app closed on the way). */
  async function replResume() {
    const q = S.repl; if (!q || pointsLost) return; if (!binList().some((x) => x.k === q.k)) { delete S.repl; persist(); return; } LOG.warn('project.replace.cut', { at: q.at });
    try { await replBack(q.name, q.k); toast(`Replacing \u201c${q.name}\u201d was cut short: your copy is back as it was.`, 8000); } catch (e) { LOG.warn('project.replace.back', errInfo(e)); await replOut(q.name); toast(replBin(q.name), 9000); } finally { busy(false); }
  }
  async function restoreIn(z, meta, pre, o) { // (o.sure: every record really kept, checked before anything is said; o.ret: the caller's own o, which gets what is said about the file)
    const mode = o.mode || 'new';
    if (mode === 'cef') return cefOnly(z, meta, pre, o); // ((beta 7.61, G) "Take its CEF plans only": nothing else of the file is taken
    let proj = meta.project || (meta.points[0] && meta.points[0].project), keep = null;
    if (mode === 'new' && proj && (allProjects().includes(proj) || (S.meta && S.meta[proj]))) throw new Error(`“${proj}” is already on this ${DEV}: it is opened only after you chose Replace or Keep both`); // ((beta 7.57, no merge) no path puts a file's project together with the one here: whoever calls this has asked first)
    if (proj) {
      if (mode === 'both') proj = bothName(proj, o.who);
      else if (allProjects().includes(proj) || (S.meta && S.meta[proj])) { o.lookWas = JSON.stringify(pmeta(proj).look || null); keep = await deleteProjectNow(proj, { replace: true }); } // (Replace; or what was left of a project of that name)
      const A = await idsApart(z, meta, pre, mode === 'both'); z = A.z; meta = { ...A.meta, project: proj, points: A.meta.points.map((p) => (p.project === proj ? p : { ...p, project: proj })) };
    }
    if (proj) { // v2.42.4: the project's details first (a restore cut short left records with none: a PAT showed as an open survey)
      if (!S.projects.includes(proj)) S.projects.push(proj);
      S.meta = S.meta || {};
      if (meta.meta && !S.meta[proj]) { const { shares, recv, updates, team, chg, lookOut, folder, pfPath, tplUse, logoUse, ...mm } = meta.meta; // (beta 3.3: fresh: its spans and cables from before beta 3.3 are the sender's) // (v2.43: and its team details) // v2.42.18: the sender's own share counts stay on the sender's phone
        if (!o.shared) { if (pfPath) mm.pfPath = pfPath; /* ((beta 7.57, folders) a backup: the folders it was in are made again where they are gone (pfList) */ if (folder && (S.projFolders || []).some((x) => x && x.id === folder)) mm.folder = folder; } // (a share never carries a folder, and one written into its file is not taken: folders are this phone's own)
        { delete mm.planRoads; delete mm.plLock; for (const k of ['b', 'm']) if (mm.rtaEd && mm.rtaEd[k] && mm.rtaEd[k].one && mm.rtaEd[k].one.plLock) { const one = { ...mm.rtaEd[k].one }; delete one.plLock; mm.rtaEd = { ...mm.rtaEd, [k]: { ...mm.rtaEd[k], one } }; } } // ((beta 7.57) a backup's pointers to the roads and places kept on the phone it was made on: its own are made from the file (drwMerge), never another project's taken or deleted)
        S.meta[proj] = mm; o.fresh = true; notesMove(proj, true); }
      { o.fresh = true; S.meta[proj] = { ...(S.meta[proj] || {}), ...(keep || {}) }; if (keep && keep.folder) delete S.meta[proj].pfPath; } // (this phone's own numbers, team and folder of the project it replaces)
      persist();
    }
    let n = 0; const kept = 0, routeNew = !!(meta.meta && Array.isArray(meta.meta.links) && meta.meta.links.length); // ((beta 7.57, no merge) the project as it was sent: each of its records written, its route as it came)
    for (const p of meta.points) {
      busy(`Restoring ${++n} / ${meta.points.length}`, n / meta.points.length);
      for (const pid of allPids(p)) {
        const clean = await z.get(`${pre}photos/${pid}.jpg`), thumb = await z.get(`${pre}thumbs/${pid}.jpg`);
        if (clean || thumb) await dbPut('photos', { id: pid, clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) });
      }
      await dbPut('points', p);
      const i = points.findIndex((x) => x.id === p.id); if (i >= 0) points[i] = p; else points.push(p);
    }
    if (proj && o.fresh) for (const nt of notesOf(pmeta(proj))) { // ((beta 7.16, Fixes) a project brought in whole (a backup): the photos added on its Drawing, from the file when it has them)
      const pid = nt.photo && nt.photo.pid; if (!pid) continue; const clean = await z.get(`${pre}photos/${pid}.jpg`), thumb = await z.get(`${pre}thumbs/${pid}.jpg`);
      if (clean || thumb) await dbPut('photos', { id: pid, clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) });
    }
    if (proj) {
      /* ((beta 7.57, no merge) its details came whole with it above (the people, the photos setting, the route and its cables, the existing
         cables): nothing is put together with this phone's (until 7.56: the newer route, span by span per sender (routeMerge), each existing cable (xcMerge)) */
      /* ((beta 7.57, no merge) the records its sender deleted (meta.gone) came with its details, as sent; nothing is deleted here for them) */
      if (cefHooks.take) await cefHooks.take(z, pre, proj, meta.meta, o); // v2.44: its CEF plans ((beta 7.57, no merge) as sent, with their photos)
      if (splHooks.take) await splHooks.take(z, pre, proj, meta.meta, o); // beta 4.6: its splicing details ((beta 7.57, no merge) as sent: its photos)
      if (o.fresh && S.meta[proj] && !isAcc(proj)) o.tplSaid = await tplTake(z, pre, proj, meta.tpl, (o.update && o.update.from) || (o.said && !o.said.backup && o.said.who) || ''); // ((beta 7.57, matching shares) the template its plans are made on and their logo: kept for this project)
      if (meta.drawing && S.meta[proj] && !isAcc(proj)) { const dm = await drwTake(z, pre, proj, meta.drawing).catch((e) => { LOG.warn('drw.share.take', errInfo(e)); return null; }); if (dm && (dm.took || dm.gone || dm.lock || dm.look || dm.ref || dm.roads)) o.drwSaid = dm; } // ((beta 7.24, Drawing edits shared) its Drawing's edits, item by item: the newer wins)
      if (keep && keep.lookSaid && S.meta[proj] && S.meta[proj].look && JSON.stringify(S.meta[proj].look) === o.lookWas) S.meta[proj].lookSaid = 1; // ((beta 7.57) Replace: the same Plan style as the copy it replaces came with: said once, not again)
      if (o.update && S.meta[proj]) { // v2.42.18: who sent which update (Projects → Project details)
        const U = o.update, r = { ...(S.meta[proj].recv || {}) }; r[U.sender] = { n: Math.max((r[U.sender] || {}).n || 0, U.n), at: U.at, name: U.from };
        S.meta[proj].recv = r; o.result = { recs: meta.points.length - kept, kept, goneHere: 0, gone: 0, route: routeNew, ...(o.cefSaid ? { cef: o.cefSaid } : {}), ...(o.splSaid ? { spl: o.splSaid } : {}), ...(o.drwSaid ? { drw: o.drwSaid.took + o.drwSaid.gone, ...(o.drwSaid.had ? { drwHad: true } : {}), ...(o.drwSaid.look ? { look: true } : {}), ...(o.drwSaid.roads ? { roads: true } : {}) } : {}) };
        S.meta[proj].updates = [...(S.meta[proj].updates || []), { n: U.n, full: U.full, from: U.from, at: U.at, got: new Date().toISOString(), ...o.result }].slice(-30);
      }
      S.project = proj; persist();
    }
    if (o.sure && proj) await o.sure(meta, proj); if (o.ret) for (const k of ['result', 'drwSaid', 'tplSaid', 'cefSaid', 'splSaid', 'fresh']) if (o[k] !== undefined) o.ret[k] = o[k];
    if (o.quiet) return proj;
    renderPoles(); fitProject(); busy(false);
    toast(o.said ? openedSay(mode, proj, o.said) : `“${proj}” ${mode === 'replace' ? 'replaced' : 'opened'}: ${meta.points.length} records`, 6500, `Project ${openedLog(mode)}: ${meta.points.length} records`);
    return proj;
  }

  /* (beta 7.61, G: "Take its CEF plans only", approved by the owner (MarkT, 17 Dec 2026): the CEF is a separate part of the plan) One person draws
     the CEF plans, another does the survey and the splicing: a shared project could only be taken whole (Replace or Keep both), so one of them
     lost work or there were two copies. The CEF plans can now be taken alone, whole: meta.cef becomes the file's (its plans and its deletions,
     with their photos, as a file's project takes them: cefTake), and the CEF template its plans were printed on (by its hash); nothing else of
     the file is taken, and nothing is put together (no CEF plan of this phone stays unless it is in the file). The survey records, the route,
     the photos, the Drawing and meta.splice2 stay as they are. The splicing points at the CEF's own parts by its plan's id (cefodf-, cefug-,
     cefclo-<plan>): a plan with the same id keeps its answers; a new plan's site has its answers carried onto its UG cable when the page opens
     (pipe.js cefCarry, as when a site first gains a CEF plan); a plan gone takes its closure and UG cable with it (the RUN ends at the site's
     ODF again). The sites of plans that are new, changed or gone are kept (meta.cefSwap) and the splicing page says to check them, until
     Checked. Fibers an export locked are in meta.splice2: still locked. Then group D's copy puts the sites' ODF records as the new plans say. */
  /** The CEF plans of a file alone, whole, into the project of that name here (o: restoreMeta's; o.said: what the file holds). Returns the project. */
  async function cefOnly(z, meta, pre, o) {
    const proj = meta.project || (meta.points[0] && meta.points[0].project) || '';
    if (!proj || !allProjects().includes(proj) || !S.meta || !S.meta[proj]) throw new Error(`“${proj}” is not on this ${DEV}: open the whole project`);
    if (isAcc(proj)) throw new Error('An acceptance project has no CEF plans to take');
    const fm = meta.meta || {}, was = cefPlans(proj), wasPids = cefPids(proj);
    S.meta[proj] = { ...pmeta(proj), cef: { plans: [], gone: {} } }; // (none of this phone's kept: the file's, whole)
    const t = {}; await cefTake(z, pre, proj, fm, t);
    await cefSweep(wasPids, ''); // (the photos of this phone's plans that no plan uses now)
    await cefTplOnly(z, pre, proj, meta.tpl, (o.said && !o.said.backup && o.said.who) || o.who || '');
    const now = cefPlans(proj), flags = cefSwapFlags(proj, was, now), m = pmeta(proj);
    if (flags.length && (m.splice2 || m.splice)) { const old = ((m.cefSwap && m.cefSwap.sites) || []).filter((x) => !flags.some((y) => y.plan === x.plan));
      S.meta[proj] = { ...m, cefSwap: { at: new Date().toISOString(), from: String((o.said && !o.said.backup ? o.said.first : '') || '').slice(0, 40), sites: [...old, ...flags] } }; }
    S.project = proj; persist();
    try { await cefOdfSync(proj); } catch (e) { LOG.warn('cef.only.odf', errInfo(e)); } // (group D: the sites' ODF records as the new plans say)
    LOG.info('cef.only', { plans: now.length, was: was.length, check: flags.length });
    if (o.quiet) return proj;
    renderPoles(); fitProject(); renderProjects(); busy(false);
    toast(o.said ? cefOnlySay(o.said) : `CEF plans taken: ${now.length}. Survey and splicing kept.`, 6500, `Project CEF plans taken: ${now.length}`);
    return proj;
  }
  /** The plans whose site the splicing should check after the swap: [{ plan, pin, how: 'new' | 'changed' | 'gone' }]. */
  function cefSwapFlags(proj, was, now) {
    const out = [], by = new Map(was.map((p) => [p.id, p])), ids = new Set(now.map((p) => p.id)), same = (a, b) => { try { return JSON.stringify(a.sk) === JSON.stringify(b.sk) && a.pin === b.pin; } catch (e) { return false; } };
    now.forEach((p) => { const q = by.get(p.id); if (!q) out.push({ plan: p.id, pin: p.pin || '', label: cefLabel(p), how: 'new' }); else if (!same(p, q)) out.push({ plan: p.id, pin: p.pin || '', label: cefLabel(p), how: 'changed' }); });
    was.forEach((q) => { if (!ids.has(q.id)) out.push({ plan: q.id, pin: q.pin || '', label: cefLabel(q), how: 'gone' }); });
    return out;
  }
  const CEF_SWAP_HOW = { new: 'a new CEF plan: its fibers were carried onto the CEF\'s UG cable', changed: 'its CEF plan changed', gone: 'its CEF plan was removed: its riser closure and UG cable are gone' };
  /** The splicing page's line after CEF plans were taken alone ('' : nothing to check). */
  function cefSwapText(name) {
    const W = pmeta(name).cefSwap; if (!W || !Array.isArray(W.sites) || !W.sites.length) return '';
    const L = W.sites.map((x) => { const s = x.pin ? points.find((p) => String(p.id) === String(x.pin) && p.project === name) : null; return `${(s && siteNameOf(name, s)) || x.label || 'a site'} (${CEF_SWAP_HOW[x.how] || 'its CEF plan changed'})`; });
    return `CEF plans taken from ${W.from ? `${W.from}'s file` : 'a file'}: check the splicing at ${andList(L)}.`;
  }
  /** Only the CEF template the file's CEF plans were printed on (by its hash), as tplTake takes it with a whole project: this project's plan template and logo as they are. */
  async function cefTplOnly(z, pre, proj, T, who) {
    if (!S.meta || !S.meta[proj]) return false; const m = { ...S.meta[proj] }; delete m.cefTplUse; let took = false;
    try { const u = await cefTplIn(z, pre, T, who); if (u) { m.cefTplUse = u; took = !u.generic; } } catch (e) { LOG.warn('tpl.share.take', errInfo(e)); }
    S.meta[proj] = m; persist(); await tplSweep(); return took;
  }

