  /** Save or send a file: the APK's share sheet, the browser's share sheet, or a download. v2.30: the browser's share sheet
      opens from a fresh tap (iPhone and Chrome refuse it after a long wait), and a browser that cannot share the kind of file
      says so instead of failing quietly. */
  async function shareFile(blob, name, type, onSent, note) { // v2.42.18: onSent: called once the file went (shared or saved), not when cancelled ((beta 7.80) note: a line under it: another way, for someone else)
    if (NATIVE && note) toast(note, 7000);
    const sent = () => { if (onSent) try { onSent(); } catch (e) { /* the share itself went */ } };
    if (NATIVE) {
      const t0 = Date.now(); LOG.step('file.share', { mb: +(blob.size / 1048576).toFixed(2), kind: (name.split('.').pop() || '').toLowerCase() });
      try { const r = await nativePrivate({ blob, name }); await nativeCall('Share', 'share', { title: name, dialogTitle: `Send ${name}`, files: [r.cacheUri] }); LOG.done('file.share'); sent(); return; }
      catch (e) { LOG.done('file.share'); if (/cancel/i.test(String(e && e.message))) return; LOG.error('file.share.fail', { ms: Date.now() - t0, ...errInfo(e) }); }
      try { const r = await nativeSave({ blob, name }); toast(`Sharing did not open on this ${DEV}; the file is saved to ${r.where} instead. Send it from the Files app.`, 7000); sent(); }
      catch (e) { toast(`Could not share or save the file: ${e.message || e}`, 6000); }
      return;
    }
    const file = new File([blob], name, { type: type || blob.type || 'application/octet-stream' });
    const can = !!(navigator.share && navigator.canShare && (() => { try { return navigator.canShare({ files: [file] }); } catch (e) { return false; } })());
    sendSheet(file, can, sent); $('sendUnder').textContent = note || ''; $('sendUnder').hidden = !note;
  }
  /** The send panel of the website version: Share (the phone's share sheet: WhatsApp, AirDrop, Quick Share, Save to Files…),
      Save to phone, Close. Share is called straight from the tap. */
  function sendSheet(file, can, sent) {
    $('sendName').textContent = `${file.name} · ${fmtMB(file.size)}`;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    // v2.41: when the browser cannot pass the file to another app, three plain steps (save, open the chat app, attach the file)
    const steps = (why) => {
      $('sendTitle').textContent = 'Send it in 3 steps'; $('sendNote').textContent = why; $('sendGo').hidden = true; $('sendSteps').hidden = false; $('sendTip').hidden = false;
      $('sendSave').hidden = true; $('sendNo').textContent = 'Close'; $('sendFileName').textContent = file.name; $('sendStep1').classList.remove('done'); $('sendSave2').textContent = `Save to ${DEV}`; $('sendSave2').disabled = false;
    };
    $('sendTitle').textContent = 'Ready to send'; $('sendSteps').hidden = true; $('sendTip').hidden = true; $('sendSave').hidden = false; $('sendNo').textContent = 'Close';
    if (can) { $('sendNote').textContent = `Share opens the ${DEV}’s own share sheet: a chat app, AirDrop (iPhone) or Quick Share (Android) to a phone nearby, email, or Save to Files.`; $('sendGo').hidden = false; }
    else steps(`This browser cannot pass a .${ext} file straight to another app (Chrome on Android shares only pictures, PDF and text from a website).`);
    const close = () => { $('sendBox').hidden = true; $('sendGo').onclick = $('sendSave').onclick = $('sendSave2').onclick = $('sendNo').onclick = null; };
    $('sendGo').onclick = () => {
      navigator.share({ files: [file], title: file.name }).then(() => { if (sent) sent(); close(); }).catch((e) => {
        if (e && e.name === 'AbortError') return; // the user closed the share sheet: the panel stays for another try
        LOG.warn('web.share.fail', { name: e && e.name, msg: String(e && e.message).slice(0, 120) });
        steps(`The share sheet refused this file (${(e && (e.name || e.message)) || 'unknown reason'}).`);
      });
    };
    $('sendSave').onclick = () => { saveBlob(file, file.name); if (sent) sent(); close(); };
    $('sendSave2').onclick = () => { saveBlob(file, file.name); if (sent) sent(); $('sendStep1').classList.add('done'); $('sendSave2').textContent = 'Saved ✓ (Downloads) · save again'; $('sendNo').textContent = 'Done'; };
    $('sendNo').onclick = close;
    $('sendBox').hidden = false;
  }
  function saveBlob(blob, name) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast('Saved to Downloads');
  }

  /* ---- v2.23: admin: the companies come only from the online Google Sheet (its Company List / Companies tab) ---- */
  async function admReadCompanies(quiet) {
    const url = $('admUrl').value.trim(), key = $('admReadKey').value.trim(), akey = $('admWriteKey').value.trim(), out = $('admCoInfo');
    if (!/^https:\/\/\S+$/.test(url) || !key) { out.textContent = 'Set the online sheet first (web app URL and read key, below), then tap Sync.'; return false; }
    out.textContent = 'Reading the companies from the sheet…';
    try {
      const u = new URL(url); u.searchParams.set('key', key); u.searchParams.set('v', APP_VER); u.searchParams.set('company', ''); if (akey) u.searchParams.set('akey', akey);
      if (akey) u.searchParams.set('pv', '1'); // (beta 7.16, Permissions) with the Admin key: the sheet's User permissions tab and its switch too
      const r = await withTimeout(fetch(u.href, { cache: 'no-store', redirect: 'follow' }), 25000, 'The online sheet did not answer');
      const j = await r.json();
      if (!j || !j.ok) { out.textContent = `The sheet refused: ${j && j.error === 'key' ? 'wrong read key' : (j && j.error) || 'unknown reason'}.`; return false; }
      const c = cleanCloud(j), names = c.companies;
      if (!names.length) { out.textContent = j.strict && !akey ? 'The sheet uses company keys: enter its Admin key (below) to read all the companies, then Refresh.' : 'The sheet has no companies: add them to its Company List / Companies tab, then Refresh.'; return false; }
      const kept = names.slice(0, 300);
      admDraft.co = kept; admDraft.coRead = new Date().toISOString(); admDraft.sheet13 = { url, sv: c.sv || '', admins: c.admins || [] }; // (beta 7.85) its script's version: a new list goes on by it at once
      if (c.adminUsers) admDraft.sheetUsers = c.adminUsers; if (c.kmzPass) admDraft.sheetKmz = c.kmzPass; renderAdmSheet(); // v2.28
      if (Array.isArray(c.perms) && admDraft.perm && !admDraft.perm.touched) { admDraft.perm = permDraft(c); renderAdmPerm(); } // (beta 7.16, Permissions) the tab as it is now (nothing changed here yet)
      { const own0 = kept.find((x) => normCo(x) === normCo(admDraft.pol.owner)); // the admin company as the sheet writes it, else the sheet's ADMIN company
        if (own0) admDraft.pol.owner = own0; else if (c.admins && c.admins.length) { const a0 = kept.find((x) => normCo(x) === normCo(c.admins[0])); if (a0) admDraft.pol.owner = a0; } }
      renderAdmDraft();
      out.textContent = `${names.length} compan${names.length === 1 ? 'y' : 'ies'} read from the sheet${c.name ? ` “${c.name}”` : ''} ${fmtTime(admDraft.coRead)}.${names.length > 300 ? ' The list keeps the first 300 for phones that are offline; phones that read the sheet see them all.' : ''} Tap Send to all phones.`;
      LOG.info('admin.companies', { n: names.length });
      return true;
    } catch (e) { out.textContent = `Could not reach the sheet: ${e.message}. ${admDraft.co.length ? 'The companies of the saved list are kept.' : ''}`; return false; }
  }
  $('admCoRefresh').addEventListener('click', () => guard(() => admReadCompanies(false), 'Companies not read'));
  /** v2.28: the admin users read from the sheet's Admin users tab (with their jobs), shown instead of the email lines; and the
      sheet's KMZ password, shown instead of the field. */
  function renderAdmSheet() {
    const U = admDraft && admDraft.sheetUsers, on = Array.isArray(U) && U.length > 0;
    $('admUsersSheet').hidden = !on; $('admUsersBox').hidden = on;
    if (on) {
      const box = $('admUsersList'); box.innerHTML = '';
      U.forEach((u) => { const d = document.createElement('div'), b = document.createElement('b'), sp = document.createElement('span'); b.textContent = u.n || u.e;
        const jobs = jobKeys(u.j).map((k) => JOB_NAME[k]); sp.textContent = [u.e, u.i && `ID ${u.i}`, u.m, jobs.length ? jobs.join(', ') : 'no job set'].filter(Boolean).join(' · '); d.append(b, sp); box.appendChild(d); });
      $('admUsersInfo').textContent = `${U.length} admin user${U.length === 1 ? '' : 's'} from the sheet. Change them in its Admin users tab, then tap Sync and Save. The job decides who approves which completed task on site; once any user has a job, a user with no job approves nothing.`;
    }
    const kp = admDraft && admDraft.sheetKmz;
    $('admKmzPass').readOnly = !!kp;
    if (kp) { $('admKmzPass').value = kp; $('admKmzInfo').textContent = 'From the online sheet (Settings → KMZ password): change it there, then tap Sync and Save. Every phone locks shared KMZ files with it from that list version; files locked before still open.'; }
  }
  /* ---- v2.28: the Administration sections fold (tap the heading); List name and Companies stay open at first ---- */
  const admGroups = [...document.querySelectorAll('#admMain > .group')].filter((g) => g.querySelector(':scope > h3'));
  const admKeyOf = (g) => g.querySelector(':scope > h3').textContent.trim();
  function admFoldApply() {
    const F = S.admFold || {};
    admGroups.forEach((g) => { const k = admKeyOf(g), open = k in F ? !!F[k] : k === 'List name' || k === 'Companies and vendors'; g.classList.toggle('shut', !open); g.querySelector(':scope > h3').setAttribute('aria-expanded', String(open)); }); // (beta 7.59: open at first by name, not by place)
  }
  /** v2.28: the group of this element opens; (beta 7.59) on Admin home or a page: the page that holds it. */
  const admOpenFor = (id) => admOpenEl($(id));
  function admOpenEl(el) {
    const g = el && el.closest('#admMain > .group'); if (!g) return;
    { const gp = sheetV13() && admMode === 'manage' ? pg13(g) : g.dataset.admpg; if (admPg && admPg !== 'all' && gp && admPg !== gp) admShow(gp); }
    g.classList.remove('shut'); g.querySelector(':scope > h3').setAttribute('aria-expanded', 'true');
  }
  /* ---- (beta 7.59, admin) Admin home (#admHome): six rows, each a page made of the groups of #admMain marked with its data-admpg (the
     same elements, ids and handlers; nothing moved out of #admin); "All settings on one page" (#admAll): every group, folded as before.
     Making a new list and the migration keep the one page. Send to all phones (#admSave) sits in a bar at the foot. ---- */
  const ADM_PG = { people: 'People and invites', lists: 'Dropdown lists', look: 'Company look', rules: 'Field rules', approve: 'Approve a request', setup: 'Setup' };
  let admPg = '', admLeaveOk = false; // '' (the one page: a new list, the migration, the PIN), 'home', a page of ADM_PG, or 'all'
  function admShow(pg) {
    const v13 = sheetV13() && admMode === 'manage'; if (v13 && pg === 'setup' && !setupOn()) { guard(async () => { if (!(await setupOpen())) return; $('admWriteKey').value = S.onlineAdminKey || ''; admSnapTake(); renderAdmDraft(); admShow('setup'); }, 'Setup'); return; } // (beta 7.85, settings 4.4) the PIN, each time
    if (v13 && pg !== 'setup') setupShut();
    admPg = pg || '';
    const page = !!ADM_PG[admPg];
    $('admin').classList.toggle('admpg', page || admPg === 'home');
    $('admHome').hidden = admPg !== 'home';
    document.querySelectorAll('#admMain > .group').forEach((g) => {
      const gp = v13 ? pg13(g) : g.dataset.admpg, off = admPg === 'home' || (page && gp !== admPg) || (v13 && (!gp || (gp === 'setup' && admPg !== 'setup'))); g.classList.toggle('pgoff', off);
      if (page && !off) { g.classList.remove('shut'); const h = g.querySelector(':scope > h3'); if (h) h.setAttribute('aria-expanded', 'true'); }
    });
    if (!page) admFoldApply();
    $('adminTitle').textContent = (v13 && A13_NAME[admPg]) || ADM_PG[admPg] || (v13 ? 'Admin' : '') || (admMode === 'create' || !S.team ? 'Create the company list' : 'Admin settings');
    $('admHomeSub').textContent = S.team ? `${S.team.name} · list version ${S.team.rev}` : ''; key13Show();
    $('admPgHint').hidden = admPg !== 'setup'; $('admPgHint').textContent = 'Rarely needed: once when setting up, or when something changes.';
    const bd = $('admin').querySelector('.body'); if (bd) bd.scrollTop = 0;
    admBarRender(); $('admBar').hidden = v13 && admPg !== 'setup'; $('admPg13').hidden = !(v13 && /^(rules|look|setup)$/.test(admPg)); if (v13) { if (!rule13Left().length) rule13Say(''); rule13Show(); if (admPg === 'people') { people13Show(); guard(people13Load, 'People'); } } // (beta 7.85)
    if (admPg) LOG.info('admin.page', admPg);
    if (admPg === 'people' || admPg === 'all') invRefresh(true); // (beta 7.59, invites) open invites, who joined
    { const c = S.cloud && S.cloud.src === sheetUrl() ? S.cloud : null; $('admKeysBox').hidden = !c; $('admKeysInfo').textContent = c && c.strict ? 'This sheet uses company keys: each company only sees its own tasks.' : 'This sheet doesn\u2019t use company keys.'; } // (beta 7.59, invites) Setup › Company keys
    renderAdmLists(); // (beta 7.59, lists)
    try { renderTT(); } catch (e) { /* (beta 7.60) Setup › Maps: satellite close-ups */ }
  }
  /** (beta 7.59, lists) The list name a column name of the Lists tab is closest to ("Did you mean"), or '' when none is close. */
  function listGuess(name) {
    const nm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ''), x = nm(name); if (!x) return '';
    const lev = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
    let best = '', bd = Infinity, bl = 0;
    Object.values(LIST_NAMES).concat(Object.keys(defChecklist()).map((c) => DEF_HEAD + c)).forEach((n) => { const y = nm(n), d = Math.min(x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x)) ? 0 : Infinity, lev(x, y)); if (d < bd) { bd = d; best = n; bl = y.length; } });
    return bd <= Math.max(2, Math.floor(bl / 3)) ? best : '';
  }
  /** (beta 7.59, lists) Admin settings › Dropdown lists: when the online sheet was read, each list's count and where it comes from, the
      Lists tab's columns that are no list's, Open the online sheet, Sync, Copy these lists into the sheet (while it is empty). */
  function renderAdmLists() {
    const url = sheetUrl(), c = url && S.cloud && S.cloud.src === url ? S.cloud : null, v10 = sheetV10(), has = !!(c && v10 && c.lists);
    $('admListsInfo').textContent = !url ? 'This company list has no online sheet: the lists kept in the company list apply.' : !c ? 'Not read yet.'
      : !v10 ? 'Update the online sheet\'s script to v2.43.10 to keep these lists in the sheet.' : has ? `Read from the online sheet at ${fmtTime(c.at)}.` : 'Not read yet.';
    const box = $('admListsRows'); box.innerHTML = '';
    const row = (k, n, cnt, src) => { const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('b'), s = document.createElement('span');
      d.className = 'invrow'; d.dataset.k = k; b.textContent = n; s.textContent = `${cnt} · ${src === 'sheet' ? 'from the sheet' : src === 'company' ? 'from the company list' : 'built-in list'}`;
      t.append(b, ' ', s); d.appendChild(t); box.appendChild(d); };
    const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    Object.entries(LIST_NAMES).forEach(([k, n]) => {
      if (k === 'prefix') { const L = sheetPrefixes() || pol().poleTypes || []; row(k, n, L.length ? `${L.length} prefix${L.length === 1 ? '' : 'es'}` : 'none', listSrc(k)); return; }
      const L = k === 'details' ? detailItems() : k === 'insp' ? inspList() : boqList(k) || []; row(k, n, many(L.length, 'choice'), listSrc(k));
    });
    Object.entries(defChecklist()).forEach(([cat, L]) => row(`def:${cat}`, DEF_HEAD + cat, many((L || []).length, 'defect'), defSrc(cat))); // (the deficiency checklist: a column per category)
    const bad = has && Array.isArray(c.listsBad) ? c.listsBad : [], wb = $('admListsBad'); wb.innerHTML = '';
    const warn = (t) => { const p = document.createElement('p'); p.className = 'warnline'; p.textContent = t; wb.appendChild(p); };
    bad.forEach((n) => { const g = listGuess(n);
      warn(/^(deficienc(y|ies)|defects?)\s*[:\-\u2013\u2014]\s*$/i.test(n) ? `\u201c${n}\u201d has no category, so phones ignore it. Write the category after it, e.g. \u201c${DEF_HEAD}Pole\u201d.`
        : `\u201c${n}\u201d is not a list name, so phones ignore it.${g ? ` Did you mean \u201c${g}\u201d?` : ''}`); });
    { const L = has && sheetLists() && Array.isArray(sheetLists().prefix) ? sheetLists().prefix : [], ok = new Set((sheetPrefixes() || []).map((t) => t.p)); // a prefix cell the phones cannot read
      L.forEach((x) => { const m = /^\s*([A-Za-z]{2,6})(?![A-Za-z])/.exec(x); if (!m || !ok.has(m[1].toUpperCase())) warn(`\u201c${x}\u201d (Extra pole prefixes) is not used: a prefix is 2 to 6 letters, then a name (FDU and the built-in CC, WP, SP, GT, BT are not added again).`); }); }
    { const O = [...new Set(BOX_LISTS.flatMap((k) => sheetList(k) || polList(k) || []).filter(boxOld))]; // ((beta 7.72, ODN) said once: a list that still names a kind of box no longer offered)
      if (O.length) warn(`${O.map((x) => `\u201c${x}\u201d`).join(', ')}: no longer offered for a new box (no Double NAP, no Double LCP, an LCP is always 1x4). Boxes that are one keep it. Take ${O.length === 1 ? 'it' : 'them'} off the list.`); }
    wb.hidden = !wb.childElementCount;
    { // under the company list's own boxes (Company look, Field rules): which of them the Lists tab overrides now
      const note = (id, t) => { $(id).textContent = t; $(id).hidden = !t; }, dc = Object.keys(defChecklist()).filter((x) => defSrc(x) === 'sheet');
      note('admInspSheet', listSrc('insp') === 'sheet' ? 'The online sheet’s Lists tab has inspection types: phones use those (Dropdown lists). This box applies when that column is empty.' : '');
      note('admPrefSheet', listSrc('prefix') === 'sheet' ? 'The online sheet’s Lists tab has extra pole prefixes: phones use those (Dropdown lists). This box applies when that column is empty.' : '');
      note('admDefSheet', dc.length ? `The online sheet’s Lists tab has defects for ${dc.join(', ')}: phones use those for ${dc.length === 1 ? 'that category' : 'these categories'} (Dropdown lists).` : '');
    }
    $('admListsOpen').hidden = !(c && c.sheetLink); $('admListsSync').hidden = !url;
    $('admListsCopyRow').hidden = !(has && !Object.keys(c.lists).length && admKeyed());
  }
  $('admListsOpen').addEventListener('click', () => { const c = S.cloud && S.cloud.src === sheetUrl() ? S.cloud : null; if (c && c.sheetLink) openExternal(c.sheetLink); });
  $('admListsSync').addEventListener('click', async () => {
    const b = $('admListsSync'); if (b.disabled) return; b.disabled = true; $('admListsInfo').textContent = 'Reading the online sheet\u2026';
    try { const ok = await cloudSync(true); renderCloudInfo(); renderAdmLists(); syncToast(ok); } finally { b.disabled = false; }
  });
  $('admListsCopy').addEventListener('click', async () => {
    const b = $('admListsCopy'), url = sheetUrl(); if (b.disabled || !url || !admKeyed()) return; b.disabled = true;
    const P = pol(), lists = Object.fromEntries(Object.keys(LIST_NAMES).map((k) => [k, k === 'details' ? polDetails() : k === 'insp' ? formText().types || [] : k === 'prefix' ? (P.poleTypes || []).map((t) => (t.n && t.n !== t.p ? `${t.p} ${t.n}` : t.p)) : polList(k) || []])); // what the phones use today: the company list's, else the built-in lists
    lists.defects = Object.fromEntries(Object.entries(P.defects || DEF_CHECK).filter(([, a]) => Array.isArray(a) && a.length)); // (the deficiency checklist: a column per category)
    try {
      const j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...admBody({}), action: 'putLists', lists }) });
      if (!j || !j.ok) throw new Error(j && j.error === 'action' ? 'update the online sheet\'s script to v2.43.10' : j && j.error === 'key' ? 'the Admin key is not the sheet\'s' : (j && j.error) || 'no answer');
      LOG.info('admin.lists.put', { put: (j.put || []).length, kept: (j.kept || []).length });
      await cloudSync(true); renderCloudInfo(); renderAdmLists();
      const n = (j.put || []).length; toast(n ? `${n} list${n === 1 ? '' : 's'} copied into the online sheet's Lists tab` : 'Nothing copied: the Lists tab already has choices', 4000);
    } catch (e) { LOG.warn('admin.lists.put.fail', errInfo(e)); toast(`Lists not copied: ${e.message || e}`, 6000); } finally { b.disabled = false; }
  });
  document.querySelectorAll('#admHome [data-admpg]').forEach((b) => b.addEventListener('click', () => admShow(b.dataset.admpg)));
  $('admAll').addEventListener('click', () => admShow('all'));
  /* What is not sent yet: each field changed since Admin settings opened (by the user: input or change), and what buttons change in the
     draft (the companies read from the sheet, logos, the checklist, permissions, a new PIN). */
  const ADM_NOCOUNT = new Set(['admPin', 'admPin2', 'admPermQ', 'admPermEmail', 'admPermOn', 'admNewCat', 'admReq', 'admInvKey', 'setDefCat', 'setDefItems', 'admTplTest']);
  let admSnap = null, admTouched = new Set(), admDraft0 = null;
  const admVal = (e) => (e.type === 'checkbox' || e.type === 'radio' ? String(e.checked) : String(e.value));
  const admFields = () => [...document.querySelectorAll('#admMain input, #admMain textarea, #admMain select')].filter((e) => e.id && !ADM_NOCOUNT.has(e.id) && e.type !== 'file' && e.type !== 'search' && !e.closest('#admTeamBox'));
  const admDraftParts = () => (admDraft ? [JSON.stringify(admDraft.co || []), JSON.stringify((admDraft.pol && admDraft.pol.logos) || {}), String((admDraft.pol && admDraft.pol.cefLogo) || ''), JSON.stringify((admDraft.pol && admDraft.pol.defects) || {})] : []);
  function admSnapTake() {
    admSnap = new Map(admFields().map((e) => [e, admVal(e)])); admTouched = new Set();
    admDraft0 = admDraftParts(); if (S.team && admMode !== 'create' && admDraft) admDraft0[0] = JSON.stringify(S.team.co || []); // the companies: as the list has them
  }
  function admChanges() {
    if (!admSnap || !admDraft) return 0;
    let n = 0;
    admTouched.forEach((e) => { if (admSnap.has(e) && admSnap.get(e) !== admVal(e)) n++; });
    const now = admDraftParts(); now.forEach((x, i) => { if (admDraft0 && x !== admDraft0[i]) n++; });
    if (admDraft.perm && admDraft.perm.touched) n++;
    if (admDraft.newPin) n++;
    return n;
  }
  function admBarRender() {
    if (!admDraft) return; rule13Soon(); // (beta 7.85)
    const n = admChanges(), paged = admPg === 'home' || !!ADM_PG[admPg];
    $('admBarText').textContent = paged || admPg === 'all' ? (n ? `${n} change${n === 1 ? '' : 's'} not sent yet` : `Every phone has version ${S.team ? S.team.rev : 0}.`) : '';
    $('admSave').classList.toggle('primary', !paged || n > 0); $('admRev').hidden = paged;
  }
  let admBarT = 0; const admBarSoon = () => { clearTimeout(admBarT); admBarT = setTimeout(admBarRender, 60); };
  ['input', 'change'].forEach((ev) => $('admMain').addEventListener(ev, (e) => { const x = e.target; if (x && x.id && admSnap && admSnap.has(x)) admTouched.add(x); admBarSoon(); }));
  $('admMain').addEventListener('click', admBarSoon);
  /** The phone's Back or the header's back arrow in Admin settings: a page goes back to Admin home; Admin home, and All settings on one page,
      with changes not sent ask first (Send / Keep editing / Discard). true: handled (Admin settings stays open). */
  function admBackStays() {
    if ($('admin').hidden || !admDraft || admLeaveOk || $('admMain').hidden) return false;
    if (sheetV13() && admMode === 'manage') { if (admPg === 'setup' && admChanges() > 0) { admAskLeave(); return true; } if (ADM_PG[admPg] || admPg === 'all') { admShow('home'); return true; } if (rule13Out()) return false; if (rule13Lv || rule13P || rule13Left().length) { rule13Leave(); return true; } return false; } // (beta 7.85) only Setup has something to send
    if (ADM_PG[admPg]) { admShow('home'); return true; }
    if ((admPg === 'home' || admPg === 'all') && admChanges() > 0) { admAskLeave(); return true; } // (the owner, 16 Dec: All settings on one page asks too)
    return false;
  }
  async function admAskLeave() {
    const n = admChanges();
    const v = await ask(`Send your ${n} change${n === 1 ? '' : 's'} to all phones?`, 'They are not sent yet: every phone of the list gets them only once you send them.',
      [{ label: 'Keep editing', value: 'keep' }, { label: 'Discard', value: 'discard' }, { label: 'Send', value: 'send', primary: true }]);
    LOG.info('admin.leave', { n, v: v || 'keep' });
    if (v === 'send') $('admSave').click();
    else if (v === 'discard' && sheetV13() && admPg === 'setup') { admDraft.newPin = ''; admSnapTake(); admStart13(); admShow('home'); } // (beta 7.85)
    else if (v === 'discard') { admLeaveOk = true; closeSheet(); }
  }
  admGroups.forEach((g) => {
    const h = g.querySelector(':scope > h3'); h.classList.add('afold'); h.tabIndex = 0; h.setAttribute('role', 'button');
    const tg = () => { if (ADM_PG[admPg]) return; S.admFold = { ...(S.admFold || {}), [admKeyOf(g)]: g.classList.contains('shut') }; persist(); admFoldApply(); }; // (beta 7.59: a page's groups stay open)
    h.addEventListener('click', tg); h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } });
  });
  admFoldApply();
  /* ---- v2.23: admin: the logos of the form and the reports, uploaded on this phone; they travel in the list (small JPEGs) ---- */
  function renderLogoPick(P0) {
    const L = ((P0 || (admDraft && admDraft.pol) || {}).logos) || {};
    [['left', 'L'], ['right', 'R']].forEach(([k, c]) => {
      $(`admLogo${c}Img`).src = L[k] ? `data:image/jpeg;base64,${L[k]}` : `brand/logo-${k}.jpg`;
      $(`admLogo${c}Info`).textContent = L[k] ? `Uploaded · ${Math.round((L[k].length * 3) / 4 / 1024)} KB` : 'Built-in (brand/logo-' + k + '.jpg)';
      $(`admLogo${c}Reset`).disabled = !L[k];
    });
    { const cl = (P0 || (admDraft && admDraft.pol) || {}).cefLogo; // v2.44: the client's logo of the CEF plan sheets
      $('admLogoCImg').src = cl ? `data:image/jpeg;base64,${cl}` : L.left ? `data:image/jpeg;base64,${L.left}` : 'brand/logo-left.jpg';
      $('admLogoCInfo').textContent = cl ? `Uploaded · ${Math.round((cl.length * 3) / 4 / 1024)} KB` : 'The same as the left logo'; $('admLogoCReset').disabled = !cl; }
  }
  let logoSide = 'left';
  /** An image made into a small JPEG on white (PNG transparency), at most 600 × 200 px and 24,000 base64 characters. */
  async function logoJpeg(file) {
    if (file.size > 25 * 1048576) throw new Error('This image is too large: use a logo file under 25 MB');
    const im = await loadImage(file, 1600), { w, h } = dims(im); // decoded at most 1600 px (memory on phones)
    if (!w || !h) throw new Error('This image could not be read');
    for (const [mw, mh, q] of [[600, 200, 0.9], [480, 160, 0.85], [400, 140, 0.8], [320, 110, 0.75], [240, 80, 0.7]]) {
      const sc = Math.min(1, mw / w, mh / h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
      const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      const b = new Uint8Array(await (await toBlob(cv, q)).arrayBuffer()); cv.width = cv.height = 0;
      let bin = ''; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      const b64 = btoa(bin);
      if (b64.length <= 24000) { if (im.close) im.close(); return b64; }
    }
    if (im.close) im.close();
    throw new Error('This image is too detailed to keep small: use a simpler logo');
  }
  ['L', 'R'].forEach((c) => {
    $(`admLogo${c}`).addEventListener('click', () => { logoSide = c === 'L' ? 'left' : 'right'; $('admLogoInput').value = ''; $('admLogoInput').click(); });
    $(`admLogo${c}Reset`).addEventListener('click', () => { if (!admDraft) return; const L = { ...(admDraft.pol.logos || {}) }; delete L[c === 'L' ? 'left' : 'right']; admDraft.pol.logos = L; renderLogoPick(); });
  });
  $('admLogoInput').addEventListener('change', (e) => guard(async () => {
    const f = e.target.files[0]; if (!f || !admDraft) return;
    const b64 = await logoJpeg(f);
    if (logoSide === 'cef') admDraft.pol.cefLogo = b64; else admDraft.pol.logos = { ...(admDraft.pol.logos || {}), [logoSide]: b64 }; renderLogoPick(); // (v2.44: + the CEF plans' client logo)
    toast(`${logoSide === 'cef' ? 'Client (CEF plans)' : logoSide === 'left' ? 'Left' : 'Right'} logo set${sheetV13() ? '' : ': tap Send to all phones'}`, 3500); admBarSoon();
  }, 'Logo not used'));
  $('admTest').addEventListener('click', async () => {
    const url = $('admUrl').value.trim(), key = $('admReadKey').value.trim();
    if (!/^https:\/\/\S+$/.test(url)) { $('admTestOut').textContent = 'Paste the web app URL (it starts with https://script.google.com/).'; return; }
    $('admTestOut').textContent = 'Testing…';
    try {
      const j = await cloudRequest({ url, key });
      $('admTestOut').textContent = j && j.ok ? (({ name, companies, tasks, packs }) => `Connected: “${name}” · ${companies.length} companies · ${tasks.length} tasks · ${packs.length} map packs.`)(cleanCloud(j))
        : `The sheet answered but refused: ${j && j.error === 'key' ? 'wrong read key' : (j && j.error) || 'unknown reason'}.`;
    } catch (e) { $('admTestOut').textContent = `Could not reach it: ${e.message}. Check the URL and that the web app is deployed for “Anyone”.`; }
  });

  /* ---- admin: create and manage the list ----
     One company on the list is the admin company. The list is signed with one key pair ("list key"); its private half travels
     inside the list, encrypted with the admin PIN, so any phone whose user enters the PIN can make the next version. */
  let admMode = 'manage', admDraft = null, admPinCache = '';
  const hasListKey = (t) => !!(t && t.key && t.keyEnc);
  /** Can this phone open the admin screen at all? (admin company member with a modern list, holder of the key, or a legacy admin) */
  const canManage = () => !!S.team && (sheetV13() ? admMaybe() : isAdmin() || (hasListKey(S.team) && isInspector()));
  function openAdmin(mode) {
    if (mode === 'manage' && sheetV13()) { guard(() => openAdmin13(), 'Admin'); return; } // (beta 7.85, settings 4.1) no PIN: this phone's pass
    if (!cryptoOk()) return;
    admMode = mode;
    const create = mode === 'create' || !S.team, migrate = !create && !hasListKey(S.team);
    $('adminTitle').textContent = create ? 'Create the company list' : 'Admin settings'; // (beta 7.59: was Administration)
    admLeaveOk = false; admSnap = null; admShow('');
    $('admPin').value = ''; $('admPin2').value = ''; $('admPin2').hidden = !(create || migrate);
    $('admLockTitle').textContent = create || migrate ? 'Set the admin PIN' : 'Admin PIN';
    $('admLockHint').textContent = create ? 'Staff of the admin company enter this PIN once to become admins and inspectors. Keep it inside the admin company; it can be changed later.'
      : migrate ? 'This list was made by an older version. Set the admin PIN once; from then on, staff of the admin company use it.' : `Enter the admin PIN of ${pol().owner || 'the admin company'}.`;
    $('admLock').hidden = false; $('admMain').hidden = true;
    openSheet('admin');
  }
  $('admUnlock').addEventListener('click', async () => {
    const pin = $('admPin').value.trim();
    if (!/^\d{4,8}$/.test(pin) && !pinLong(pin)) { toast(/^\d*$/.test(pin) ? 'The PIN is 4 to 8 digits' : `${PIN_SAY}, or 4 to 8 digits`); return; }
    const create = admMode === 'create' || !S.team, migrate = !create && !hasListKey(S.team);
    if (!create && !adminUserOk()) { toast(`Your email (${(S.user && S.user.email) || 'none'}) is not on the admin users list of this company list`, 5000); return; }
    if (create || migrate) {
      if (pin !== $('admPin2').value.trim()) { toast('The two PINs do not match'); return; }
      if (migrate && !isAdmin()) { toast('Only an admin of the older list can set its PIN'); return; }
      admPinCache = pin;
    } else {
      $('admUnlock').disabled = true;
      try {
        if (!listKeyEnc()) { await ask(`No admin key on this ${DEV}`, NO_KE(), [{ label: 'OK', value: true, primary: true }]); return; } // v2.42.5
        const jwk = await unlockListKey(pin); // the PIN is checked every time, even on a phone that already holds the key (v2.42.5: this phone's copy)
        if (!jwk) { toast('Wrong admin PIN'); $('admPin').value = ''; return; }
        S.adminKey = { pub: S.team.key, priv: jwk }; persist(); admPinCache = pin;
      } finally { $('admUnlock').disabled = false; }
    }
    $('admLock').hidden = true; await admStart();
  });
  const ADM_LISTS = [['admPoleOwners', 'owner'], ['admBoqClamp', 'clamp'], ['admBoqHeight', 'height'], ['admBoqCls', 'cls'], ['admBoqOdf', 'odf'], ['admBoqConn', 'conn'], ['admBoqClo', 'clo'], ['admDetailItems', 'details'], ['admBoqArm', 'arm'], ['admBoqGuy', 'guy']]; // v2.29: arms, guying
  let admSheetPrefill = null;
  async function admStart() {
    const create = admMode === 'create' || !S.team;
    const P = pol(), F = formText();
    const polDraft = { owner: P.owner || '', form: { ...P.form }, defects: JSON.parse(JSON.stringify(P.defects)), maxSpan: P.maxSpan, angleDeg: P.angleDeg, autoGap: P.autoGap, ...(P.mloopLen ? { mloopLen: P.mloopLen } : {}), quality: P.quality, inspTypes: P.inspTypes.slice(), poleTypes: (P.poleTypes || []).slice(), ...(P.poleOwners ? { poleOwners: P.poleOwners.slice() } : {}), ...(P.boqLists ? { boqLists: JSON.parse(JSON.stringify(P.boqLists)) } : {}), ...(P.detailItems ? { detailItems: P.detailItems.slice() } : {}), adminUsers: (P.adminUsers || []).slice(), ...(P.web ? { web: P.web } : {}), ...(P.vendorRecords === false ? { vendorRecords: false } : {}), ...(P.siteRequired ? { siteRequired: true } : {}), ...(P.userTpl ? { userTpl: true } : {}),
      otp: P.otp || b64u.enc(crypto.getRandomValues(new Uint8Array(18))), ...(P.kmzPass ? { kmzPass: P.kmzPass } : {}), ...(P.kmzOld ? { kmzOld: P.kmzOld.slice() } : {}), ...(P.logos ? { logos: { ...P.logos } } : {}), ...(P.cefLogo ? { cefLogo: P.cefLogo } : {}) }; // v2.22, v2.23 logos (v2.44: + the CEF plans' client logo)
    admKmzAuto = P.kmzPass ? '' : suggestKmzPass(P.owner || (S.user && S.user.company) || ''); // follows the admin company until edited
    $('admKmzPass').value = P.kmzPass || admKmzAuto;
    renderLogoPick(polDraft); $('admReq').value = ''; $('admReqOut').hidden = true;
    $('admKmzInfo').textContent = P.kmzPass ? 'Shared PAT, cleanup and FAT KMZ files are locked with this password.' : 'Not saved yet: shared KMZ files are locked once the list is saved with a password. Update every phone to v2.22 first: older versions cannot open locked files.';
    $('admPoleTypes').value = typeLines(polDraft.poleTypes);
    { const L0 = pol(); const was = (k) => { const L = L0.boqLists; return L && Array.isArray(L[k]) && L[k].length ? L[k] : k === 'owner' ? [...BOQ_OPT.owner, ...(L0.poleOwners || [])] : BOQ_OPT[k]; }; // v2.28: the lists as they are now
      ADM_LISTS.forEach(([id, k]) => { $(id).value = (k === 'details' ? (Array.isArray(L0.detailItems) && L0.detailItems.length ? L0.detailItems : POLE_DETAIL_ITEMS) : was(k)).join('\n'); }); }
    { const cp = sheetV13() && S.cloud && S.cloud.src === sheetUrl() && Array.isArray(S.cloud.packs) ? S.cloud.packs.map((x) => ({ n: x.name || '', d: x.id || x.drive || driveId(x.link || '') || '', mb: +(x.sizeMB || x.mb) || 0 })).filter((x) => x.d) : null; admStart.packs = cp; } // ((beta 7.85) the sheet's own packs)
    $('admPacks').value = packLines(admStart.packs || P.packs || []); $('admPacksInfo').textContent = ''; $('admAreaSrc').value = P.areaSrc || ''; $('admDxfSeed').value = P.dxfSeed || ''; $('admCefSeed').value = P.cefSeed || ''; $('admDriveKey').value = P.driveKey || ''; // v2.29, v2.30, v2.35
    $('admUsers').value = (P.adminUsers || []).map((e) => `${e}${(P.adminJobs || {})[e] ? ` ${P.adminJobs[e].map((k) => JOB_NAME[k]).join(', ')}` : ''}`).join('\n'); $('admVendorRec').checked = P.vendorRecords !== false; // v2.28: with the job
    $('admSiteReq').checked = P.siteRequired === true; // v2.41 ((stage 11, templates) Users may load a plan template file of their own: gone)
    try { renderAdmTpl(); } catch (e) { LOG.warn('tpl.adm', errInfo(e)); } // (stage 11, templates) Plan templates
    { const sv = sheetSiteReq(); if (sv != null) $('admSiteReq').checked = sv; $('admSiteReq').disabled = sv != null; // v2.42.18: set in the sheet, shown here
      $('admSiteReqNote').textContent = sv != null ? `Set in the online sheet: Settings tab → Site required = ${sv ? 'Yes' : 'No'}. Every phone follows it at its next refresh.` : 'The online sheet has no “Site required” setting yet (its script is older than v2.42.18): this box decides, with the company list.'; }
    renderOrgBox(create);
    admSheetPrefill = { users: S.cloud && S.cloud.adminUsers, kmz: S.cloud && S.cloud.kmzPass };
    if (create) {
      await newAdminKey(); // the new list's key
      admDraft = { id: uid(), name: '', co: [], admins: [], rev: 0, src: null, pol: polDraft, newKey: true };
      if (S.user && S.user.company && !polDraft.owner) polDraft.owner = S.user.company; // v2.23: the companies come from the sheet
    } else admDraft = { id: S.team.id, name: S.team.name, co: S.team.co.slice(), admins: (S.team.admins || []).map((a) => ({ ...a })), rev: S.team.rev, src: S.team.src || null, pol: polDraft, newKey: !hasListKey(S.team) };
    if (admSheetPrefill) { if (Array.isArray(admSheetPrefill.users)) admDraft.sheetUsers = admSheetPrefill.users; if (admSheetPrefill.kmz) admDraft.sheetKmz = admSheetPrefill.kmz; } // v2.28: from the last sheet read
    renderAdmSheet();
    $('admUrl').value = (admDraft.src && admDraft.src.url) || ''; $('admReadKey').value = (admDraft.src && admDraft.src.key) || '';
    $('admWriteKey').value = S.onlineAdminKey || ''; $('admTestOut').textContent = '';
    $('admName').value = admDraft.name; $('admCoInfo').textContent = admDraft.co.length ? `${admDraft.co.length} companies on the saved list. Tap Sync to update them.` : '';
    if ($('admUrl').value.trim() && $('admReadKey').value.trim()) admReadCompanies(true); // the sheet's current companies
    // form wording
    $('pfmCompany').value = F.company; $('pfmAddress').value = F.address || ''; $('pfmDept1').value = F.dept1 || ''; $('pfmDept2').value = F.dept2 || '';
    $('pfmLeftTitle').value = F.leftTitle; $('pfmRightTitle').value = F.rightTitle; $('pfmTypes').value = (F.types || []).join('\n'); $('pfmLegend').value = F.legend || ''; $('pfmDateSub').value = F.colDateSub || '';
    // checklist and standards
    const cats = Object.keys(polDraft.defects);
    $('setDefCat').innerHTML = cats.map((c) => `<option>${C.xmlEsc(c)}</option>`).join('');
    $('setDefItems').value = (polDraft.defects[cats[0]] || []).join('\n');
    $('setMaxSpan').value = polDraft.maxSpan; $('setAngle').value = polDraft.angleDeg; $('setAutoGap').value = polDraft.autoGap; $('setMloopLen').value = polDraft.mloopLen || 15; $('admQuality').value = polDraft.quality === 'normal' ? 'normal' : 'strict';
    $('admChangePin').hidden = create || admDraft.newKey;
    admDraft.perm = permDraft(); $('admPermEmail').value = ''; $('admPermQ').value = ''; renderAdmPerm(); // (beta 7.16, Permissions) User permissions (the sheet's tab as read now: admReadCompanies)
    $('admMain').hidden = false; renderAdmDraft(); admDraft.packs13 = parsePackLines($('admPacks').value).packs; if (admMode === 'manage') adm13Dress(); // (beta 7.85)
    admSnapTake(); form13Snap(); admShow(!create && !admDraft.newKey ? 'home' : ''); // (beta 7.59, admin) Admin home; a new list and the migration: the one page
  }
  /** Reads the policy fields back into the draft (called on Save). */
  function readPolDraft() {
    const P = admDraft.pol, t = (id) => $(id).value.trim().replace(/\s+/g, ' ').slice(0, 200);
    const form = { company: t('pfmCompany'), address: t('pfmAddress'), dept1: t('pfmDept1'), dept2: t('pfmDept2'), leftTitle: t('pfmLeftTitle'), rightTitle: t('pfmRightTitle'), legend: t('pfmLegend'), colDateSub: t('pfmDateSub'),
      types: $('pfmTypes').value.split('\n').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 10) };
    const D = window.PoleForms.DEFAULT_FORM; // keep only what differs from the built-in wording (a blank line stays blank), so the list stays small
    const norm = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    const kept = { ...(P.form || {}) }; // keys this screen does not edit stay as they were
    Object.entries(form).forEach(([k, v]) => { if (Array.isArray(v) ? !v.length || v.join('|') === (D[k] || []).join('|') : v === norm(D[k])) delete kept[k]; else kept[k] = v; });
    P.form = kept;
    P.owner = $('admOwner').value || '';
    { // v2.28: from the sheet's Admin users tab, else one line per user: the email, then the job
      const rows = Array.isArray(admDraft.sheetUsers) && admDraft.sheetUsers.length ? admDraft.sheetUsers.map((u) => [u.e, u.j])
        : $('admUsers').value.split(/\n/).map((l) => l.trim()).filter(Boolean).flatMap((l) => { const es = l.split(/[\s,;]+/).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)); // one email and its job, or several emails
          return es.length === 1 ? [[es[0].toLowerCase(), l.replace(es[0], '').replace(/^[\s,;:–-]+/, '')]] : es.map((x) => [x.toLowerCase(), '']); });
      const seen = new Set(), jobs = {};
      P.adminUsers = rows.map(([e]) => e.slice(0, 120)).filter((e) => !seen.has(e) && seen.add(e)).slice(0, 100);
      rows.forEach(([e, j]) => { const k = jobKeys(j); if (k.length && P.adminUsers.includes(e)) jobs[e] = k; });
      if (Object.keys(jobs).length) P.adminJobs = jobs; else delete P.adminJobs;
    }
    const me = String((S.user && S.user.email) || (!$('profile').hidden && $('pfEmail').value) || '').trim().toLowerCase(); // a new list is made before the profile is saved
    if (P.adminUsers.length && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(me) && !P.adminUsers.includes(me)) P.adminUsers.unshift(me); // the admin who saves stays an admin
    if (!P.adminUsers.length) delete P.adminUsers;
    const web = webBase(); if (web && !NATIVE) P.web = web; // join links from the APK use the website address
    const num = (id, lo, hi, dflt) => { const v = +$(id).value; return v >= lo && v <= hi ? v : dflt; };
    P.maxSpan = num('setMaxSpan', 5, 1000, 200); P.angleDeg = num('setAngle', 1, 90, 15); P.autoGap = num('setAutoGap', 10, 5000, 120); P.mloopLen = num('setMloopLen', 1, 100, 15); // v2.29
    P.quality = $('admQuality').value === 'normal' ? 'normal' : 'strict';
    { let kp = (admDraft.sheetKmz || $('admKmzPass').value).trim().replace(/\s+/g, '').slice(0, 100); const was = (S.team && S.team.pol && S.team.pol.kmzPass) || ''; // v2.28: the sheet's password where it has one
      if (admKmzAuto && kp === admKmzAuto) kp = autoKmzFor(P.owner);
      if (kp) P.kmzPass = kp; else delete P.kmzPass;
      if (was && was !== kp) P.kmzOld = [was, ...(P.kmzOld || []).filter((x) => x !== was && x !== kp)].slice(0, 5); // files locked before still open
      if (P.kmzOld && !P.kmzOld.length) delete P.kmzOld; }
    if ($('admVendorRec').checked) delete P.vendorRecords; else P.vendorRecords = false;
    if (!$('admSiteReq').disabled) { if ($('admSiteReq').checked) P.siteRequired = true; else delete P.siteRequired; } // v2.41: a new Survey / PAT must use a site of the online sheet (v2.42.18: unless the sheet sets it)
    delete P.userTpl; // ((stage 11, templates) v2.41's "users may load their own plan template file" is gone: the next list version leaves it out)
    P.poleTypes = parseTypeLines($('admPoleTypes').value).filter((t) => !BUILTIN_TYPES.some((b) => b.p === t.p));
    { // v2.28: the BOQ lists and pole details, each kept only when it differs from the built-in one
      const lines = (id) => [...new Set($(id).value.split(/\n/).map((x) => x.trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean))].slice(0, 40);
      const L = {}; delete P.poleOwners; delete P.detailItems;
      ADM_LISTS.forEach(([id, k]) => {
        const v = lines(id), def = k === 'details' ? POLE_DETAIL_ITEMS : BOQ_OPT[k];
        if (!v.length || v.join('|') === def.join('|')) return;
        if (k === 'details') P.detailItems = v; else L[k] = v;
      });
      if (Object.keys(L).length) P.boqLists = L; else delete P.boqLists;
      if (L.owner) { const extra = L.owner.filter((x) => !BOQ_OPT.owner.includes(x)); if (extra.length) P.poleOwners = extra; } } // phones before v2.28 still get the extra owners
    P.packs = parsePackLines($('admPacks').value).packs; if (!P.packs.length) delete P.packs;
    { const a = $('admAreaSrc').value.trim(); if (/^https:\/\/\S+$/.test(a) && a.length <= 300) P.areaSrc = a; else delete P.areaSrc; } // v2.29
    { const k = $('admDriveKey').value.trim(); if (/^[A-Za-z0-9_-]{20,60}$/.test(k)) P.driveKey = k; else delete P.driveKey; } // v2.35
    { const a = $('admDxfSeed').value.trim(); if (driveId(a) && a.length <= 300) P.dxfSeed = a; else delete P.dxfSeed; } // v2.30: the plan template (DXF seed) on Google Drive
    { const a = $('admCefSeed').value.trim(); if (driveId(a) && a.length <= 300) P.cefSeed = a; else delete P.cefSeed; } // ((templates, company CEF template) the CEF template on Google Drive)
    if (!P.poleTypes.length) delete P.poleTypes;
    const types = form.types.length ? form.types : D.types;
    P.inspTypes = (P.inspTypes || []).filter((x) => types.includes(x)); if (!P.inspTypes.length) P.inspTypes = [types[0]];
    for (const k of Object.keys(P.defects)) if (!P.defects[k].length) delete P.defects[k];
    if (!Object.keys(P.defects).length) P.defects = JSON.parse(JSON.stringify(DEF_CHECK));
    return P;
  }
  $('setDefCat').addEventListener('change', () => { if (admDraft) $('setDefItems').value = (admDraft.pol.defects[$('setDefCat').value] || []).join('\n'); });
  $('admAddCat').addEventListener('click', () => {
    if (!admDraft) return;
    const v = $('admNewCat').value.trim().replace(/\s+/g, ' ').slice(0, 40); if (!v) return;
    const have = Object.keys(admDraft.pol.defects).find((k) => k.toLowerCase() === v.toLowerCase());
    if (!have) { if (Object.keys(admDraft.pol.defects).length >= 20) { toast('At most 20 categories'); return; } admDraft.pol.defects[v] = []; }
    const name = have || v;
    $('setDefCat').innerHTML = Object.keys(admDraft.pol.defects).map((c) => `<option${c === name ? ' selected' : ''}>${C.xmlEsc(c)}</option>`).join('');
    $('setDefItems').value = admDraft.pol.defects[name].join('\n'); $('admNewCat').value = ''; $('setDefItems').focus();
  });
  $('setDefItems').addEventListener('change', () => {
    if (!admDraft) return;
    admDraft.pol.defects[$('setDefCat').value] = $('setDefItems').value.split('\n').map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 60);
  });
  function renderAdmDraft() {
    const box = $('admCos'); box.innerHTML = ''; // v2.23: read only: the sheet is the list
    if (!admDraft.co.length) box.innerHTML = '<p class="hint" style="margin:0">No companies yet: they are read from the online sheet.</p>';
    admDraft.co.forEach((c) => { const t = document.createElement('span'); t.textContent = c; if (normCo(c) === normCo(admDraft.pol.owner)) t.className = 'own'; box.appendChild(t); });
    const own = $('admOwner'), cur = admDraft.pol.owner || own.value || ''; // v2.23: the draft's admin company (the sheet's spelling) first
    own.innerHTML = '<option value="">Not set: every user may manage, add and verify</option>' + admDraft.co.map((c) => `<option${c === cur ? ' selected' : ''}>${C.xmlEsc(c)}</option>`).join('');
    if (cur && !admDraft.co.includes(cur)) own.value = '';
    admBarSoon(); // (beta 7.59)
    $('admRev').textContent = admDraft.rev ? `Saving makes version ${admDraft.rev + 1}${admDraft.newPin ? ' with the new admin PIN' : ''}. Phones that have version ${admDraft.rev} take it ${admDraft.src && S.onlineAdminKey ? 'from the online sheet by themselves' : 'with the join link or QR code'}.` : 'Saving makes version 1 of a new list.';
  }
  $('admChangePin').addEventListener('click', async () => {
    if (sheetV13()) { const n = await newPin13(); if (n) { admDraft.newPin = n; renderAdmDraft(); } return; } // (beta 7.85, settings 4.7)
    const p1 = await askPin('New admin PIN', 'Phones that take the next list version will need this PIN. Anyone who had the old PIN stops being an admin.'); if (p1 == null) return;
    if (!/^\d{4,8}$/.test(p1)) { toast('The PIN is 4 to 8 digits'); return; }
    const p2 = await askPin('Repeat the new PIN', ''); if (p2 == null) return;
    if (p1 !== p2) { toast('The two PINs do not match'); return; }
    admDraft.newPin = p1; renderAdmDraft(); toast('The new PIN takes effect when you send the list to all phones', 4000);
  });
  $('admSave').addEventListener('click', async () => { if (setup13) setup13.busy = true; try { await admSaveRun(); } finally { if (setup13) { setup13.busy = false; if ($('admin').hidden) setupShut(); else if (setup13.late) setupAway(); } } }); // ((beta 7.85) the key is kept until the list is out)
  new MutationObserver(() => { if ($('admin').hidden && setup13 && !setup13.busy) setupShut(); }).observe($('admin'), { attributes: true, attributeFilter: ['hidden'] });
  async function admSaveRun() {
    const fresh13 = !S.team; // (beta 7.85) a brand-new list
    const from13 = setupOn() && S.team && S.team.src ? S.team.src.url : ''; // (beta 7.86, gap 4) sent from Setup: the sheet's address before
    admDraft.name = $('admName').value.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!admDraft.name) { toast('Give the list a name, e.g. your office or project'); $('admName').focus(); return; }
    if (!admDraft.co.length) { toast('No companies yet: set the online sheet (URL, read key, admin key) and tap Sync.', 6000); admOpenFor('admUrl'); $('admCoRefresh').scrollIntoView({ block: 'center' }); return; }
    const url = $('admUrl').value.trim(), rkey = $('admReadKey').value.trim();
    if (url && !/^https:\/\/\S+$/.test(url)) { toast('The online sheet URL must start with https://'); return; }
    if (url && !rkey) { toast('Enter the read key from the sheet’s Settings tab, or clear the URL'); admOpenFor('admReadKey'); $('admReadKey').focus(); return; }
    if (admDraft.co.length > 300) { toast(`The list has ${admDraft.co.length} companies; the most is 300. Remove some, or keep the full list in the online sheet.`, 6000); return; }
    const P = readPolDraft();
    if (P.logos && !P.logos.left && !P.logos.right) delete P.logos;
    if (JSON.stringify(P).length > 60000) { toast('The list is too large to save: use smaller logo images (or fewer defect lines).', 6000); return; } // v2.23: phones refuse larger lists
    if (P.kmzPass && kmzHasKey(P.kmzPass)) { // v2.22: the KMZ password goes to every phone of the list
      const c = await ask('KMZ password holds your company key', 'The KMZ password is sent to every phone of the company list, contractors included. With your company key in it, any user could read the key and sign in to the online sheet as your company. Use a random password instead (nobody types it: the phones get it with the list)?',
        [{ label: 'Cancel', value: '' }, { label: 'Use a random password', value: 'rand', primary: true }, { label: 'Keep mine', value: 'keep' }]);
      if (!c) return;
      if (c === 'rand') { const old = P.kmzPass; P.kmzPass = suggestKmzPass(P.owner); $('admKmzPass').value = P.kmzPass; if (P.kmzOld) { P.kmzOld = P.kmzOld.filter((x) => x !== old); if (!P.kmzOld.length) delete P.kmzOld; } }
    }
    if (!P.owner) { const ok = await ask('No admin company', 'Without an admin company every user can change this list and verify deficiencies. Save anyway?'); if (!ok) return; }
    const PM = permForList(), permPay = permPayload(); // (beta 7.16, Permissions) what the list carries; what the online sheet is sent
    admDraft.src = url ? { url, key: rkey } : null;
    S.onlineAdminKey = $('admWriteKey').value.trim();
    busy('Signing the list…');
    try {
      // which key signs, and which key the new version carries
      const signer = { ...S.adminKey }; // the key this phone holds now: a brand-new list's key, a legacy per-person admin key, or the current list key
      let listKey = signer, prevKey = null, k = -1;
      const fresh = admDraft.newKey && !S.team; // a brand-new list is signed by its own key
      if (!fresh && (admDraft.newKey || admDraft.newPin)) { // migration from per-person keys, or a PIN change: the list gets a fresh key
        await newAdminKey(); listKey = { ...S.adminKey };
        const idx = admDraft.admins.findIndex((a) => a.k === signer.pub);
        if (idx >= 0) k = idx; // the legacy admin key signs the migration
        else { prevKey = signer.pub; k = -2; } // the previous list key signs the hand-over
      }
      const pin = admDraft.newPin || admPinCache;
      if (!pin) throw new Error('Admin PIN missing — close and open Manage again');
      const keyEnc = await encPriv(listKey.priv, pin);
      let chain = (S.team && S.team.id === admDraft.id && Array.isArray(S.team.chain) ? S.team.chain : []).slice(); // (beta 7.85) the steps from key to key
      if (listKey.pub !== signer.pub) { S.adminKey = signer; chain.push({ f: signer.pub, k: listKey.pub, s: await signText(chainText(admDraft.id, signer.pub, listKey.pub)) }); chain = chain.slice(-CHAIN_MAX); }
      const body = JSON.stringify({ t: 'polecam-team', v: 3, id: admDraft.id, name: admDraft.name, rev: admDraft.rev + 1, at: new Date().toISOString(),
        admins: admDraft.admins, key: listKey.pub, keyEnc: KE_APART, ...(prevKey ? { prevKey } : {}), ...(chain.length ? { chain } : {}), co: admDraft.co, /* v2.42.5: not in the list (keepListKe below) */ ...(admDraft.src ? { src: admDraft.src } : {}), pol: P,
        ...(PM ? { perms: PM } : {}) }); // (beta 7.16, Permissions) User permissions (older G-eSAA keep them and do not use them)
      if (!validTeam(JSON.parse(body))) throw new Error('This list cannot be saved: check the name, companies (up to 100 characters each), the form wording and the online sheet fields');
      S.adminKey = signer; const sig = await signText(body); // sign with the key the other phones trust…
      S.adminKey = listKey; // …then keep the key the new version carries
      S.team = { ...JSON.parse(body), b: body, s: sig, k }; (S.teamSeen = S.teamSeen || {})[S.team.id] = S.team.rev; admPinCache = pin; if (setupOn()) S.setupAk = S.onlineAdminKey ? await encPriv({ k: S.onlineAdminKey }, pin) : null; /* (beta 7.85) the sheet's Admin key: kept only locked with the PIN */ persist();
      keepListKe(keyEnc, S.team, true); // v2.42.5: the encrypted admin key stays on this phone (and goes to the sheet and to admin staff's invites)
    } catch (e) { busy(false); toast(e.message || String(e), 6000); return; }
    busy(false);
    { const q = admDraft && admDraft.sheet13; if (S.team.src && S.onlineAdminKey && q && svNum(q.sv) >= 2043013 && q.url === S.team.src.url && !(S.cloud && S.cloud.src === sheetUrl())) { S.cloud = { src: sheetUrl(), sv: q.sv, at: new Date().toISOString(), companies: [], admins: q.admins, tasks: [], packs: [] }; if (fresh13) S.made13 = S.team.id; /* (its maker: own13) */ persist(); } } // (beta 7.85) a new list: the first read may still be on its way
    await closeSheet(); afterTeamChange(); renderPoles();
    const viaSheet = !!(S.team.src && S.onlineAdminKey);
    if (S.team.src && S.onlineAdminKey && navigator.onLine) { // v2.15: the list reaches the sheet first, so the QR code can be the short one
      busy('Sending the list to the online sheet…');
      try { await pushPacksToSheet(S.team.src.url, P.packs || []); await pushPermsToSheet(S.team.src.url, permPay); await pushListToSheet(S.team.src.url); } finally { busy(false); } // ((beta 7.16, Permissions) the users changed: before the list)
      cloudSync(true);
    } else if (S.team.src) { pushPacksToSheet(S.team.src.url, P.packs || []).then(() => (S.onlineAdminKey && permPay ? (S.permPend = { url: S.team.src.url, ...permPay }, persist()) : null)).then(() => pushListToSheet(S.team.src.url)).finally(() => cloudSync(true)); } // ((beta 7.16, Permissions) offline: sent at the next sync)
    if (viaSheet && from13 && depOf(from13) !== depOf(S.team.src.url)) { toast(`Version ${S.team.rev} saved at the new address. Confirm your email there once: open Admin. Phones that joined with the old address need a new link.`, 9000); return; } // (beta 7.86, gap 4)
    if (viaSheet && sheetV13()) { toast(`Version ${S.team.rev} saved: phones take it from the online sheet by themselves.${admDraft && admDraft.newPin ? ' Setup asks the new PIN from now on.' : ''}`, 6000); return; } // (beta 7.85)
    if (viaSheet) { // v2.28: the online sheet carries the list: no join QR code after Save; invites are made per company
      const go = await ask(`Version ${S.team.rev} saved`, `Phones that joined get it from the online sheet by themselves.${admDraft.newPin ? ' Admins must enter the new PIN after taking it.' : ''}\n\nTo add users, make an invite for their company: Settings → company list → Invite a vendor (admin staff: Invite admin staff)${pol().owner ? ', or Admin settings › Setup → Invite a company\u2019s users (company keys)' : ''}.`,
        [{ label: 'OK', value: false }, { label: 'Make an invite', value: true, primary: true }]);
      if (go) (sheetV10() && isAdmin() ? openInvite(true) : $(!$('inviteVendor').hidden ? 'inviteVendor' : 'teamShare').click()); // v2.42
      return;
    }
    showTeamQr(`Version ${S.team.rev} saved. Send the join link or show this QR code to each user (admin staff: Share list with only your admin company ticked, so that their invite carries the admin key).${S.team.src && !S.onlineAdminKey ? ' Enter the sheet’s Admin key (Online Google Sheet) so phones update by themselves.' : ''}${admDraft.newPin ? ' Admins must enter the new PIN after taking it.' : ''}`);

  }
  /** Admin map packs (name | Drive link | MB), one per line. Only the Drive file id is kept, so the list and its QR stay small. */
  function parsePackLines(text) {
    const packs = [], bad = [];
    String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).forEach((l) => { // v2.35: # lines (packs.txt) skipped
      const parts = l.split(/\s*[|\t]\s*/), link = parts.find((x) => driveId(x)), d = link && driveId(link);
      if (!d) { bad.push(l.slice(0, 40)); return; }
      const name = (parts[0] && parts[0] !== link ? parts[0] : 'Map pack').slice(0, 60), mb = +String(parts.find((x, i) => i > 0 && x !== link && /^\d+(\.\d+)?\s*(mb)?$/i.test(x)) || '').replace(/[^\d.]/g, '') || 0;
      if (!packs.some((x) => x.d === d)) packs.push({ n: name, d, ...(mb ? { mb: Math.min(100000, Math.round(mb)) } : {}) });
    });
    return { packs: packs.slice(0, 30), bad }; // 30 at most: phones check the signed list (18 road packs leave 12 for map packs)
  }
  const packLines = (list) => (list || []).map((x) => `${x.n} | https://drive.google.com/file/d/${x.d}/view${x.mb ? ` | ${x.mb}` : ''}`).join('\n');
  $('admPacks').addEventListener('change', () => {
    const { packs, bad } = parsePackLines($('admPacks').value);
    const n = String($('admPacks').value || '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#') && driveId(l)).length;
    $('admPacksInfo').textContent = `${packs.length} map pack${packs.length === 1 ? '' : 's'}${n > packs.length ? ` · only the first 30 are kept (${n - packs.length} left out): the list holds 30 at most` : ''}${bad.length ? ` · not a Google Drive link: ${bad.join('; ')}` : ''}`;
  });
  /** With the online sheet connected and its admin key on this phone, the MapPacks tab follows the list (users then see them after Sync). */
  function renderOrgBox(create) {
    const t = S.team, tied = !!(ORG && t && ORG.id === t.id), stale = tied && ORG.key && ORG.key !== t.key && ORG.key !== t.prevKey, led = stale && (t.chain || []).some((x) => x.f === ORG.key); // ((beta 7.85) led: phones with this version follow the steps)
    $('admOrgBox').hidden = !!create || !t || !t.key;
    $('admOrgInfo').textContent = led ? 'The admin PIN changed since org.json was made. New phones with version 2.45.87 or later still join; older ones cannot until you download it again and replace it on the website.' : stale ? 'The admin PIN changed since org.json was made: download it again and replace it on the website, or new users cannot join.'
      : tied ? `This app is tied to “${t.name}”.` : ORG ? `This app is tied to another list (“${ORG.name}”).` : 'Not tied yet: anyone who opens the app can still create a separate list of their own (it never changes yours).';
  }
  $('admOrg').addEventListener('click', () => guard(async () => {
    if (!S.team || !S.team.key) { toast('Save the list first'); return; }
    const web = webBase();
    const o = { app: 'PoleCam', type: 'polecam-org', id: S.team.id, name: S.team.name, key: S.team.key, ...(web ? { web } : {}), ...(S.team.src ? { src: { url: S.team.src.url } } : {}) };
    await shareFile(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), 'org.json', 'application/json');
  }, 'org.json not made'));
  /** The signed list goes to the sheet too (v2.9 script): phones that read the sheet take each new version by themselves. */
  async function pushListToSheet(url) {
    if (!url || !S.onlineAdminKey || !S.team) return;
    try {
      const list = await packShare('PCT', { b: S.team.b, s: S.team.s, k: S.team.k });
      const j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: S.onlineAdminKey, action: 'setList', list, id: S.team.id, rev: S.team.rev, ...(listKeyEnc() && keApart(S.team) ? { ke: listKeyEnc() } : {}), /* v2.42.5 */ dxfSeed: driveId(pol().dxfSeed || '') || '', cefSeed: driveId(pol().cefSeed || '') || '' }) }); // v2.32: and its plan template; ((templates, company CEF template) and its CEF template: sheet script v2.43.6)
      if (!j || !j.ok) throw new Error(j && j.error === 'action' ? 'update the Apps Script in the sheet (v2.9) so phones get the list from it' : j && j.error === 'same version' ? `another admin phone already saved version ${S.team.rev} with other changes: update this ${DEV}'s list (tap Sync), then save your change again` : (j && j.error) || 'no answer'); // v2.42.4: same version
      LOG.info('sheet.list', { rev: S.team.rev }); S.sheetListAt = { url, id: S.team.id, rev: S.team.rev }; persist();
    } catch (e) { LOG.warn('sheet.list.fail', errInfo(e)); toast(`The list was not sent to the online sheet: ${e.message || e}. Phones still get it from the join link or QR code.`, 7000); }
  }
  /** Which version of this phone's list the online sheet holds (for the short join QR code). */
  async function noteSheetList(url, text) {
    if (typeof text !== 'string' || !S.team) return;
    try { const p = await unpackShare(text), b = p && p.kind === 'PCT' ? JSON.parse(p.obj.b) : null; if (b && b.id === S.team.id) { S.sheetListAt = { url, id: b.id, rev: b.rev }; persist(); } } catch (e) { /* not a list */ }
  }
  /** A short join code (#jq=…): the list is downloaded from the online sheet it names and taken only when it is the list the
      code names, signed with the key the code names. */
  const jqDecode = (code) => { try { return JSON.parse(new TextDecoder().decode(b64u.dec(code))); } catch (e) { return null; } };
  async function joinShort(o, sw, quiet) { // v2.42.6: o: a jq= code read, or a j= link {s, r, f}
    const url = o && (o.s ? `https://script.google.com/macros/s/${o.s}/exec` : String(o.u || ''));
    if (!o || !o.f || !/^https:\/\/[^\s]+$/.test(url || '')) { toast('That QR code is not a G-eSAA join code, or it is damaged. Ask your admin for the join link.', 5500); return false; }
    if (!cryptoOk()) return false;
    if (!navigator.onLine) { toast('This short QR code needs internet once to download the company list. Connect and scan again, or ask your admin for the full code or the join link.', 7000); return false; }
    busy('Getting the company list…');
    let j = null;
    try { j = await cloudRequest({ url, key: o.r || '' }, null, { join: true }); } catch (e) { j = { ok: false, error: e.message || String(e) }; } finally { busy(false); }
    if (!j || !j.ok || typeof j.list !== 'string') {
      toast(j && j.error === 'company key' ? 'This organisation joins with company keys: ask your admin or a coworker for an invite.' : `The company list could not be downloaded${j && j.error ? ` (${j.error})` : ''}. Ask your admin for the join link.`, 7000);
      return false;
    }
    return takeSheetList(url, j.list, o.f, o.i, sw, quiet);
  }
  /** The list a short link downloaded: taken only when it is signed with the key the link names (its print: 16 characters in a
      jq= code, the first 12 in the v2.42.6 links) and, for a jq= code, it is the list the code names. */
  async function takeSheetList(url, list, fp, id, sw, quiet) {
    let p = null, body = null;
    try { p = await unpackShare(list); body = p && p.kind === 'PCT' ? JSON.parse(p.obj.b) : null; } catch (e) { body = null; }
    // v2.42.6: the key that SIGNED it (as acceptTeam finds it) must be the one the link names; an update of this phone's own list
    // signed by a legacy admin key is checked by acceptTeam against the keys this phone trusts
    const k = p && p.obj ? p.obj.k : null, signer = !body ? '' : k === -1 ? body.key : k === -2 ? body.prevKey : Number.isInteger(k) && Array.isArray(body.admins) && body.admins[k] ? body.admins[k].k : '';
    const f = String(fp || ''), mine = Number.isInteger(k) && k >= 0 && !!(S.team && body && S.team.id === body.id);
    if (!body || (id && body.id !== id) || f.length < 12 || !(mine || (signer && (await keyPrint(signer)).startsWith(f)))) { toast('Not accepted: the list in the online sheet is not the one this link or QR code names. Ask your admin for a new one.', 7000); return false; }
    teamSwitch = !!sw || !S.team;
    let ok = false;
    try { ok = await importTeamText(list, quiet ? { quiet: true } : undefined); } finally { teamSwitch = false; }
    if (ok && S.team && S.team.id === body.id && S.team.rev === body.rev) { S.sheetListAt = { url, id: body.id, rev: body.rev }; persist(); } // v2.26: this phone's invites are short too
    return ok;
  }
  /** v2.42.6: a short invite (i=) or move (m=) link: the online sheet it names answers with the list and the invite's companies, or
      the user's details (once). null (with a message) when it cannot. */
  async function sheetShort(kind, dep, code, fp) {
    const url = `https://script.google.com/macros/s/${dep}/exec`, mvK = kind === 'm';
    if (!cryptoOk()) return null;
    if (!navigator.onLine) { toast(`This ${mvK ? 'move' : 'invite'} link needs internet: connect and open it again.`, 6000); return null; }
    busy(mvK ? 'Getting your details…' : 'Getting the invite…');
    let j = null;
    try { j = await cloudRequest({ url }, null, mvK ? { mvc: code } : { inv: code }); } catch (e) { j = { ok: false, error: e.message || String(e), none: true }; } finally { busy(false); }
    const e = j && j.error;
    if (!j || !j.ok || (mvK ? typeof j.mv !== 'string' || !/^[A-Za-z0-9_-]{8,6000}$/.test(j.mv) : typeof j.list !== 'string')) {
      LOG.warn('link.short.fail', { kind, err: String(e || 'answer').slice(0, 60) });
      if (!mvK && j && (j.none || (j.now && e))) { await no13(inv13Say(j.none ? '' : e, { by: s100(j.by, 80), max: j.max })); return null; } // ((beta 7.85, 3.4) the sheet's script v2.43.13: why, and whom to ask, before any form)
      toast(e === 'key' || e === 'action' ? 'The online sheet cannot read this short link (its script is older than v2.42.6): ask your admin to update it, or for a new link.'
        : mvK ? (e === 'move' ? `This move link was used already, or is older than 6 hours: make a new one on the old phone (Settings → Move to another ${DEVO}).` : `Your details could not be downloaded${e ? ` (${e})` : ''}. Try again, or make a new link on the old phone.`)
          : e === 'expired' ? `This invite ended${j.until ? ` on ${dayText(j.until)}` : ''}. Ask for a new one.` : e === 'closed' ? 'This invite was stopped. Ask for a new one.' : e === 'used' ? `This invite has been used by ${+j.max || 50} people. Ask for a new one.` : e === 'invite' ? 'The online sheet does not know this invite: ask for a new one.'
            : `The invite could not be downloaded${e ? ` (${e})` : ''}. Try again, or ask for a new invite.`, 7000);
      return null;
    }
    LOG.info('link.short', { kind });
    return { url, fp, list: typeof j.list === 'string' ? j.list : '', mv: mvK ? j.mv : '', any: !!j.any, cos: Array.isArray(j.cos) ? j.cos.map((c) => s100(c)).filter(Boolean).slice(0, 50) : [],
      ...(j.role === 'coord' || j.role === 'fp' ? { role: j.role, tc: s100(j.tc, 120).toLowerCase(), tcName: s100(j.tcName, 80) } : {}), // (beta 7.24, team setup) a Coordinator or Field partner link (sheet v2.43.8)
      ...(!mvK && typeof j.joined === 'number' ? { v10: true, by: s100(j.by, 80), until: s100(j.until, 30), joined: Math.max(0, j.joined | 0), max: Math.max(0, +j.max || 0) } : {}), ...(!mvK && KIND13[j.kind] ? { kind: j.kind, end: s100(j.end, 40), now: s100(j.now, 40), tcName: s100(j.tcName, 80) } : {}) }; // (beta 7.59, invites) script v2.43.10 ((beta 7.85) v2.43.13: as what)
  }
  /** A newer version of this phone's list, read from the sheet, is taken when it is signed with the admin PIN. */
  async function applySheetList(text) {
    if (!text || !S.team) return false;
    let p = null, body = null;
    try { p = await unpackShare(text); body = p && p.kind === 'PCT' ? JSON.parse(p.obj.b) : null; } catch (e) { return false; }
    if (!body || body.id !== S.team.id || !(body.rev > S.team.rev)) return false;
    const url = S.team.src && S.team.src.url;
    try {
      const r = await acceptTeam(p.obj, false);
      if (!r.ok) return false;
      LOG.info('list.fromSheet', { rev: body.rev }); toast(`Company list updated from the online sheet: version ${body.rev}`, 4000);
      return !S.team.src || S.team.src.url !== url ? 'moved' : true;
    } catch (e) { LOG.warn('list.fromSheet.fail', { rev: body.rev, msg: String(e.message || e).slice(0, 160) }); return false; }
  }
  async function pushPacksToSheet(url, packs, quiet) { // true: taken ((beta 7.86) quiet: Admin's own line says it)
    if (!url || !admKeyed()) return false;
    try {
      const j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...admBody({}), action: 'setPacks', packs: packs.map((x) => ({ name: x.n, link: `https://drive.google.com/file/d/${x.d}/view`, sizeMB: x.mb || '' })) }) });
      if (!j || !j.ok) throw new Error(j && j.error === 'action' ? 'update the Apps Script in the sheet (new version) to send map packs' : (j && j.error) || 'no answer');
      LOG.info('sheet.packs', { n: packs.length }); return true;
    } catch (e) { LOG.warn('sheet.packs.fail', errInfo(e)); if (!quiet) toast(`Map packs not written to the online sheet: ${e.message || e}. Phones still get them with this list version.`, 7000); return false; }
  }
  $('teamManage').addEventListener('click', () => openAdmin('manage'));
  $('teamCreate').addEventListener('click', () => openAdmin('create'));
  $('pfCreate').addEventListener('click', () => {
    if ($('pfName').value.trim().length < 3) { const f = pfErrs({ pfName: 'Enter your full name, e.g. Juan Dela Cruz.' }); toast('Enter your full name first', 3500); if (f) f.scrollIntoView({ block: 'center' }); $('pfName').focus(); return; }
    pfErrs({}); openAdmin('create');
  });
  /** PIN prompt (the askBox with a password field). */
  function askPin(title, text, o) {
    const x = o || {};
    $('pinTitle').textContent = title; $('pinText').textContent = text || ''; $('pinInput').value = '';
    $('pinCode').hidden = !x.code; $('pinCode').textContent = x.code || ''; $('pinInput').placeholder = x.placeholder || '4 to 8 digits'; $('pinInput').maxLength = x.max || 8; $('pinInput').inputMode = x.text ? 'text' : 'numeric'; // v2.22: a request code shown large
    $('pinInput').type = x.plain ? 'text' : 'password'; $('pinInput').autocomplete = x.plain ? 'one-time-code' : 'off'; // v2.42.18: an emailed code, shown as typed
    return new Promise((res) => {
      const done = (v) => { $('pinBox').hidden = true; $('pinYes').onclick = $('pinNo').onclick = $('pinLater').onclick = null; res(v); }; $('pinLater').hidden = !x.later; $('pinLater').onclick = () => done('later'); // ((beta 7.85) Later: a field partner without signal for the 6 digits)
      $('pinYes').onclick = () => done($('pinInput').value.trim()); $('pinNo').onclick = () => done(null);
      $('pinBox').hidden = false; setTimeout(() => $('pinInput').focus(), 50);
    });
  }

