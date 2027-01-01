  /* ================= app log screen ================= */
  const two = (n) => String(n).padStart(2, '0');
  const logTime = (t) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`; };
  const logLine = (x) => `${logTime(x.t)} ${{ i: 'I', w: 'W', e: 'E' }[x.l] || '?'} ${x.e}${x.d !== undefined ? ' ' + (typeof x.d === 'string' ? x.d : JSON.stringify(x.d)) : ''}`;
  async function logReport() {
    const info = { app: `${APP_NAME} ${VER_LABEL}`, apk: NATIVE, ua: navigator.userAgent, memoryGB: navigator.deviceMemory, cores: navigator.hardwareConcurrency,
      screen: `${screen.width}×${screen.height} @${devicePixelRatio}`, opfs: OPFS_OK, base: S.base, streetServer: streetSource().name, records: points.length, projects: allProjects().length,
      photoCheck: effectiveQuality(), heapMB: memMB(), list: S.team ? `v${S.team.rev}` : 'none' };
    try { const e = await withTimeout(navigator.storage.estimate(), 3000, 'slow'); info.storageUsedMB = Math.round((e.usage || 0) / 1048576); info.storageQuotaMB = Math.round((e.quota || 0) / 1048576); } catch (e) { /* ignore */ }
    for (const st of ['points', 'photos', 'tiles', 'packs']) { try { info[`count_${st}`] = await withTimeout(dbCount(st), 5000, 'slow'); } catch (e) { info[`count_${st}`] = `error: ${e.message}`; } }
    const lines = LOG.all().map(logLine);
    return `G-eSAA app log — ${logTime(Date.now())}\n${Object.entries(info).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${lines.join('\n')}\n`;
  }
  function renderLog() {
    const all = LOG.all(), errs = all.filter((x) => x.l === 'e').length, warns = all.filter((x) => x.l === 'w').length;
    $('logSummary').textContent = all.length ? `${all.length} entries since ${logTime(all[0].t).slice(0, 16)} · ${errs} error${errs === 1 ? '' : 's'} · ${warns} warning${warns === 1 ? '' : 's'}` : 'The log is empty.';
    $('logView').textContent = all.slice(-250).reverse().map(logLine).join('\n');
    $('logSub').textContent = errs ? `${errs} error${errs === 1 ? '' : 's'} logged — open to send` : 'Errors and timings, to send for support';
  }
  $('goLog').addEventListener('click', () => { LOG.flush(); renderLog(); openSheet('logSheet'); });
  $('logShare').addEventListener('click', () => guard(async () => {
    const text = await logReport(), name = `G-eSAA_log_${stamp8()}.txt`;
    await shareFile(new Blob([text], { type: 'text/plain' }), name, 'text/plain');
  }, 'Could not send the log'));
  $('logCopy').addEventListener('click', async () => {
    const text = await logReport();
    try { await navigator.clipboard.writeText(text); toast('Log copied'); } catch (e) { toast('Copy is blocked here: use Send log'); }
  });
  $('logClear').addEventListener('click', () => {
    const b = $('logClear');
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to clear'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Clear'; }, 3500); return; }
    delete b.dataset.armed; b.textContent = 'Clear'; LOG.clear(); LOG.mark('log.cleared'); renderLog();
  });
  /** A full photo save without the camera: makes a 12 MP picture, prepares it, writes and reads it back, then deletes it. */
  async function selfTest() {
    const out = { heapMB: memMB() };
    LOG.step('selftest', out); busy('Testing photo saving…');
    try {
      let t = Date.now();
      const cv = document.createElement('canvas'); cv.width = 4000; cv.height = 3000;
      const g = cv.getContext('2d');
      for (let i = 0; i < 1200; i++) { g.fillStyle = `hsl(${(i * 37) % 360},55%,${25 + (i * 7) % 50}%)`; g.fillRect((i * 331) % 4000, (i * 197) % 3000, 40 + (i % 9) * 30, 30 + (i % 7) * 25); }
      const big = await toBlob(cv, 0.92); cv.width = cv.height = 0;
      if (!big) throw new Error(`The ${DEV} could not make a test JPEG`);
      out.make = Date.now() - t; out.kb = Math.round(big.size / 1024);
      t = Date.now(); const { clean, thumb } = await makeStoredImages(big); out.prepare = Date.now() - t;
      t = Date.now(); await withTimeout(dbPut('photos', { id: '__selftest', clean, thumb }), STORE_MS, 'write timeout'); out.write = Date.now() - t;
      t = Date.now(); const back = await withTimeout(dbGet('photos', '__selftest'), STORE_MS, 'read timeout'); out.read = Date.now() - t;
      out.readOk = !!(back && back.clean && back.clean.size === clean.size);
      await dbDel('photos', '__selftest').catch(() => {});
      if (NATIVE) { t = Date.now(); await nativeWrite(big, 'selftest.jpg', 'CACHE'); out.fileWrite = Date.now() - t; nativeCall('Filesystem', 'deleteFile', { path: 'selftest.jpg', directory: 'CACHE' }).catch(() => {}); }
      out.heapAfterMB = memMB();
      LOG.info('selftest.done', out); LOG.done('selftest');
      return { ok: true, out };
    } catch (e) { LOG.error('selftest.fail', { ...out, ...errInfo(e) }); LOG.done('selftest'); return { ok: false, out, e }; } finally { busy(false); }
  }
  $('logTest').addEventListener('click', async () => {
    const r = await selfTest(), o = r.out, sec = (v) => (v == null ? '–' : `${(v / 1000).toFixed(1)} s`);
    $('logTestOut').hidden = false;
    $('logTestOut').textContent = r.ok
      ? `Save test OK: make 12 MP ${sec(o.make)} · prepare ${sec(o.prepare)} · write ${sec(o.write)} · read ${sec(o.read)}${o.fileWrite != null ? ` · file ${sec(o.fileWrite)}` : ''}${o.readOk ? '' : ' · READ BACK FAILED'}`
      : `Save test FAILED: ${(r.e && r.e.message) || r.e} (after: ${Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ')})`;
    renderLog();
  });
  /* background facts for the log: map tile results and long freezes of the screen */
  { let lastOk = 0, lastFail = 0;
    setInterval(() => { if (streetState.ok !== lastOk || streetState.failed !== lastFail) { LOG.info('tiles', { src: streetSource().id, ok: streetState.ok - lastOk, failed: streetState.failed - lastFail, queued: tileQueue.length, running: tileBusy }); lastOk = streetState.ok; lastFail = streetState.failed; } }, 60000); }
  try {
    let lastLong = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (e.duration > 700 && Date.now() - lastLong > 3000) { lastLong = Date.now(); LOG.info('freeze', { ms: Math.round(e.duration), heapMB: memMB() }); } }).observe({ entryTypes: ['longtask'] });
  } catch (e) { /* not supported */ }

  /* ================= start ================= */
  $('captureBtn').addEventListener('click', () => {
    if (!S.project) { toast('Create a project first: photos are taken inside a project', 4500); askNewProject(); return; }
    if (cefHooks.isCef && cefHooks.isCef()) { cefHooks.open(); return; } // v2.44: a CEF-Plan project: the plan opens (an accepted one: view-only)
    if (patClosed()) { toast('This PAT is complete and locked: nothing can be added. Fix its items in the defect cleanup or the FAT (Projects).', 6000); return; }
    { const lk = tmHooks.locked ? tmHooks.locked(null, 'capture') : ''; if (lk) { toast(lk, 6500); return; } } // v2.43 beta 2: a task the coordinator accepted (beta 3.4: fixes after Accept at a spot)
    if (visitStage() === 'Cleanup') { // the cleanup works on the PAT pins only: photos are taken from a pin's card
      const t = nextTarget();
      toast(t ? 'Open the pin, then tap “📷 Take the photo of the fix” on the item' : 'All items are fixed. Share the cleanup KMZ from Projects.', 4500);
      if (t) openVisit(t.r.id, true); return;
    }
    openCamera('new');
  });
