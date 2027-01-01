  /* ================= projects ================= */
  function allProjects() { return [...new Set(S.projects.concat(points.map((p) => p.project)))]; }
  /** The stage checklist of the current project: what is done, what comes next, and the button that gets there. */
  function workflowModel() {
    const m = pmeta(), pts = projPoints(), n = pts.length, ex = m.exports || {}, cat = taskCat();
    const last = pts.reduce((t, p) => (p.updated > t ? p.updated : t), '');
    const fresh = (kinds) => kinds.some((k) => ex[k] && ex[k] > last);
    const go = { cef: () => closeAll().then(() => cefHooks.open && cefHooks.open()), cefx: () => closeAll().then(() => cefHooks.open && cefHooks.open(null, { tab: 'export' })), capture: () => closeAll().then(() => $('captureBtn').click()), records: () => closeAll().then(() => $('listBtn').click()), export: () => closeAll().then(() => { exportPick = wfExportKey(); $('exportBtn').click(); }), /* beta 6.7 (UX step 3): As-Plan and As-Built the Plan drawing, Audit the Google Earth map, acceptance the Deficiency List */ backup: () => closeAll().then(() => { exportPick = 'doBackup'; $('exportBtn').click(); }),
      route: () => closeAll().then(() => { if (!routeMode) setRouteMode(true); }), form: () => { $('curMore').open = true; $('mSite').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('mSite').focus(); },
      fat: () => $('startFat').click(), share: () => guard(sharePackage), next: () => closeAll().then(() => { const t = nextTarget(); if (t) openVisit(t.r.id, true); else toast('No pin left to visit'); }) };
    const steps = [];
    if (cat === 'Survey' && svPurpose() === 'CEF-plan') { (cefHooks.steps ? cefHooks.steps() : []).forEach((x) => steps.push(x)); // v2.44
    } else if (cat === 'Survey') {
      const R = routeModel(), purpose = m.purpose || 'As-plan', np = pts.filter((p) => elemOf(p) === 'Pole').length, others = n - np;
      const npp = pts.filter((p) => elemOf(p) === 'Pole' && p.status === 'Proposed').length, nnew = pts.filter((p) => elemOf(p) === 'Pole' && p.status === 'New').length;
      steps.push({ t: 'Capture the poles', s: np ? `${np} pole${np === 1 ? '' : 's'} captured${npp ? ` · ${npp} proposed` : ''}${nnew ? ` · ${nnew} new` : ''}` : purpose === 'As-plan' ? 'Photo, ID scan, pin check for each pole; Proposed for a new pole (PP-0001)' : 'Photo, ID scan, pin check for each pole', done: np > 0, go: 'capture', label: 'Capture' });
      if (purpose === 'As-plan') {
        const g = asPlanParts(pts), tick = (v) => (v ? '✓' : '✗');
        steps.push({ t: 'Site, ODF / ODC and POI', s: `${tick(g.site)} site · ${tick(g.odf)} ODF / ODC · ${tick(g.poi)} POI (closure or handhole)${g.nap ? ` · ${g.nap} NAP` : ''} · needed to complete`, done: g.site && g.odf && g.poi, go: 'capture', label: 'Capture' });
      } else steps.push({ t: purpose === 'Audit' ? 'Audit the network elements' : 'Site, ODC / ODF, NAP and closures as built', s: others ? svCountText(pts) : purpose === 'Audit' ? 'Closures, NAP, ODF, handholes… with remarks on what you find' : 'Photo of the site, ODC / ODF, NAP and closures used in the build', done: others > 0, go: 'capture', label: 'Capture' });
      steps.push({ t: 'Link the route', s: !R.spans.length ? 'Tap the route button: link in capture order, then fix branches' : `${R.spans.length} span${R.spans.length === 1 ? '' : 's'} · ${R.long} over ${pol().maxSpan} m · ${R.off} not linked`, done: routePts().length > 1 && R.spans.length > 0 && R.off === 0 && !R.long, go: 'route', label: 'Route' });
      if (BOQ_PURPOSES.includes(purpose) && splHooks.steps) splHooks.steps(S.project).forEach((x) => { steps.push(x); go[x.go] = x.run; }); // (beta 7.69, navigation 1) the plans made from the route: each new site's CEF plan, the splicing details
      // beta 6.7 (UX step 3; critic): As-Plan and As-Built: the plan drawing (its template ZIP or One PDF: planAt; the simple DXF: dxf); Audit: the Google Earth map (or the DXF, the CSV)
      if (BOQ_PURPOSES.includes(purpose)) { const pl = (!!m.planAt && m.planAt > last) || fresh(['dxf']); steps.push({ t: 'Export the plan drawing', s: pl ? 'Plan drawing made after the last change' : 'Export → Plan drawing: AutoCAD files (ZIP) or One PDF to print', done: n > 0 && pl, go: 'export', label: 'Export' }); }
      else steps.push({ t: 'Export the Google Earth map', s: fresh(['kmz', 'dxf', 'csv']) ? 'KMZ / DXF / CSV made after the last change' : 'Export → Google Earth map (KMZ), the plan drawing or the pole list', done: n > 0 && fresh(['kmz', 'dxf', 'csv']), go: 'export', label: 'Export' });
      steps.push({ t: 'Back up the project', s: fresh(['backup']) ? `Backup made ${fmtTime(ex.backup)}` : 'Export → Backup of the project; keep the ZIP on Drive or a PC', done: n > 0 && fresh(['backup']), go: 'backup', label: 'Backup' });
    } else if (cat === 'PAT') {
      const items = pts.flatMap((p) => counting(p)), open = items.filter((d) => defStatusOf(d) === 'Open').length;
      const formOk = !!(m.site && m.contractor && (m.vendorRep || (S.user && S.user.name))); // the Globe representative is optional (v2.10)
      const handed = allProjects().some((x) => pmeta(x).fromPat === S.project) || !!ex.sent;
      steps.push({ t: 'Form details', s: formOk ? `${m.site} · ${m.contractor}` : 'Location, vendor, representatives, inspection date (printed on the form)', done: formOk, go: 'form', label: 'Fill in' });
      const none = n > 0 && !items.length; // v2.23: no defect found (site photo only)
      steps.push({ t: 'Record the defects', s: none ? 'No defects found · site photo taken' : n ? `${n} element${n === 1 ? '' : 's'} · ${items.length} deficienc${items.length === 1 ? 'y' : 'ies'} · ${open} open` : 'Photo each defect (not the pole or ODF); tag it N, D or MD — or No defects found', done: n > 0, go: 'capture', label: 'Capture' });
      steps.push({ t: 'Export the Deficiency List', s: fresh(['pdf', 'xlsx']) ? 'PDF / Excel made after the last change' : 'PDF (form + annexes) and Excel for signing and tracking', done: n > 0 && fresh(['pdf', 'xlsx']), go: 'export', label: 'Export' });
      if (none || m.noDefects) steps.push({ t: 'No defect cleanup or FAT needed', s: 'No deficiencies: the FAT is recorded as done with the PAT', done: true, go: 'export', label: 'Export' });
      else steps.push({ t: 'Share the PAT KMZ for the defect cleanup', s: handed ? (ex.sent ? `PAT KMZ shared ${fmtTime(ex.sent)}` : `FAT started on this ${DEV}`) : 'One KMZ with the defect pins and photos, for the defect cleanup and the FAT', done: handed, go: 'share', label: 'Share KMZ' });
    } else if (cat === 'Cleanup') {
      const items = pts.flatMap((p) => counting(p)), open = items.filter((d) => defStatusOf(d) === 'Open'), noPhoto = items.filter((d) => defDone(d) && !d.afterPid).length;
      steps.push({ t: 'Started from the PAT KMZ', s: `${m.fromPat || 'PAT'} · ${n} pin${n === 1 ? '' : 's'} · ${items.length} item${items.length === 1 ? '' : 's'}`, done: true, go: 'records', label: 'Records' });
      steps.push({ t: 'Fix each defect and photo it', s: items.length ? `${items.length - open.length} of ${items.length} fixed · ${open.length} open${noPhoto ? ` · ${noPhoto} without photo` : ''}` : 'No deficiencies to fix', done: items.length > 0 && !open.length, go: 'next', label: 'Next defect' });
      // v2.23: completed first: the FAT starts only from a completed cleanup
      steps.push({ t: 'Complete the cleanup', s: m.completedAt ? `Completed ${longDate(m.completedAt)}` : 'When every item is fixed: Mark task complete', done: !!m.completedAt, go: 'complete', label: 'Complete' });
      steps.push({ t: 'Share the cleanup KMZ for the FAT', s: fresh(['sent']) && m.completedAt ? `Shared ${fmtTime(ex.sent)}` : `One KMZ with the fixed items and photos, for the inspector (or start the FAT on this ${DEV})`, done: !!m.completedAt && (fresh(['sent']) || !!childOf(S.project, 'FAT')), go: 'share', label: 'Share KMZ' });
    } else {
      const items = pts.flatMap((p) => counting(p)), open = items.filter((d) => defStatusOf(d) === 'Open'), rect = items.filter((d) => defStatusOf(d) === 'Rectified'), ver = items.filter((d) => defStatusOf(d) === 'Verified');
      steps.push({ t: m.fromStage === 'Cleanup' ? 'Started from the cleanup KMZ' : 'Started from the PAT', s: m.fromPat ? `${m.fromPat} · ${n} element${n === 1 ? '' : 's'} · ${items.length} item${items.length === 1 ? '' : 's'}` : `Started empty · ${n} element${n === 1 ? '' : 's'}`, done: true, go: 'records', label: 'Records' });
      steps.push({ t: 'Contractor rectifies', s: items.length ? `${rect.length + ver.length} of ${items.length} rectified · ${open.length} open${open.some((d) => (d.reopened || []).length) ? ' (some rejected)' : ''}` : 'No deficiencies to rectify', done: items.length > 0 && !open.length, go: 'next', label: 'Next pin' });
      steps.push({ t: 'Check and accept each fix', s: items.length ? `${ver.length} verified · ${rect.length} awaiting verification` : '—', done: items.length > 0 && ver.length === items.length, go: 'next', label: 'Next pin' });
      steps.push({ t: 'Export the final Deficiency List', s: fresh(['pdf']) ? 'PDF made after the last change' : 'Deficiency List PDF with the verified photos, and the rectification report', done: n > 0 && fresh(['pdf']), go: 'export', label: 'Export' });
    }
    if (cat !== 'Cleanup') steps.push({ t: 'Complete the task', s: m.completedAt ? `Completed ${longDate(m.completedAt)}` : 'Completion report (PDF), or Mark task complete', done: !!m.completedAt, go: 'complete', label: 'Complete' });
    go.complete = () => closeAll().then(() => { exportPick = 'doCompletion'; $('exportBtn').click(); });
    const next = steps.find((x) => !x.done && !(x.later && m.completedAt)) || null; // ((beta 7.69) a completed task: a CEF plan or splicing details not made are not its next step)
    return { cat, steps, next, go };
  }
  async function closeAll() { if (SP.on) return splitMap(); while (stack.length) await closeSheet(); } // ((beta 7.82) side by side: the map is there)
  /** "1 site · 1 ODF · 2 NAP · 1 closure" for the survey points other than poles. */
  function svCountText(pts) {
    return SV_ELEMENTS.filter((el) => el !== 'Pole').map((el) => [el, pts.filter((p) => elemOf(p) === el).length]).filter(([, k]) => k)
      .map(([el, k]) => `${k} ${el === 'Site' ? `site${k === 1 ? '' : 's'}` : el === 'Closure' ? `closure${k === 1 ? '' : 's'}` : el === 'Handhole' ? `handhole${k === 1 ? '' : 's'}` : el === 'Manhole' ? `manhole${k === 1 ? '' : 's'}` : el === 'Service box' ? `service box${k === 1 ? '' : 'es'}` : el}`).join(' · ');
  }
  /** What an As-plan survey must have: a site, an ODF or ODC location, a POI (closure on a pole or handhole with a closure). */
  const asPlanParts = (pts) => ({ site: pts.some((p) => elemOf(p) === 'Site'), odf: pts.some((p) => ['ODF', 'ODC'].includes(elemOf(p))), poi: pts.some(isPoi), nap: pts.filter((p) => elemOf(p) === 'NAP').length });
  /** Why the current project may not be completed yet (As-plan surveys, v2.13); empty when it may. */
  async function completeGaps() {
    if (taskCat() === 'PAT') { // v2.16: the form is locked with the PAT, so it is filled in first
      const m = pmeta(), out = [];
      if (!m.site) out.push('the location (Projects → form details)');
      if (!m.contractor) out.push('the vendor / contractor (Projects → form details)');
      if (!(m.vendorRep || (S.user && S.user.name))) out.push('the vendor representative (Projects → form details)');
      return out;
    }
    if (isAcc() || svPurpose() !== 'As-plan') return [];
    const pts = projPoints(), g = asPlanParts(pts), poles = pts.filter((p) => elemOf(p) === 'Pole'), out = [];
    if (!poles.length) out.push('the poles, each existing one with a photo');
    let noPic = 0;
    // v2.36: a proposed pole placed on the map may have no photo (it is not there yet)
    for (const p of poles.filter((q) => !['Proposed', 'New'].includes(q.status))) { const ph = await dbGet('photos', p.id).catch(() => null); if (!ph || !(ph.clean || ph.thumb)) noPic++; }
    if (noPic) out.push(`a photo of ${noPic} pole${noPic === 1 ? '' : 's'}`);
    if (!g.site) out.push('the site (new or existing)');
    if (!g.odf) out.push('the ODF or ODC location');
    if (!g.poi) out.push('a POI: a closure on a pole, or a handhole with its closure ID');
    return out;
  }
  const notReady = (gaps) => (taskCat() === 'PAT'
    ? ask('Not ready to complete', `The PAT is locked when it is completed, so first fill in:\n• ${gaps.join('\n• ')}`, [{ label: 'OK', value: false, primary: true }])
    : ask('Not ready to complete', `An As-plan survey needs:\n• ${gaps.join('\n• ')}\n\nCapture ${gaps.length === 1 ? 'it' : 'them'}, then complete the task.`, [{ label: 'OK', value: false, primary: true }]));
  function renderWorkflow() {
    const W = workflowModel(), box = $('wfSteps'); box.innerHTML = '';
    W.steps.forEach((st, i) => {
      const row = document.createElement('div'); row.className = 'step' + (st.done ? ' done' : st === W.next ? ' now' : '');
      const nn = document.createElement('span'); nn.className = 'n'; nn.textContent = st.done ? '✓' : String(i + 1);
      const t = document.createElement('div'); t.className = 't';
      const b = document.createElement('b'); b.textContent = st.t; const s2 = document.createElement('span'); s2.textContent = st.s; t.append(b, s2);
      row.append(nn, t); box.appendChild(row);
    });
    const btn = $('wfNext'), pm = pmeta();
    if (pm.completedAt && ['PAT', 'Cleanup'].includes(W.cat)) { btn.hidden = true; return; } // v2.22: the next stage's buttons take over
    if (W.next) { btn.hidden = false; btn.textContent = `Next: ${W.next.t}`; btn.onclick = () => W.go[W.next.go](); }
    else { btn.hidden = false; btn.textContent = W.cat === 'Survey' ? 'All done — export again after changes' : 'All done'; btn.onclick = () => closeAll().then(() => $('exportBtn').click()); } // (beta 6.7, UX step 3: Export on the row used last)
  }
  const PURPOSE_LABEL = { 'CEF-plan': 'CEF-Plan', 'As-plan': 'As-Plan Creation', 'As-built': 'As-Built Creation', Audit: 'Audit', PAT: 'PAT', Cleanup: 'Defect Rectification', FAT: 'FAT' };
  const STAGE_LABEL = { survey: 'Survey', PAT: 'PAT', Cleanup: 'Defect Cleanup', FAT: 'FAT' };
  const projKind = (name) => { const pm = pmeta(name); return pm.mode === 'acceptance' ? pm.stage || 'PAT' : 'survey'; };
  function projSummary(name) {
    const pm = pmeta(name), k = projKind(name), pts = points.filter((p) => p.project === name), n = pts.length;
    if (k === 'survey') { const cs = cefHooks.summary ? cefHooks.summary(name) : null; if (cs && cs.whole) return cs.whole; // v2.44: a CEF-Plan project; an As-Plan's CEF plans
      const np = pts.filter((p) => elemOf(p) === 'Pole').length, no = n - np; return `${PURPOSE_LABEL[pm.purpose] || 'Survey'} · ${np} pole${np === 1 ? '' : 's'}${no ? ` · ${no} other` : ''}${cs && cs.tail ? cs.tail : ''}`; }
    const open = pts.reduce((t, p) => t + openCount(p), 0);
    return `${PURPOSE_LABEL[k]} · ${n} element${n === 1 ? '' : 's'} · ${open} open`;
  }
  /** The bar and the words of the steps done (drawn again too when the splicing's state is known). */
  function renderProg() {
    const W = S.project ? workflowModel() : null, done = W ? W.steps.filter((x) => x.done).length : 0, all = W ? W.steps.length : 0;
    $('tmBar').style.width = all ? `${Math.round((done / all) * 100)}%` : '0'; $('tmProgTxt').textContent = all ? `${S.tmSteps ? 'Hide' : 'Show'} steps` : ''; // ((beta 7.80, interface fix 26) no count to read: the bar says how far it is; the count is for screen readers)
    if (all) $('tmStepsBtn').setAttribute('aria-label', `${done} of ${all} steps done: ${S.tmSteps ? 'hide' : 'show'} the steps`); else $('tmStepsBtn').removeAttribute('aria-label');
    $('wfSteps').hidden = !S.tmSteps; $('tmStepsBtn').setAttribute('aria-expanded', String(!!S.tmSteps));
  }
  /** What the Mark task complete button's line says. */
  function renderDoneHint() {
    const m = pmeta(), acc = isAcc(), nrec = projPoints().length || (cefHooks.started ? cefHooks.started(S.project) : 0), W = S.project ? workflowModel() : null, left = W ? W.steps.filter((x) => !x.done && x.go !== 'complete').length : 0;
    $('doneBtn').classList.toggle('ready', !m.completedAt && !!nrec && !left);
    $('doneHint').textContent = m.completedAt ? '' : !nrec && cefHooks.isCef && cefHooks.isCef() ? 'Nothing on the plan yet: open the CEF plan and sketch the site before the task can be completed.' : !nrec ? `Nothing recorded yet: capture at least one ${acc ? 'element' : 'pole'} before the task can be completed.`
      : left ? `${left} step${left === 1 ? '' : 's'} still open; complete the task when it is finished.` : 'Every step is done: mark the task complete, or export the completion report.';
  }
  function renderProjects() {
    renderWorkflow(); renderBinRow(); // ((beta 7.59) Recently deleted · N)
    const m = pmeta(), acc = isAcc(), cat = taskCat(), nrec = projPoints().length || (cefHooks.started ? cefHooks.started(S.project) : 0); // (v2.44: a CEF-Plan project: what is on its plan)
    $('noProjHint').hidden = !!S.project; $('wfBox').hidden = !S.project;
    $('bulkShareBtn').hidden = !allProjects().length;
    $('addSampleBtn').hidden = allProjects().some((n) => pmeta(n).sample); // v2.26
    { const pb0 = $('projBadge').parentElement, sb = pb0.querySelector('.badge.sample'); if (sb) sb.remove(); if (S.project && pmeta().sample) { const b = document.createElement('span'); b.className = 'badge sample'; b.textContent = 'SAMPLE'; $('projBadge').after(b); } }
    $('curName').textContent = S.project ? projBeside(S.project) : ''; $('curName').title = S.project || ''; // ((beta 7.66, B4.3))
    { const ct = $('curTools'); ct.replaceWith(Object.assign(projTools(S.project, false), { id: 'curTools' })); $('curTools').hidden = !S.project; }
    $('curSub').textContent = [projSummary(S.project), m.site && m.site !== S.project ? m.site : '', m.contractor || ''].filter(Boolean).join(' · ');
    { const t = S.project && pfAutoOn() && PF.folderOf(pfList(), S.meta || {}, S.project) ? pfPhotoLine(S.project) : ''; $('curPh').textContent = t; $('curPh').hidden = !t; } // ((beta 7.66, B8.5)
    { const L = S.project ? taskInfo(S.project).last : ''; $('curLast').textContent = L ? `Last edit ${fmtTime(L)}` : ''; $('curLast').hidden = !L; } // v2.41
    { const st = $('tmState'); st.textContent = m.completedAt ? `${patClosed() ? '🔒 ' : '✓ '}Completed ${dateOnly(m.completedAt)}${m.noDefects ? ' · no defects, FAT done' : ''}` : nrec ? 'In progress' : 'Not started'; st.className = `tmstate${m.completedAt ? ' done' : nrec ? ' wip' : ''}`; }
    renderProg();
    renderTaskList();
    if (cefHooks.projects) cefHooks.projects(); // v2.44: the CEF plan of the open project, or of each of its site pins
    $('renameProject').value = S.project;
    $('purposeRow').hidden = acc || m.purpose === 'CEF-plan'; $('curPurpose').value = m.purpose || 'As-plan'; curNetRender(); renderRefInfo();
    $('curNotes').value = remarksOf(m); // ((beta 7.16, Fixes) the remarks, a text: never the Drawing's notes)
    { const sh = m.shares, up = (m.updates || []).slice(-4).reverse(), L = []; // v2.42.18: Share: the last one from this phone, the updates received
      if (sh && sh.n && !acc) L.push(`Shared by you: update ${sh.n}${sh.full ? ' (the whole project)' : ''} · ${fmtTime(sh.at)}`);
      up.forEach((x) => L.push(`Received: update ${x.n}${x.full ? ' (the whole project)' : ''} from ${x.from || 'a colleague'} · ${fmtTime(x.at)} · ${x.recs || 0} record${x.recs === 1 ? '' : 's'}${x.gone ? `, ${x.gone} deleted` : ''}${x.route ? `, ${routeSaid(x.route)}` : ''}${x.cef ? `, ${x.cef}` : ''}${x.spl ? `, ${x.spl}` : ''}`));
      $('curUpdates').hidden = !L.length; $('curUpdates').textContent = L.join('\n'); }
    $('curSite').hidden = !m.taskId; $('curSite').textContent = m.taskId ? [`Site: ${m.site || ''}`, m.contractor && `Vendor: ${m.contractor}`, ...(m.siteExtra || []).filter(([k]) => /^(region|territory)$/i.test(String(k).trim())).map(([k, v]) => `${k}: ${v}`), `ID: ${m.taskId}`].filter(Boolean).join(' · ') : '';
    const sfOf = (name) => { const F = siteFieldsOf(name); return (F.length ? F : sfBlank(isOdn(name))).map((x) => x.slice()); }; // v2.42.19: a project with none: typed in
    const oltRow = () => { const X = oltCheck(S.project); $('curOlt').hidden = !X; if (X) { $('curOltT').textContent = `${X.t}.`; $('curOltFix').textContent = X.k === 'none' ? 'Take the pin\u2019s' : 'Make them the same'; } }; oltRow(); const sfF = sfOf(S.project); // ((beta 7.78) kept while it is typed in: an ODN's other row leaves once it is empty)
    renderFieldBox($('curSiteFields'), sfF, (i, v) => { // v2.41: the site's details, editable
      const name = S.project; const was = sfMeta(sfF); sfF[i] = [sfF[i][0], v]; const F = sfF.map((x) => x.slice());
      S.meta[name] = locAuto(sfPut({ ...pmeta(name) }, F, was)); persist(); oltRow(); if (name === S.project && pmeta(name).mode === 'acceptance') $('mSite').value = pmeta(name).site || ''; // ((beta 7.79, gap 34) one emptied: marked)
    }, `Changes stay with this project on this ${DEV}: they go on the plan drawing (title blocks) and the reports.`, m.taskId ? '' : 'Site details');
    $('renameHint').textContent = `The name in the lists and in file names.${sfF.some(([k]) => /project\s*name/i.test(k)) ? ' What prints on the plan is Project Name, below.' : ''}`; // ((beta 7.80, interface fix 24))
    $('curFolder').hidden = !C.driveLink(m.siteLink);
    $('accMeta').hidden = !acc;
    { const pb = $('projBadge'), B = taskBadge(); pb.textContent = B.t; pb.className = B.c; }
    if (acc) {
      $('accStageInfo').textContent = m.stage === 'FAT' ? `FAT · Final Acceptance Test${m.fromPat ? ` · verifying the PAT “${m.fromPat}”${m.fromStage === 'Cleanup' ? ' after the defect cleanup' : ''}` : ''}`
        : m.stage === 'Cleanup' ? `Defect cleanup · fixing the PAT punchlist${m.fromPat ? ` of “${m.fromPat}”` : ''}` : 'PAT · Provisional Acceptance Test';
      if (!m.vendorRep && S.user && S.user.name) { m.vendorRep = S.user.name; S.meta[S.project] = { ...m }; persist(); } // the contractor representative is the user of the app
      $('mSite').value = m.site || ''; $('mContractor').value = m.contractor || ''; $('mVendorRep').value = m.vendorRep || ''; $('mGlobe').value = m.globeRep || '';
      $('mDate').value = m.date || '';
      const types = inspFor(m), chosen = m.inspTypes || allInspTypes(), box = $('mTypes'); box.innerHTML = ''; // ((beta 7.59, lists) a type the project has and the list no longer has stays)
      types.forEach((t) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.textContent = t; b.setAttribute('aria-pressed', String(chosen.includes(t)));
        b.addEventListener('click', () => { const cur = new Set(pmeta().inspTypes || allInspTypes()); if (cur.has(t)) cur.delete(t); else cur.add(t); const mm = { ...pmeta(), inspTypes: types.filter((x) => cur.has(x)) }; S.meta[S.project] = mm; persist(); renderProjects(); });
        b.disabled = patClosed(); box.appendChild(b);
      });
      ['mSite', 'mContractor', 'mVendorRep', 'mGlobe', 'mDate'].forEach((id) => { $(id).disabled = patClosed(); }); // the signed form stays as it was (v2.16)
      $('accActs').hidden = m.stage === 'FAT'; renderShareWarn('shareWarn');
      $('sendPatLbl').textContent = m.stage === 'Cleanup' ? 'Hand on: Share the cleanup KMZ' : 'Hand on: Share the PAT KMZ'; // (beta 6.7, UX step 3: as Export's Hand on row)
      renderStageActs(m);
    }
    if (!acc) $('accActs').hidden = true;
    $('doneInfo').hidden = !m.completedAt; $('doneInfo').textContent = m.completedAt ? `✓ Completed ${longDate(m.completedAt)}${progressFields(S.project).length ? (pendingFor(S.project) ? ' · waiting to sync' : ' · in the online sheet') : ''}` : '';
    $('doneBtn').textContent = m.completedAt ? 'Undo complete' : '✓ Mark task complete'; $('doneBtn').classList.toggle('undo', !!m.completedAt);
    renderAppr(m); // v2.28
    const locked = patClosed(); // v2.16: a completed PAT is locked; only the list's admin can reopen it
    $('doneBtn').hidden = locked && !canReopenPat();
    $('doneBtn').disabled = !m.completedAt && !nrec; // v2.22: nothing recorded, nothing to complete
    { const pat0 = cat === 'PAT' && !m.completedAt && canRecord() && !projPoints().some((r) => counting(r).length); $('noDefBtn').hidden = !pat0; // v2.23 (where this phone may record the PAT)
      if (pat0) $('noDefBtn').textContent = nrec ? '✓ No defects found · complete the PAT (FAT done)' : '✓ No defects found · take the site photo, complete the PAT (FAT done)';
      if (pat0 && !nrec) $('doneBtn').hidden = true; }
    if (locked) $('doneInfo').textContent += ` · 🔒 locked: items are tagged as fixed in the defect cleanup and the FAT${canReopenPat() ? '' : ' (only the admin can reopen it)'}`;
    renderDoneHint();
    $('doneBox').hidden = !S.project;
    $('curStartRow').hidden = acc; $('curStart').value = m.startDate || '';
    { // v2.29: the region for the BOQ, suggested from the GPS (approximate), set by the user
      const on = !acc && boqOn(), sel = $('curRegion'), sug = on ? regionSuggest() : '';
      $('curRegionRow').hidden = !on; $('curRegionHint').hidden = !on;
      if (on) {
        sel.innerHTML = ''; sel.add(new Option(m.region ? '— not set —' : sug ? `Choose… (suggested: ${REGION_BY[sug][1]})` : 'Choose…', ''));
        PH_REGIONS.forEach(([k]) => sel.add(new Option(`${regionLabel(k)}${k === sug ? ' · suggested from GPS' : ''}`, k)));
        sel.value = m.region || '';
        $('curRegionHint').textContent = m.region ? `${regionLabel(m.region)}${sug && sug !== m.region ? ` (the GPS suggests ${REGION_BY[sug][1]}: check it)` : ''}`
          : sug ? `Suggested from the GPS: ${regionLabel(sug)}. Approximate near a regional border: choose it above to confirm.` : 'Choose the region: it goes on the BOQ (no record with GPS yet to suggest it).';
      }
    }
    $('delProjConfirm').hidden = true; $('delProject').hidden = false; // v2.22: the question closed when the project shows again
    if (tmHooks.projects) tmHooks.projects(); // v2.43 beta 2: the team mailbox (inbox, sent) and this project's team line
  }
