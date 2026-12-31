  $('addTaskTiles').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || !atS) return; const k = b.dataset.k; atS.kind = k; atS.err = ''; const F = atFroms(atS.fid, k); atS.from = (F.find((x) => x.ok) || {}).n || ''; atRender(); });
  $('addTaskFrom').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || b.disabled || !atS) return; atS.from = b.dataset.v || ''; atS.err = ''; atRender(); });
  $('addTaskWho').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || !atS) return; atS.who = b.dataset.v || ''; atRender(); });
  $('addTaskGo').addEventListener('click', () => guard(atAdd, 'Task not added'));
  ['addTaskX', 'addTaskCancel', 'addTaskScrim'].forEach((id) => $(id).addEventListener('click', atClose));
  $('addTask').addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); atClose(); } });
  pfAddHook = (id) => atOpen(id);
  /* (beta 7.66, B10) Share the project / Share this task (#shareProj): What (the project's tasks, every one ticked; untick any), With (the team's field
     partners for a coordinator with the team mailbox; a coworker; as a file), Share. A field partner gets each ticked task through the team mailbox
     (mbxSendTask, one task at a time, as Send does), after today's checks (KMZ export allowed, signal, a coordinator, the partner still in the team).
     A coworker, or a file, gets one file with every ticked task (bundleZip, as Share several projects makes it); the phone that opens it files
     them in one project folder by their details (B5.2). */
  let shS = null;
  const shEsc = (x) => C.xmlEsc(String(x == null ? '' : x));
  const shLabel = (n) => pfTaskLabel(n, !!(pmeta(n).folder && pfAutoF(pmeta(n).folder)));
  let shFake = null; // (tests, no mailbox server: { partners, sent }: the team's field partners as given, and each send recorded instead of made)
  const shPartners = () => (shFake ? shFake.partners : mbxOn() && tmRole() === 'Coordinator' ? tmPartners() : []);
  const shSend = (n, to) => (shFake ? (shFake.sent.push([n, to.slice()]), Promise.resolve({ done: to.slice(), bad: [], stopped: false })) : mbxSendTask(n, to, ''));
  function shRender() {
    const A = shS; if (!A) return;
    const L = A.tasks.filter((n) => allProjects().includes(n)), what = L.filter((n) => A.what.has(n)), P = shPartners();
    $('shareT').textContent = A.one ? `Share “${shLabel(A.one)}”` : 'Share the project';
    $('shareFold').textContent = A.fid ? PF.pathText(pfList(), A.fid) : '';
    $('shareFold').hidden = !A.fid;
    $('shareWhat').innerHTML = L.map((n) => `<button type="button" class="chip" data-n="${shEsc(n)}" aria-pressed="${A.what.has(n)}" title="${shEsc(n)}">${shEsc(shLabel(n))}</button>`).join('');
    $('shareWith').innerHTML = [...P.map((m) => `<button type="button" class="chip" data-v="${shEsc(m.email)}" aria-pressed="${A.to.has(m.email)}" title="Field partner: gets each ticked task through the team mailbox">${shEsc(m.name || tmNameOf(m.email) || m.email)}</button>`),
      `<button type="button" class="chip" data-v="cowork" aria-pressed="${A.to.has('cowork')}" title="A colleague of your company: one file with every ticked task">Coworker</button>`,
      `<button type="button" class="chip" data-v="file" aria-pressed="${A.to.has('file')}" title="One file with every ticked task, to save or send as you choose">As a file</button>`].join('');
    const fp = [...A.to].filter((e) => e !== 'cowork' && e !== 'file'), one = A.to.has('cowork') || A.to.has('file'), k = what.length, tk = pfPl(k, 'task');
    $('shareHint').textContent = !fp.length && !one
      ? `${P.length ? 'A field partner gets each ticked task through the team mailbox; a' : 'A'} coworker, or a file, gets one file with every ticked task.`
      : [fp.length && `${fp.map((e) => tmFirst(e)).join(' and ')} ${fp.length === 1 ? 'gets' : 'get'} ${k === 1 ? 'it' : `the ${tk}`} through the team mailbox, one task at a time.`,
        one && `One file with ${k === 1 ? 'it' : `the ${tk}`}${A.to.has('cowork') ? ', for your coworker' : ''}.`].filter(Boolean).join(' ');
    $('shareWErr').hidden = !(A.err === 'what' && !k); $('shareTErr').hidden = !(A.err === 'to' && !A.to.size);
    $('shareGo').textContent = k ? `Share ${tk}` : 'Share';
  }
  function shOpen(tasks, one) {
    pfMenuClose(); ppMenuClose(); pfInfoClose(); atClose();
    const L = (tasks || []).filter((n) => allProjects().includes(n)); if (!L.length) return;
    if (!permGate('kmz', 'share')) return; // (as Share and the team mailbox: KMZ export)
    const f0 = pmeta(L[0]).folder || '';
    shS = { tasks: L, what: new Set(L), to: new Set(), one: one || '', fid: f0 && pfAutoF(f0) ? f0 : '', err: '' };
    shRender(); $('shareProj').hidden = false; $('shareScrim').hidden = false;
    const b = $('shareWith').querySelector('button'); if (b) b.focus({ preventScroll: true });
  }
  function shClose() { if ($('shareProj').hidden) return false; $('shareProj').hidden = true; $('shareScrim').hidden = true; shS = null; return true; }
  async function shGo() {
    const A = shS; if (!A) return;
    const what = A.tasks.filter((n) => A.what.has(n) && allProjects().includes(n));
    if (!what.length) { A.err = 'what'; shRender(); return; }
    if (!A.to.size) { A.err = 'to'; shRender(); return; }
    const fp = [...A.to].filter((e) => e !== 'cowork' && e !== 'file'), one = A.to.has('cowork') || A.to.has('file');
    if (!permOk('kmz')) { toast(`Not shared: ${permAsk('kmz')}.`, 7000); return; }
    if (fp.length) { // (the team mailbox: today's checks first; nothing is sent when one says no)
      if (navigator.onLine === false) { toast('No internet: the team mailbox needs signal. Share as a file, or try again with signal.', 7000); return; }
      if (!shFake && (tmRole() !== 'Coordinator' || !mbxOn())) { toast('Only a coordinator with the team mailbox sends tasks to field partners.', 6000); return; }
      const gone = fp.filter((e) => !shPartners().some((m) => m.email === e)); if (gone.length) { gone.forEach((e) => A.to.delete(e)); shRender(); toast('That field partner is no longer in your team.', 5000); return; }
    }
    if (one && !profileOk()) { toast('Enter your details first (Settings → You)'); return; }
    const fid = A.fid; shClose();
    LOG.info('pfold.share', { tasks: what.length, partners: fp.length, file: one, cowork: A.to.has('cowork') });
    if (fp.length) {
      const done = new Set(), bad = []; let k = 0;
      for (const n of what) {
        const r = await shSend(n, fp);
        if (r.stopped) { toast(`Stopped: ${k ? `${pfPl(k, 'task')} sent, ` : ''}the rest not sent.`, 6000); break; }
        if (r.done.length) k++; r.done.forEach((e) => done.add(e)); bad.push(...r.bad.map(([e, why]) => [n, e, why]));
      }
      if (k || bad.length) toast(bad.length ? `${k ? `${pfPl(k, 'task')} sent to ${[...done].map((e) => tmFirst(e)).join(' and ')}; ` : ''}not sent: ${shLabel(bad[0][0])} to ${tmFirst(bad[0][1])} (${bad[0][2]}).` : `${pfPl(k, 'task')} sent to ${[...done].map((e) => tmFirst(e)).join(' and ')}.`, 7000);
      if (!$('projects').hidden) renderProjects();
    }
    if (one) {
      const blob = await bundleZip(what); busy(false);
      const base = what.length === 1 ? what[0] : (fid && (pfList().find((x) => x.id === fid) || {}).name) || 'project';
      LOG.info('bundle.share', { projects: what.length, mb: +(blob.size / 1048576).toFixed(1), how: 'pfold' });
      await shareFile(blob, `G-eSAA_${String(base).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60)}${what.length > 1 ? `_${what.length}_tasks` : ''}_${todayIso()}.zip`, 'application/zip');
    }
  }
  $('shareWhat').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-n]'); if (!b || !shS) return; const n = b.dataset.n; if (shS.what.has(n)) shS.what.delete(n); else shS.what.add(n); shRender(); });
  $('shareWith').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-v]'); if (!b || !shS) return; const v = b.dataset.v; if (shS.to.has(v)) shS.to.delete(v); else shS.to.add(v); shRender(); });
  $('shareGo').addEventListener('click', () => guard(shGo, 'Not shared'));
  ['shareX', 'shareCancel', 'shareScrim'].forEach((id) => $(id).addEventListener('click', shClose));
  $('shareProj').addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); shClose(); } });
  pfShareHook = (tasks, one) => shOpen(tasks, one);
  pfShareFake = (o) => { if (o !== 'read') shFake = o ? { partners: o.partners || [], sent: [] } : null; return shFake ? shFake.sent.map((x) => [x[0], x[1].slice()]) : null; };
  /** (B6.1, B9) A task's next-task items in its menu: an As-Plan starts its As-Built (and sends it); a PAT its Defects; a cleanup its FAT; an
      As-Built its PAT. Only inside a project folder. */
  pfNextHook = (name) => {
    const fid = PF.folderOf(pfList(), S.meta || {}, name); if (!fid || !pfAutoOn()) return [];
    const kind = PF.taskKind(pmeta(name)), m = pmeta(name), R = [];
    if (kind === 'As-plan' && points.some((p) => p.project === name)) {
      R.push({ t: 'Start As-Built from this', do: () => atOpen(fid, { kind: 'As-built', from: name }) });
      if (atWhoOn('As-built')) R.push({ t: 'Start As-Built and send…', do: () => atOpen(fid, { kind: 'As-built', from: name, who: true }) });
    }
    if (kind === 'As-built') R.push({ t: 'Add a PAT', do: () => atOpen(fid, { kind: 'PAT' }) });
    if (kind === 'PAT' && m.completedAt && !m.noDefects) R.push({ t: 'Start Defects from this', do: () => atOpen(fid, { kind: 'Cleanup', from: name }) });
    if (kind === 'Cleanup' && m.completedAt) R.push({ t: 'Start FAT from this', do: () => atOpen(fid, { kind: 'FAT', from: name }) });
    return R;
  };

  /* ---- v2.19: opening a shared file: Projects → Open shared projects, Android "Open with G-eSAA" / Share to G-eSAA, or Share to the
     installed web app. What the file is decides what happens: a PAT starts the defect cleanup (or the FAT), a cleanup the FAT; any
     of them, a FAT or a backup can also be opened as it is (restored into its project). */
  let sharedWaiting = null;
  /** v2.21: a file shared while a record, the camera or a save is open waits until the record is saved or closed (closing them
      to open the file would lose the work). */
  const sharedBlocked = () => editorSaving || !!ed || ['editor', 'camera', 'boxer'].some((x) => stack.includes(x));
  function sharedDefer(f) {
    if (!sharedBlocked()) return false;
    sharedWaiting = f; LOG.info('shared.wait');
    toast('Save or close this record first: the shared file opens after', 6000);
    return true;
  }
  function sharedResume() {
    if (!sharedWaiting || !profileOk() || sharedBlocked()) return;
    const f = sharedWaiting; sharedWaiting = null; openSharedFile(f);
  }
  $('openShared').addEventListener('click', () => { $('sharedInput').value = ''; $('sharedInput').click(); });
  /* v2.26: the sample project (sample/G-eSAA_sample.zip, a short survey with no personal data): added once on a new phone,
     so a first user can try the screens, exports and the tutorial; it can be deleted any time and added again from Projects. */
  async function addSample(open) {
    try {
      const r = await fetch('sample/G-eSAA_sample.zip', { cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const z = await zipReader(await r.blob());
      const b = JSON.parse(new TextDecoder().decode(await z.get('bundle.json')));
      const keep = S.project; let name = '';
      for (const p of b.projects || []) {
        const raw = await z.get(p.file); if (!raw) continue;
        const meta = JSON.parse(new TextDecoder().decode(raw)); meta.meta = { ...(meta.meta || {}), sample: true };
        const nm0 = meta.project || (meta.points && meta.points[0] && meta.points[0].project) || '', had = nm0 && (allProjects().includes(nm0) || (S.meta && S.meta[nm0]));
        name = await restoreMeta(z, meta, '', { quiet: true, mode: !had ? 'new' : pmeta(nm0).sample ? 'replace' : 'both', who: 'the sample' }) || name; // ((beta 7.57, no merge) the sample again: in place of the sample that is here; never put together with, or in place of, a project of yours of that name)
      }
      busy(false);
      S.project = open && name ? name : keep; persist();
      renderPoles(); if (open) fitProject();
      if (!$('projects').hidden) renderProjects();
      LOG.info('sample.added', { project: name, open: !!open });
      return name;
    } catch (e) { busy(false); LOG.warn('sample.fail', errInfo(e)); return ''; }
  }
  $('addSampleBtn').addEventListener('click', () => guard(async () => {
    const n = await addSample(true);
    toast(n ? `Sample project added: “${n}” (try the Tutorial on it; delete it any time)` : 'The sample project could not be loaded: open G-eSAA with internet once.', 5000);
  }, 'Sample not added'));
  $('sharedInput').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; // cleared: the same file can be chosen again
    // v2.41: only the files G-eSAA makes for sharing: projects or a backup (.zip), a PAT / cleanup / FAT KMZ (.kmz)
    if (f.name && !/\.(zip|kmz)$/i.test(f.name)) { toast(`“${String(f.name).slice(0, 60)}” is not a G-eSAA file. Open shared projects takes the .zip (projects, backup) and .kmz (PAT, cleanup) files that G-eSAA makes.`, 7000); return; }
    openSharedFile(f); });
  function openSharedFile(f) { return guard(() => (f && f.gesaaOpened && kmzForLayers(f) ? openedKmz(f) : openShared(f)), 'File not opened'); }
  /* ---- (beta 7.85) a KMZ opened with the app: Import of Map Layers, every time, by itself ---- */
  const kmzForLayers = (f) => /\.(kmz|kml)$/i.test(f.name || '') && deskOn() && !!(window.GeGlobe && window.GeGlobe.openFile); // (Map Layers is on a computer; a phone and a tablet open the file as before)
  /** Imported, and shown on the map. One that G-eSAA made as work (a PAT, a defect cleanup, a project) is imported too, and then offered as the work it is. */
  async function openedKmz(f) {
    if (sharedDefer(f)) return; while (OPENED.busy) await new Promise((r) => setTimeout(r, 300)); // (two opened together: one after the other)
    OPENED.busy = true; let ok = false; try { await closeAll(); LOG.info('kmz.opened', { mb: +((f.size || 0) / 1048576).toFixed(1) }); ok = await window.GeGlobe.openFile(f); } finally { OPENED.busy = false; } if (!ok) return;
    let z = null; try { z = await zipReader(f); } catch (e) { return; } if (!['bundle.json', 'points.json', 'polecam/points.json'].some((n) => z.has(n))) return;
    if (await ask('Open it as work too?', `“${String(f.name).slice(0, 80)}” is in Map Layers now. G-eSAA made this file as work (a project, a PAT or a defect cleanup): you can open that too.`, [{ label: 'Not now', value: false }, { label: 'Open the work', value: true, primary: true }])) await openShared(f);
  }
  async function openShared(f) {
    if (!f) return;
    if (!profileOk()) { sharedWaiting = f; if ($('profile').hidden) openProfile(true); toast('Enter your details first: the file opens after Save', 5000); return; }
    if (sharedDefer(f)) return;
    if (f.name && !/\.(zip|kmz)$/i.test(f.name)) { toast(`“${String(f.name).slice(0, 60)}” is not a G-eSAA file. G-eSAA opens the .zip (projects, backup) and .kmz (PAT, cleanup) files it makes${/\.pmtiles$/i.test(f.name) ? '; a map pack goes in Settings → Offline maps' : ''}.`, 7000); return; } // v2.42.4: every way in (it was checked on the file picker only)
    LOG.info('shared.open', { ext: (/\.[A-Za-z0-9]+$/.exec(f.name || '') || [''])[0], mb: +((f.size || 0) / 1048576).toFixed(1) }); // v2.42.4: not its name (a bundle's name has its sender's name)
    busy('Reading file…');
    let meta, z;
    let rp = null;
    try { z = await zipReader(f); if (!z.has('bundle.json')) { rp = await readPackage(z); meta = rp.meta; } } finally { busy(false); }
    if (!meta) { await openBundle(z, f); return; }
    if (await fileLocked(meta.exportedBy)) return; // ((beta 7.57, version lock) a file made with a newer G-eSAA: update first)
    if (!(await unsealedOk(f, rp))) return; // v2.21: several projects from a colleague
    const fm = meta.meta || {}, kind = fm.mode === 'acceptance' ? fm.stage || 'PAT' : 'survey', n = meta.points.length;
    const what = `“${meta.project || f.name}”: ${kind === 'survey' ? 'a survey' : `a ${STAGE_NAME[kind]}`} with ${n} record${n === 1 ? '' : 's'}${fm.site && fm.site !== meta.project ? ` · ${fm.site}` : ''}.`;
    const nodef = kind === 'PAT' && !!fm.noDefects; // v2.23: a PAT with no defects is also the FAT: nothing to start from it
    // v2.23: the FAT starts only from a COMPLETED defect cleanup (the contractor's fixes), never straight from the PAT
    const clDone = kind === 'Cleanup' && !!fm.completedAt;
    const btns = nodef ? [{ label: 'Open the PAT', value: 'open', primary: true }]
      : kind === 'PAT' ? [{ label: 'Start the defect cleanup', value: 'Cleanup', primary: true }, { label: 'Open the PAT itself', value: 'open' }]
      : kind === 'Cleanup' ? (clDone ? [{ label: 'Start the FAT', value: 'FAT', primary: true }, { label: 'Open the cleanup itself', value: 'open' }] : [{ label: 'Open the cleanup itself', value: 'open', primary: true }])
        : [{ label: kind === 'FAT' ? 'Open the FAT' : 'Open the survey', value: 'open', primary: true }];
    // ((beta 7.57, no merge) one way to open it (a survey, a FAT, a PAT with no defects, a cleanup not completed): asked once, with what the file holds (restoreZip)
    const note = nodef ? 'No deficiencies were found: the PAT and the FAT are done, so there is no defect cleanup or FAT to start. It opens as it is.' : kind === 'Cleanup' && !clDone ? 'The defect cleanup is not completed yet, so the FAT cannot start from it: the contractor marks the cleanup complete and shares it again. You can open it to view it.' : '';
    const pick = btns.length === 1 ? 'open' : await ask('Open the shared file', `${what}\n\n${kind === 'PAT' ? 'Start the defect cleanup: the PAT\'s items open on the map, with the site and vendor of the file. Or open the PAT itself to view it.'
      : `The defect cleanup was completed${fm.completedAt ? ` on ${longDate(fm.completedAt)}` : ''}. Start the FAT: each fix opens on the map to be checked on site. Or open the cleanup itself to view it.`}`, [{ label: 'Cancel', value: '' }, ...btns]);
    if (!pick || sharedDefer(f)) return;
    if (pick === 'open') {
      if (!(await restoreZip(f, { note }))) return; // (cancelled: nothing changed)
      await closeAll(); fitProject();
      return;
    }
    // v2.23: the defect cleanup / FAT starts at once with the file's project data (site, vendor, form details, who recorded
    // the PAT) and the map opens on its items; no New project form
    const fromName = fm.fromPat || meta.project;
    const have = allProjects().find((x) => { const mx = pmeta(x); return mx.mode === 'acceptance' && mx.stage === pick && mx.fromPat === fromName && (pick === 'Cleanup' || mx.fromStage === kind); });
    if (have) {
      const c = await ask(`${pick === 'FAT' ? 'FAT' : 'Defect cleanup'} already on this ${DEV}`, `“${have}” was started from this ${STAGE_NAME[kind]} before. Open it, or start a new one?`,
        [{ label: 'Cancel', value: '' }, { label: 'Open it', value: 'have', primary: true }, { label: 'Start a new one', value: 'new' }]);
      if (!c) return;
      if (c === 'have') { if (!$('newProj').hidden || !$('projects').hidden) await closeAll(); S.project = have; persist(); renderPoles(); fitProject(); toast(`Now working on: ${have}`); return; }
    }
    const name = await importStageFile(f, pick);
    if (!name) return;
    await closeAll(); fitProject();
    setTimeout(() => { const t = nextTarget(); if (t && !stack.length) openVisit(t.r.id, true); }, 700); // the first item to fix / check
  }
  /* the installed web app: a file shared to it (Android share sheet) waits in the offline cache; a file opened with it (computer) */
  async function sharedFromCache() {
    if (!/[?&]shared=1/.test(location.search) || !('caches' in window)) return;
    history.replaceState(null, '', location.pathname + location.hash);
    try {
      const c = await caches.open(`${STORE0}-share`), r = await c.match('shared-file'); if (!r) { toast('The shared file did not arrive. Open it from Projects → Open shared projects.', 6000); return; }
      await c.delete('shared-file');
      const b = await r.blob(), nm = decodeURIComponent(r.headers.get('x-name') || 'shared.kmz');
      openedWith(new File([b], nm, { type: b.type || '' }));
    } catch (e) { LOG.warn('shared.cache.fail', errInfo(e)); }
  }
  /* the Android app: "Open with G-eSAA" or Share → G-eSAA (the app copies the file and hands over where it is) */
  async function sharedFromNative(e) {
    if (!e) return;
    if (!e.uri) { if (e.error) toast(`Could not open the shared file (${e.error}). Open it from Projects → Open shared projects.`, 6000); return; }
    try {
      const r = await fetch(window.Capacitor.convertFileSrc(e.uri)); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = await r.blob();
      openedWith(new File([b], e.name || 'shared.kmz', { type: e.mime || b.type || '' }));
    } catch (err) { LOG.warn('shared.native.fail', errInfo(err)); toast(`Could not open the shared file (${err.message || err}). Open it from Projects → Open shared projects.`, 6000); }
  }
  /* v2.26: a G-eSAA link (invite, join, move) opened in an Android browser: offer to open it in the G-eSAA app (the APK keeps
     its own details and projects, apart from the browser). The app gets it as gesaa://open?h=… (Android intent). */
  const linkHashNow = () => [pendingJoin ? `#join=${pendingJoin}` : '', pendingKey ? `&${pendingKey}` : '', pendingJq ? `&jq=${pendingJq}` : '', pendingMv ? `&mv=${pendingMv}` : '', pendingShort ? `&${pendingShort}` : '', pendingTail()].join('');
  async function linkToApp() {
    if (NATIVE || !/Android/i.test(navigator.userAgent || '') || /[?&]web=1/.test(location.search) || S.linkWeb) return false;
    if (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) return false; // the installed web app
    const h = linkHashNow(); if (!h) return false;
    const pick = await ask('Open in the G-eSAA app?', `This is a G-eSAA link. If the G-eSAA app is installed on this ${DEV}, open it there: your details, company and projects are kept in the app. Otherwise continue here in the browser.`,
      [{ label: 'Continue in this browser', value: 'web' }, { label: 'Open in the G-eSAA app', value: 'app', primary: true }]);
    if (pick !== 'app') { S.linkWeb = true; persist(); return false; }
    const back = `${location.origin}${location.pathname}?web=1${h.startsWith('#') ? h : `#${h.slice(1)}`}`;
    LOG.info('link.toApp', { kind: pendingKey || /^i/.test(pendingShort || '') ? 'invite' : pendingMv || /^m/.test(pendingShort || '') ? 'move' : 'join' });
    const beta = BETA || /[#&]b=1(?=[&#]|$)/.test(H0); // v2.43: a link made in G-eSAA Beta (…&b=1) opens G-eSAA Beta
    location.href = `intent://open?h=${encodeURIComponent(h)}#Intent;scheme=${beta ? 'gesaa-beta' : 'gesaa'};package=com.marktamse.polecam${beta ? '.beta' : ''};S.browser_fallback_url=${encodeURIComponent(back)};end`;
    return true;
  }
  /** The APK opened by a G-eSAA link (gesaa://open?h=…): the invite, join or move code inside it. */
  function linkFromNative(e) {
    let h = '';
    try { const u = String((e && e.url) || ''); h = decodeURIComponent((/[?&]h=([^&#]*)/.exec(u) || [])[1] || ''); } catch (err) { h = ''; }
    LOG.info('link.native', { ok: !!h });
    if (h && /[#&](join|ck|ci|jq|mv|j|i|m)=/.test(h)) loadOrg().then(() => handleInvite(h, true)); else if (e && e.url) toast('That link could not be read: paste it in Settings → Scan invite QR / Paste invite link.', 6000);
  }
  function sharedListen() {
    sharedFromCache();
    OPENED.go = openSharedFile; if (OPENED.f) { const f = OPENED.f; OPENED.f = null; openSharedFile(f); } // (a file opened with the installed app: OPENED, at the top)
    if (NATIVE && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable('SharedFile')) {
      const pl = nativePlugin('SharedFile');
      if (pl.proxy) Promise.resolve(pl.proxy.addListener('sharedFile', sharedFromNative)).catch((e) => LOG.warn('shared.listen.fail', errInfo(e)));
      if (pl.proxy) Promise.resolve(pl.proxy.addListener('sharedLink', linkFromNative)).catch((e) => LOG.warn('link.listen.fail', errInfo(e))); // v2.26
    }
  }

  /* ---- a PAT from another phone, for its FAT ---- */
  /** The handover file: the acceptance KMZ with the PoleCam data inside (PAT → defect cleanup → FAT). */
  async function sharePackage() {
    if (!permGate('kmz', 'handon')) return; // (beta 7.16, Permissions) the locked KMZ handed on: KMZ export
    if (!needPoints()) return;
    if (taskCat() === 'PAT' && !pmeta().completedAt) { // v2.42.5: an incomplete PAT is not shared (items added after it was shared never reached the cleanup)
      if (!(await ask('Complete the PAT first', 'The contractor starts the defect cleanup only from a completed PAT, so that it has every item. Complete and lock the PAT now, then share it?', [{ label: 'Cancel', value: false }, { label: 'Complete and share', value: true, primary: true }]))) return;
      if (patNoDefects()) { await completeNoDefects(); return; } // no defects: there is no cleanup to share it for
      const gaps = await completeGaps(); if (gaps.length) { await notReady(gaps); return; }
      LOG.info('pat.lock', { on: true, admin: isAdmin(), via: 'share' }); markComplete(true, 'tagged'); renderProjects(); renderPoles();
    }
    if (taskCat() === 'Cleanup' && !pmeta().completedAt && !(await ask('Cleanup not completed', 'The FAT starts only from a completed defect cleanup. Mark the cleanup complete first (Projects → Mark task complete), then share it. Share it anyway, to view only?',
      [{ label: 'Cancel', value: false, primary: true }, { label: 'Share anyway', value: true }]))) return; // v2.23
    if (!(await shareGate('share'))) return;
    const M = accModel(), blob = await buildAccKmz(M, true); busy(false);
    noteExport('sent');
    await shareFile(blob, `${accFileBase(M)}_share.kmz`, 'application/vnd.google-earth.kmz');
  }
  $('sendPat').addEventListener('click', () => guard(sharePackage));
  $('xShare').addEventListener('click', () => guard(sharePackage));
