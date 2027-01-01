  /* ================= (beta 7.57) project folders =================
     The owner (13 Dec): "Let users organize projects in folders (new, rename, delete). Folders can hold folders. Users can move one or several
     projects or folders into a folder by dragging (mouse, pen, long-press drag on phones) … Add Cut and Paste to each project's and folder's
     menu … and a 'Move to folder…' entry for phones. Folders open and close, remember their state … Deleting a folder asks first and moves its
     projects up one level; it never deletes projects. Search finds projects inside folders (closed too) and shows where each one is."
     The folders are on this phone only: S.projFolders = [{ id, name, parent, open }] and S.meta[project].folder = a folder's id, kept with the
     settings. A project's name and its records are never touched. A share does not carry the folder; a project's backup does (pfMetaOut), so a
     restore on another phone makes its folders again. The logic with no screen: modules/projfold/projfold.js (GeProjFold).
     The same rows, picks, drag and menu in both lists: Projects (#taskList, on a phone and a computer) and the Projects pane of a computer
     (#ppRows), in the way and the look of the Globe's Layers (nothing of the Globe's files is changed). Until a folder is made both lists are
     as before, with one "New folder" button each. Nothing of a name goes to the app log: kinds and counts only. */
  const PF = window.GeProjFold, PF_IND = 6; // (rows are set in six levels at most: deeper folders line up with the sixth)
  const PF_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  let pfSel = new Set(), pfAnchor = '', pfClip = null, pfSelMode = false, pfMenuBack = null;
  const pfDnd = { armed: false, on: false, pid: null, type: '', box: null, key: '', keys: [], x0: 0, y0: 0, x: 0, y: 0, lp: 0, tick: 0, scr: null, at: null, ghost: null, line: null, just: 0 };
  const pfOn = () => Array.isArray(S.projFolders) && S.projFolders.length > 0;
  /** The folders on this phone, made safe. The folders a restored backup carried (pfPath, see pfMetaOut) are made again here. */
  function pfList() {
    let ch = false; if (!Array.isArray(S.projFolders)) S.projFolders = [];
    for (const n of Object.keys(S.meta || {})) { const m = S.meta[n]; if (m && typeof m === 'object' && 'pfPath' in m && PF.adopt(S.projFolders, m)) ch = true; }
    const c = PF.clean(S.projFolders); if (c.changed) { S.projFolders = c.list; ch = true; }
    if (ch) persist();
    return S.projFolders;
  }
  /** A project's details as its file carries them. Its backup (no prefix) carries the folders it is in, the outermost first (pfPath): the only
      backup is a project's, so this is how a restore on a new phone gets the folders back. The data inside a shareable KMZ carries no folder
      (a share never does: the project lands at the top of the other phone's list). */
  function pfMetaOut(name, pre) {
    const m = { ...pmeta(name) }; delete m.pfPath;
    const P = pre ? null : PF.pathOut(pfList(), S.meta || {}, name);
    if (P) m.pfPath = P; else delete m.folder;
    return m;
  }
  /* (beta 7.66, B5) The app's folders: Territory › project folder (one per project, by its details: GeProjFold.keyOf) › its tasks. They are 7.57
     folders with a mark (auto), so every action of 7.57 works on them. S.pfAuto: { on, at, seen: { name: 1 } (the projects filed, or there when it
     began: a task moved by hand stays where it was put), note: [projects, folders] (the notice of the move-over, until OK or Put them back) }.
     Put them back: { on: false, back: true } (kept: nothing is filed by itself until Sort into project folders). A phone with projects from before
     7.66 is moved over once, at start (the notice waits at the top of Projects); a phone with none starts with it on. Nothing of a name goes to the app log. */
  let pfBooted = false;
  const pfAutoOn = () => !!(S.pfAuto && S.pfAuto.on);
  /** Where the app files a project: its territory, its project folder's key and name. */
  function pfAutoInfo(n) {
    const kind = PF.taskKind(pmeta(n)), o = PF.innerOf(n, kind), d = siteDetailsOf(n);
    return { terr: ppTerr(n) || '', key: PF.keyOf(d, pmeta(n).taskId, n), name: PF.folderName(d, PF.AUTO_MAX) || (o && o.folder) || n };
  }
  /** The app's filing, before Projects or its pane is drawn: the move-over once; then each new project (made here, received, restored) filed;
      the app's folders left empty taken away. Returns true when something changed. */
  function pfAutoRun() {
    if (!pfBooted) return false;
    pfAddedRun(); // ((beta 7.67) the day each one came: with the app's folders or without)
    const A = S.pfAuto; if (A && !A.on) return false;
    const names = allProjects(), L = pfList(); S.meta = S.meta || {};
    if (!A) {
      const r = PF.autoFile(L, S.meta, names, pfAutoInfo);
      S.pfAuto = { on: true, at: new Date().toISOString(), seen: Object.fromEntries(names.map((n) => [n, 1])), ...(r.projects ? { note: [r.projects, r.folders] } : {}) };
      LOG.info('pfold.auto.moveover', { projects: r.projects, folders: r.folders, hand: L.filter((f) => !PF.isAuto(f)).length });
      persist(); return true;
    }
    let ch = false; A.seen = A.seen && typeof A.seen === 'object' ? A.seen : {};
    const fresh = names.filter((n) => !A.seen[n]);
    if (fresh.length) { const r = PF.autoFile(L, S.meta, names, pfAutoInfo, (n) => !A.seen[n]); fresh.forEach((n) => { A.seen[n] = 1; }); ch = true; LOG.info('pfold.auto.file', { projects: r.projects }); }
    const here = new Set(names); for (const n of Object.keys(A.seen)) if (!here.has(n)) { delete A.seen[n]; ch = true; }
    if (PF.autoPrune(L, S.meta, names)) ch = true;
    if (ch) persist();
    return ch;
  }
  /* (beta 7.67, the owner: "add a date added sorting", "date added" on the folder) The day each project came to this phone or computer (made here,
     received, restored): S.pfAdded = { name: date }, this phone's own (never in a share or a backup). No date was kept before 7.67: a project from
     then has the day of its first record or its start date, with "~" before it, and reads "Started", not "Added"; with neither, no date. */
  function pfAddedRun() {
    if (!pfBooted) return false;
    const first = !S.pfAdded || typeof S.pfAdded !== 'object' || Array.isArray(S.pfAdded), A = first ? (S.pfAdded = {}) : S.pfAdded; let ch = first, F = null;
    for (const n of allProjects()) {
      if (typeof A[n] === 'string') continue; ch = true;
      if (!first) { A[n] = new Date().toISOString(); continue; }
      if (!F) { F = new Map(); for (const p of points) { const c = String(p.created || p.takenAt || ''); if (c && (!F.has(p.project) || c < F.get(p.project))) F.set(p.project, c); } }
      const m = pmeta(n), t = [F.get(n), m.startDate, m.date].filter(Boolean).map(String).sort()[0] || ''; A[n] = t ? `~${t}` : '';
    }
    if (ch) persist(); return ch;
  }
  const pfAddedOf = (n) => String((S.pfAdded || {})[n] || '').replace(/^~/, '');
  /** Of these tasks, "Added 12 Dec 2026" (or "Started …") by the one that came first; '' with no date. */
  function pfAddedText(T) {
    let b = ''; for (const n of T) { const v = String((S.pfAdded || {})[n] || ''); if (v && (!b || pfAddedOf(n) < b.replace(/^~/, ''))) b = v; }
    const s = b.replace(/^~/, ''), d = new Date(s.length === 10 ? `${s}T12:00:00` : s);
    return !s || isNaN(d) ? '' : `${b[0] === '~' ? 'Started' : 'Added'} ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }
  /* (beta 7.67, the owner: "put the new project on the very top") The project just made with New project: S.pfTop = { n, at }. Its folder (and the
     territory it is in) is first in Projects whatever the sort, marked New, until another one is made, a sort is chosen, or a day has passed. */
  const pfTopName = () => { const t = S.pfTop; return t && t.n && Date.now() - Date.parse(t.at) < 86400000 && allProjects().includes(t.n) ? t.n : ''; };
  function pfTopSet(name) {
    S.pfTop = { n: name, at: new Date().toISOString() }; pfAddedRun(); pfAutoRun();
    for (const f of PF.path(pfList(), PF.folderOf(pfList(), S.meta || {}, name))) PF.setOpen(S.projFolders, f.id, true); // (the folders it is in: open, so it is seen)
    persist(); if (!deskOn() || !ppState().open) return;
    $('ppQ').value = ''; ppRows(); $('ppBody').scrollTop = 0;
  }
  /** The order of the folders in the list: '' (Projects: as they are kept, the project just made first), or the pane's sort. tOf(name): its last edit
      or, sorted by date added, the day it came. Last edit and name keep the territories T1 … T8; date added puts the one with the newest first. */
  function pfFoldSort(sort, tOf) {
    const L = pfList(), M = S.meta || {}, top = pfTopName(), topIds = new Set(PF.path(L, top ? PF.folderOf(L, M, top) : '').map((f) => f.id));
    if (!sort) return PF.folderSort({ topIds }); if (sort === 'name') return PF.folderSort({ topIds, val: (f) => f.name, text: true });
    const add = /^added/.test(sort), up = sort === 'old' || sort === 'addedOld', V = new Map(), put = (id, v, less) => { const w = V.get(id); if (v && (!w || (less ? v < w : v > w))) V.set(id, v); };
    for (const n of allProjects()) for (const f of PF.path(L, PF.folderOf(L, M, n))) if (f.auto === 'proj') put(f.id, tOf(n), add); // (a project folder: its newest edit; the day its first task came)
    if (add) for (const f of L) if (f.auto === 'proj') for (const g of PF.path(L, f.id)) if (g.auto === 'terr') put(g.id, V.get(f.id), up);
    return PF.folderSort({ topIds, val: (f) => V.get(f.id), dir: up ? 1 : -1, terr: add });
  }
  /** At start, once the records are read: a phone with no project begins with the app's folders on (no notice); one with projects is moved over
      then (the notice waits at the top of Projects); projects that came meanwhile are filed. */
  function pfAutoBoot() { pfBooted = true; if (S.pfAuto == null && !allProjects().length) { S.pfAuto = { on: true, at: new Date().toISOString(), seen: {} }; pfAddedRun(); persist(); } else pfAutoRun(); const A = S.pfAdded || {}, here = new Set(allProjects()); for (const n of Object.keys(A)) if (!here.has(n)) delete A[n]; } // (the move-over at start, before anything reads a project's details)
  /** A project renamed: it stays where it is (the new name is not filed again). */
  function pfAutoRenamed(old, name) { const D = S.pfAdded; if (D && D[old] != null) { D[name] = D[old]; delete D[old]; } if (S.pfTop && S.pfTop.n === old) S.pfTop.n = name; const A = S.pfAuto; if (A && A.seen) { delete A.seen[old]; A.seen[name] = 1; } }
  /** Put them back: only the app's folders go (their projects to the top of the list; the user's folders in them too). Kept: nothing is filed by
      itself until Sort into project folders. */
  function pfAutoBack() {
    const s = pfSnap(), n = PF.autoUndo(pfList(), S.meta || {});
    S.pfAuto = { on: false, at: new Date().toISOString(), back: true }; pfSel = new Set(); pfClip = null;
    persist(); pfRefresh(); pfDid('folders put back', { s }); LOG.info('pfold.auto.back', { folders: n });
    toast('Put back as they were. Sort into project folders (at the top of the list) files them again.', 4200, 'Put back');
  }
  /** Sort into project folders: the app's filing on again (the projects in the user's folders stay there). */
  function pfAutoSort() {
    const names = allProjects(), L = pfList(), s = pfSnap(); S.meta = S.meta || {};
    const r = PF.autoFile(L, S.meta, names, pfAutoInfo);
    S.pfAuto = { on: true, at: new Date().toISOString(), seen: Object.fromEntries(names.map((n) => [n, 1])) };
    persist(); pfRefresh(); pfDid('sorted into folders', { s }); LOG.info('pfold.auto.sort', { projects: r.projects, folders: r.folders });
    toast(r.projects ? `${pfPl(r.projects, 'project')} in ${pfPl(r.folders, 'project folder')}` : 'Every project is in a folder already', 3000);
  }
  /** The notice of the move-over (#pfMoveNote), at the top of Projects until OK or Put them back. */
  function pfNoteRender() {
    const box = $('pfMoveNote'); if (!box) return;
    const nt = pfAutoOn() && Array.isArray(S.pfAuto.note) ? S.pfAuto.note : null; box.hidden = !nt; if (!nt) return;
    const [p, f] = nt;
    $('pfMoveTx').textContent = `${p === 1 ? 'Your project is' : `Your ${p} projects are`} now in ${f === 1 ? 'a project folder' : `${f} project folders`}. Nothing was renamed or changed inside ${p === 1 ? 'it' : 'them'}. Folders you made yourself stay as they are.`;
  }
  const pfAutoF = (id) => pfList().find((f) => f.id === id && PF.isAuto(f)) || null;
  /** The tasks of a project folder (the ones in its folders too), the newest kind first: FAT, Defects, PAT, As-Built, Audit, CEF-Plan, As-Plan. */
  function pfTasksIn(id) {
    const L = pfList(), ids = PF.under(L, id);
    return allProjects().filter((n) => ids.has(PF.folderOf(L, S.meta || {}, n))).sort((a, b) => PF.ORDER.indexOf(PF.taskKind(pmeta(b))) - PF.ORDER.indexOf(PF.taskKind(pmeta(a))) || b.localeCompare(a));
  }
  /** A task's label on its row inside a project folder: "As-Built 2" (its own name when it has no inner name, or when two would read the same). */
  /** (B8.5) A task's row in its project folder: its photos, and how many it shares with each other task of the folder. */
  function pfPhotoLine(name) {
    const mine = phOfTask(name); if (!mine.size) return '';
    const fid = PF.folderOf(pfList(), S.meta || {}, name), sh = [];
    if (fid) for (const n of pfTasksIn(fid)) { if (n === name) continue; const o = phOfTask(n); let k = 0; for (const x of mine) if (o.has(x)) k++; if (k) sh.push(`${k} with ${pfTaskLabel(n, true)}`); }
    return `${pfPl(mine.size, 'photo')}${sh.length ? ` · shared: ${sh.join(', ')}` : ''}`;
  }
  /* (beta 7.68) a project from before 7.66 too (it has a name of its own): "As-Plan"; with another of that kind beside it, its own name after it. */
  function pfTaskLabel(n, inProj) {
    if (!inProj) return n;
    const kind = PF.taskKind(pmeta(n)), o = PF.innerOf(n, kind); if (o) return PF.taskLabel(kind, o.n);
    const fid = pmeta(n).folder || '', b = PF.taskLabel(kind, 1);
    return fid && !allProjects().some((x) => x !== n && pmeta(x).folder === fid && PF.taskKind(pmeta(x)) === kind) ? b : `${b} · ${n}`;
  }
  /** The details card of a project folder (#pfInfo): Territory, Project Name, Serial Number, PLA ID, Site name, sheet ID, its tasks, photos. */
  function pfInfoOpen(id) {
    const f = pfAutoF(id); if (!f) return;
    const T = pfTasksIn(id), n0 = T[0] || '', d = n0 ? siteDetailsOf(n0) : {}, m0 = n0 ? pmeta(n0) : {};
    const terr = (pfList().find((x) => x.id === f.parent && x.auto === 'terr') || {}).key || (n0 ? ppTerr(n0) : '');
    const rows = [['Territory', terr || '—'], ['Project Name', d.proj], ['Serial Number', d.serial], ['PLA ID', d.pla], ['Site name', d.site], ['Sheet ID', m0.taskId], ['Tasks', T.map((n) => pfTaskLabel(n, true)).join(', ') || '—'], ['Date added', pfAddedText(T).replace(/^Added /, '') || '—'], ['Photos', 'Counting…']];
    const box = $('pfInfoRows'); box.innerHTML = ''; let phDd = null;
    for (const [k, v] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v || '—'; box.append(dt, dd); if (k === 'Photos') { phDd = dd; dd.id = 'pfInfoPh'; } }
    phStats(T).then((P) => { if (phDd && phDd.isConnected) phDd.textContent = `${P.kept} kept once, ${fmtMB(P.keptB)}${P.re ? `; ${P.re} reused between tasks saves ${fmtMB(P.reB)}` : ''}`; }, () => { if (phDd) phDd.textContent = '—'; }); // ((B8.5) each photo once: the tasks share them
    $('pfInfoT').textContent = f.name; $('pfInfo').dataset.id = id; $('pfInfo').hidden = false; $('pfInfoX').focus({ preventScroll: true });
    LOG.info('pfold.info', { tasks: T.length });
  }
  const pfInfoClose = () => { if ($('pfInfo').hidden) return false; $('pfInfo').hidden = true; return true; };
  /** (beta 7.66, B5.5) Open on the map: that task made the open one (as Open in the pane) and the map shown. */
  async function pfMapOpen(name) {
    pfMenuClose(); ppMenuClose();
    if (routeMode) { toast('Finish the cable first: tap Done', 3000); return false; }
    if (!name || !allProjects().includes(name)) return false;
    if (name !== S.project) { if (deskOn()) ppOpen(name); else openTask(name); }
    if (S.project !== name) return false;
    if (!(cefHooks.isCef && cefHooks.isCef(name))) { await closeAll(); fitProject(); }
    LOG.info('pfold.map', { kind: PF.taskKind(pmeta(name)) }); return true;
  }
  /** (beta 7.66, B12) The pencil and Open in Drawing: that task made the open one and the Drawing opened on it; tab 'cef' or 'splice' opens its
      CEF plan or its splicing. Not while a cable is drawn. A CEF-Plan task opens its plan. */
  /** (beta 7.73) an ODN task's network from the Projects pane (its row, ⋯ and right-click): the ODN network page, or Auto design / Link like a planner at once. The task is opened first. */
  async function pfOdn(name, how) {
    pfMenuClose(); ppMenuClose(); if (routeMode) { toast('Finish the cable first: tap Done', 3000); return false; } if (!name || !allProjects().includes(name) || !isOdn(name)) return false; const was = S.project;
    if (name !== was) { if (deskOn()) ppOpen(name); else openTask(name); } if (S.project !== name) return false; if (name !== was) await tutWait(150);
    LOG.info('pfold.odn', { how: how || 'page' }); await closeAll(); if (how) await odlStart(how); else odnOpen(); return true;
  }
  const pfOdnRows = (n) => (isAcc(n) || !isOdn(n) ? [] : [{ t: 'ODN network…', do: () => pfOdn(n) }, ...(svPurpose(n) === 'As-plan' ? [{ t: 'Auto design…', do: () => pfOdn(n, 'auto') }, { t: 'Link like a planner…', do: () => pfOdn(n, 'link') }] : [])]);
  const pfCanDraw = (n) => !isAcc(n) && (BOQ_PURPOSES.includes(svPurpose(n)) || !!(cefHooks.isCef && cefHooks.isCef(n)));
  async function pfDraw(name, tab) {
    pfMenuClose(); ppMenuClose();
    if (routeMode) { toast('Finish the cable first: tap Done', 3000); return false; }
    if (!name || !allProjects().includes(name)) return false;
    const was = S.project, cefP = !!(cefHooks.isCef && cefHooks.isCef(name));
    if (name !== was) { if (deskOn()) ppOpen(name); else openTask(name); }
    if (S.project !== name) return false;
    if (name !== was) await tutWait(150); // (the task just opened: its spans made cables first (projOpened), which its splicing needs)
    LOG.info('pfold.draw', { tab: tab || 'plan', kind: PF.taskKind(pmeta(name)) });
    if (cefP && (tab === 'cef' || !tab)) { if (name !== was) return true; await closeAll(); return cefHooks.open ? cefHooks.open(name) : cefOpen(name); } // (a CEF-Plan task: openTask opened its plan already)
    if (tab === 'splice') { await closeAll(); return spliceOpen(name); }
    await closeAll(); $('drawBtn').click(); pfTabs();
    if (tab === 'cef') { for (let i = 0; i < 60 && $('drawing').hidden; i++) await tutWait(100); if (!$('drawing').hidden) pfCefTab(name); } // (an As-Plan's or As-Built's CEF plans are its site pins': the Drawing, its sites and their plans)
    return true;
  }
  /** (B12) The CEF plan tab of a survey's Drawing: its site pins and their CEF plans (the Drawing's CEF list, each opened over the Drawing). */
  function pfCefTab(name) {
    if (drawCefOn()) { drawCefMenu(true); return true; }
    toast(isAcc(name) ? 'No CEF plan in this task.' : 'No CEF plan yet: a CEF plan is made on a site pin. Add the site to the plan first.', 5000); return false;
  }
  /* (beta 7.66, B12) The Drawing of an As-Plan or As-Built has tabs in its header, in the title's place (a computer has both): Plan, CEF plan and
     Splicing of that task, opened over the Drawing (back comes to it). ((beta 7.69, navigation 3) whichever way the Drawing was opened: until 7.68
     only by a task's pencil or Open in Drawing; each with its dot, green made or ready, amber not made yet or not finished: splDots) */
  const planTabsOn = (name) => !!name && allProjects().includes(name) && !isAcc(name) && BOQ_PURPOSES.includes(svPurpose(name));
  function pfTabs() {
    const el = $('drwTabs'); if (!el) return; const on = (stack.includes('drawing') || (SP.on && SP.panes.includes('drawing'))) && planTabsOn(S.project);
    el.hidden = !on; $('drawSplit').hidden = !on; splitBtnAt(); $('drawing').querySelector('header').classList.toggle('pf-tabs', on);
  }
  $('drwTabs').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-tab]'); const name = S.project; if (!b || !planTabsOn(name)) return;
    const t = b.dataset.tab; if (t === 'plan') return;
    LOG.info('pfold.draw.tab', { tab: t });
    if (t === 'cef' && !$('drawCefMenu').hidden) { drawCefMenu(false); return; } // (again: the list closes)
    if (t === 'cef') guard(() => (cefHooks.isCef && cefHooks.isCef(name) ? cefOpen(name) : pfCefTab(name)), 'CEF plan not opened'); else { drawCefMenu(false); $('drawMapMenu').hidden = true; guard(() => spliceOpen(name), 'Splicing not opened'); }
  });
  try { new MutationObserver(pfTabs).observe($('drawing'), { attributes: true, attributeFilter: ['hidden'] }); } catch (e) { /* (the tabs then follow the next drawing: splDrawSync) */ }
  /** The next task offered in a task's menu (B7, B9): none until then. */
  function pfNextRows(name) { return typeof pfNextHook === 'function' ? pfNextHook(name) : []; }
  let pfNextHook = null;
  /** (beta 7.66, B5.5) A task's menu (its ⋯, a right-click), once the app's folders are on. */
  function pfTaskRows(name, keys) {
    const k0 = PF.pkey(name), acc = isAcc(name), boq = !acc && BOQ_PURPOSES.includes(svPurpose(name));
    return [
      { t: 'Open on the map', do: () => pfMapOpen(name) },
      pfCanDraw(name) && { t: 'Open in Drawing', do: () => pfDraw(name) },
      !acc && { t: 'Open CEF plan', do: () => pfDraw(name, 'cef') },
      boq && { t: 'Open splicing', do: () => pfDraw(name, 'splice') },
      ...pfOdnRows(name), // ((beta 7.73) an ODN task's network
      ...pfNextRows(name),
      '-',
      ...(tmHooks.pfSend ? [tmHooks.pfSend(name)] : []),
      { t: 'Share this task…', do: () => (pfShareHook ? pfShareHook([name], name) : shareProject(name)) },
      '-',
      { t: 'Cut', do: () => pfCut(keys) }, pfClip && { t: 'Paste here', do: () => pfPaste(pfIntoOf(k0)) }, { t: 'Move to folder…', do: () => pfMoveAsk(keys) },
      '-',
      { t: 'Delete task…', danger: true, do: () => deleteProject(name) },
    ];
  }
  let pfShareOpen = null;
  /** (beta 7.66, B5.4) Open on the map, for a project folder: its latest task (FAT, Defects, PAT, As-Built, As-Plan). */
  const pfLatest = (id) => pfTasksIn(id)[0] || '';
  /** (beta 7.66, B2.4) Set territory…: saved on every task of the folder (meta.territory), and the folder moved into that territory's. */
  /* (beta 7.68, the owner: "allow the user to edit project details", on the project folder's menu) #pfEdit: the territory and the site's details
     (the sheet's columns, else Project Name, Serial Number, PLA ID, Site name) of a project folder, saved on every one of its tasks at once, as
     Projects › Project details does for the task open. Only what was changed is written: a detail two tasks have different stays so until it is typed.
     The folder's name follows its details (as New project makes it) unless the user gave it one of their own; its key follows them too, so the next
     task of that project comes here. Another folder that already has these details is said, and nothing is joined. No record, photo or task name
     changes. Undo brings the details back. */
  let peS = null;
  const peName = (F) => { const g = (re) => sfGet(F, re), M = sfMeta(F); return PF.folderName({ proj: g(/project\s*name/i), serial: M.serial, pla: M.plaId, site: M.siteName }, PF.AUTO_MAX); };
  function pfEditOpen(id) {
    const f = pfAutoF(id); if (!f || f.auto !== 'proj') return; const T = pfTasksIn(id); if (!T.length) return;
    pfMenuClose(); pfInfoClose();
    const n0 = T.find((n) => siteFieldsOf(n).length) || T[0], d = siteDetailsOf(n0), odn = T.some((n) => isOdn(n)), F = (siteFieldsOf(n0).length ? sfRows(odn, siteFieldsOf(n0)) : sfBlank(odn)).map((x) => [x[0], String(x[1] == null ? '' : x[1])]); // ((beta 7.78) an ODN's rows)
    for (const [re, k, v] of [[/project\s*name/i, 'Project Name', d.proj], [/serial/i, 'Serial Number', d.serial], [/pla\s*id/i, 'PLA ID', d.pla], [/site\s*name|searchring|segment/i, 'Site name', d.site]]) { const x = F.find((y) => re.test(y[0])); if (!x) { if (v || !odn) F.push([k, v || '']); } else if (!x[1] && v) x[1] = v; } // (the four the folder is made of, always there)
    peS = { id, T, F, was: F.map((x) => x.slice()), terr: (pfList().find((x) => x.id === f.parent && x.auto === 'terr') || {}).key || ppTerr(T[0]) || '', own: f.name !== PF.cleanName(peName(F), PF.AUTO_MAX) && !!peName(F), name: f.name };
    peS.terr0 = peS.terr; peRender(); $('pfEdit').hidden = $('pfEditScrim').hidden = false;
    const i1 = $('pfEditFields').querySelector('input'); if (i1) i1.focus({ preventScroll: true });
    LOG.info('pfold.edit.open', { tasks: T.length });
  }
  function peRender() {
    const box = $('pfEditTerr'); box.innerHTML = '';
    TERRS.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.t = t; b.textContent = t; b.setAttribute('aria-pressed', String(peS.terr === t)); box.appendChild(b); });
    renderFieldBox($('pfEditFields'), peS.F, (i, v) => { peS.F[i] = [peS.F[i][0], v]; peSay(); }, '', 'Site details');
    peSay();
  }
  function peSay() {
    const nm = peS.own ? peS.name : PF.cleanName(peName(peS.F), PF.AUTO_MAX) || peS.name, k = PF.keyOf({ proj: sfGet(peS.F, /project\s*name/i), serial: sfMeta(peS.F).serial, pla: sfMeta(peS.F).plaId, site: sfMeta(peS.F).siteName }, pmeta(peS.T[0]).taskId, peS.T[0]);
    const same = pfList().find((x) => x.auto === 'proj' && x.id !== peS.id && x.key === k);
    $('pfEditName').textContent = nm; $('pfEditOwn').hidden = !peS.own;
    $('pfEditSame').hidden = !same; $('pfEditSame').textContent = same ? `Another project has these details already: “${same.name}”. Both stay, each with its own tasks.` : '';
    $('pfEditFor').textContent = `Saved on ${peS.T.length === 1 ? 'its task' : `all ${peS.T.length} of its tasks`}: ${peS.T.map((n) => pfTaskLabel(n, true)).join(', ')}. They go on the plan’s title blocks and the reports.`;
  }
  function pfEditClose() { if ($('pfEdit').hidden) return false; $('pfEdit').hidden = $('pfEditScrim').hidden = true; peS = null; return true; }
  function pfEditSave() {
    const E = peS; if (!E) return; const f = pfList().find((x) => x.id === E.id); if (!f) { pfEditClose(); return; }
    const F = E.F.map(([k, v]) => [k, String(v).replace(/\s+/g, ' ').trim()]), ch = F.filter(([, v], i) => v !== E.was[i][1]), T = E.T.filter((n) => allProjects().includes(n));
    if (!ch.length && E.terr === E.terr0) { pfEditClose(); return; }
    const s = pfSnap(T), KEYS = ['siteFields', 'siteName', 'plaId', 'serial', 'siteOff', 'site', 'siteAuto']; s.D = Object.fromEntries(T.map((n) => { const m = pmeta(n); return [n, Object.fromEntries(KEYS.filter((k) => k in m).map((k) => [k, JSON.parse(JSON.stringify(m[k]))]))]; })); S.meta = S.meta || {};
    for (const n of T) {
      const m = S.meta[n] || (S.meta[n] = { ...pmeta(n) });
      if (ch.length) { const own = siteFieldsOf(n), G = (own.length ? own : F.map(([k]) => [k, ''])).map((x) => x.slice()); for (const [k, v] of ch) { const g = sfSame(G, k); if (g) g[1] = v; else if (!sfIsOlt(k) || isOdn(n)) G.push([k, v]); } const w0 = sfMeta(own), w1 = sfMeta(E.was.filter((x, i) => F[i][1] !== x[1])); locAuto(sfPut(m, G, Object.fromEntries(Object.keys(SF3).map((k) => [k, w0[k] || w1[k]])))); }
      if (E.terr !== E.terr0) { if (E.terr) m.territory = E.terr; else delete m.territory; }
    }
    if (ch.length) { const i = pfAutoInfo(T[0]); f.key = i.key; if (!E.own && i.name) PF.rename(pfList(), E.id, PF.cleanName(i.name, PF.AUTO_MAX)); }
    if (E.terr !== E.terr0) { PF.autoTerr(pfList(), E.id, E.terr); PF.autoPrune(pfList(), S.meta, allProjects()); } else PF.autoOrder(pfList());
    persist(); pfEditClose(); pfRefresh(); pfDid('project details edited', { s });
    if (!$('projects').hidden) renderProjects(); if (drw && T.includes(drw.project)) openDrawing(true);
    LOG.info('pfold.edit', { tasks: T.length, fields: ch.length, terr: E.terr !== E.terr0 });
    toast(`Project details saved on ${pfPl(T.length, 'task')}`, 2600);
  }
  async function pfSetTerr(id) {
    const f = pfAutoF(id); if (!f || f.auto !== 'proj') return;
    const now = (pfList().find((x) => x.id === f.parent && x.auto === 'terr') || {}).key || '';
    const pick = await ask('Set territory', `The territory of “${f.name}”: saved on each of its tasks.${now ? `\n(now ${now})` : ''}`, [...TERRS.filter((t) => t !== now).map((t) => ({ label: t, value: t })), ...(now ? [{ label: 'No territory', value: '-' }] : []), { label: 'Cancel', value: '' }]);
    if (!pick) return;
    const t = pick === '-' ? '' : pick, T = pfTasksIn(id), s = pfSnap(T); S.meta = S.meta || {};
    for (const n of T) { const m = S.meta[n] || (S.meta[n] = { ...pmeta(n) }); if (t) m.territory = t; else delete m.territory; }
    PF.autoTerr(pfList(), id, t); PF.autoPrune(pfList(), S.meta, allProjects());
    persist(); pfRefresh(); pfDid('territory set', { s }); LOG.info('pfold.terr', { tasks: T.length, set: !!t });
    toast(t ? `${pfPl(T.length, 'task')} in ${t}` : `${pfPl(T.length, 'task')}: no territory`, 2200);
  }
  /** (beta 7.66, B5.4) Delete project…: asked once; then each of its tasks goes to Recently deleted (one entry each), the folder with them. */
  async function pfDelProject(id) {
    if (pointsLost) throw new Error(`The records did not load from the ${DEV}\u2019s storage at start: close and reopen G-eSAA first`);
    const f = pfAutoF(id); if (!f) return; const T = pfTasksIn(id); if (!T.length) return;
    const ok = await ask(`Delete the project “${f.name}”?`, `Its ${pfPl(T.length, 'task')} (${T.map((n) => pfTaskLabel(n, true)).join(', ')}) ${T.length === 1 ? 'goes' : 'go'} to Recently deleted, each on its own, for 7 days: each can be restored there.`,
      [{ label: 'Keep', value: false }, { label: `Delete ${T.length === 1 ? 'it' : `all ${T.length}`}`, value: true, primary: true, danger: true }]);
    if (!ok) return;
    const had = new Set(binList().map((x) => x.k)); let n = 0; for (const x of T) { if (!allProjects().includes(x)) continue; await binDelete(x); if (!allProjects().includes(x)) n++; else break; } // (no room in Recently deleted: binDelete asks, and a No stops here)
    PF.autoPrune(pfList(), S.meta || {}, allProjects()); persist(); pfRefresh(); LOG.info('pfold.delproj', { tasks: n });
    { const bin = binList().map((x) => x.k).filter((k) => !had.has(k)); if (bin.length) pfDid('project deleted', { bin }); }
  }
  /** (beta 7.66, B7) Add a task…: none until then (New project, its details as the folder's). */
  let pfAddHook = null, pfShareHook = null, pfShareFake = null;
  function pfAddTask(id) { if (typeof pfAddHook === 'function') return pfAddHook(id); openNewProject(); return null; }
  /** (beta 7.66, B10) Share the project… (#shareProj, set up with Add a task): every task of the project ticked. */
  function pfShareProj(id) { const T = pfTasksIn(id); if (!T.length) return null; return pfShareHook ? pfShareHook(T, '') : shareProject(T[0]); }
  function pfRefresh() { if (!$('projects').hidden) { renderTaskList(); const ct = $('curTools'); if (ct && S.project) { ct.replaceWith(Object.assign(projTools(S.project, false), { id: 'curTools' })); $('curTools').hidden = false; } } else pfBar(); if (deskOn() && ppState().open) ppRows(); } // (the open project's own tools too: Move is there once there is a folder)
  const pfPl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  const pfWhere = (id) => (id ? `“${PF.pathText(pfList(), id)}”` : 'the top of the list');
  /** Of these rows, the ones that are still there (a project deleted or a folder deleted meanwhile is left out). */
  const pfKeysOk = (keys) => { const names = new Set(allProjects()), L = pfList(); return (keys || []).filter((k) => (PF.kindOf(k) === 'f' ? L.some((f) => f.id === PF.valOf(k)) : names.has(PF.valOf(k)))); };
  const pfPicked = () => pfKeysOk([...pfSel]);
  const pfMenuKeys = (name) => { const k = PF.pkey(name); return pfSel.size > 1 && pfSel.has(k) ? pfPicked() : [k]; }; // (the pane's ⋯: several rows picked and this one among them: all of them)
  /** The folder a row's Paste goes into: a folder itself, the folder a project is in, the top of the list for none. */
  const pfIntoOf = (key) => (!key ? '' : PF.kindOf(key) === 'f' ? (pfList().some((f) => f.id === PF.valOf(key)) ? PF.valOf(key) : '') : PF.folderOf(pfList(), S.meta || {}, PF.valOf(key)));
  function pfIsCut(key) {
    if (!pfClip) return false; if (pfClip.keys.includes(key)) return true;
    const L = pfList(), from = PF.kindOf(key) === 'f' ? ((L.find((f) => f.id === PF.valOf(key)) || {}).parent || '') : PF.folderOf(L, S.meta || {}, PF.valOf(key));
    return PF.path(L, from).some((f) => pfClip.keys.includes(PF.fkey(f.id)));
  }
  /* (beta 7.67, the owner: "allow some undo function on the project pane") Undo, for what is done to the list: a move (dragged, pasted, Move to
     folder…), a folder made, renamed or deleted, a territory set, Sort into project folders and Put them back, a task or a project deleted (back from
     Recently deleted). pfUn: the steps, the last one last, PF_UN_MAX at most, while the app is open. A step of folders: { t, s } (the folders and which
     project was in which before it); a delete: { t, bin } (its copies' keys). Undo never touches a record. A project that came after a step stays
     where it is, with its folder. The Undo button (the pane, Projects), a row's or the list's right-click menu, Ctrl+Z in the pane. */
  const pfUn = [], PF_UN_MAX = 20;
  const pfSnap = (terr) => ({ F: JSON.stringify(pfList()), A: S.pfAuto ? JSON.stringify(S.pfAuto) : '', M: Object.fromEntries(allProjects().map((n) => [n, pmeta(n).folder || ''])), ...(terr ? { T: Object.fromEntries(terr.map((n) => [n, pmeta(n).territory || ''])) } : {}) });
  function pfDid(t, o) { pfUn.push({ t, ...o }); while (pfUn.length > PF_UN_MAX) pfUn.shift(); pfUndoBtn(); }
  /** The last step that can still be undone (a delete whose copy is gone, restored or removed for good, is no step any more). */
  function pfUnLast() { const have = new Set(binList().map((x) => x.k)); for (let i = pfUn.length - 1; i >= 0; i--) if (pfUn[i].bin && !pfUn[i].bin.some((k) => have.has(k))) pfUn.splice(i, 1); return pfUn[pfUn.length - 1] || null; }
  function pfUndoBtn() {
    const u = pfUnLast(), tt = u ? `Undo: ${u.t}` : 'Nothing to undo';
    for (const id of ['ppUndoBtn', 'pfUndoBtn']) { const b = $(id); if (!b) continue; b.disabled = !u; b.title = `${tt}${u && id === 'ppUndoBtn' ? ' (Ctrl+Z)' : ''}`; b.setAttribute('aria-label', tt); }
    $('pfUndoBtn').hidden = !u;
  }
  async function pfUndo() {
    const u = pfUnLast(); if (!u) { pfUndoBtn(); toast('Nothing to undo', 1800); return false; }
    if (u.bin) { // the ones deleted: back from Recently deleted, as Restore there (a No to its question keeps the step)
      for (const k of u.bin.slice()) { const x = binList().find((y) => y.k === k); if (x && !(await binRestore(x))) { pfUndoBtn(); return false; } }
      const i = pfUn.indexOf(u); if (i >= 0) pfUn.splice(i, 1);
    } else {
      pfUn.splice(pfUn.indexOf(u), 1);
      const s = u.s, now = pfList(), had = new Map(now.map((f) => [f.id, f])), F = JSON.parse(s.F), ids = new Set(F.map((f) => f.id)), names = allProjects(); S.meta = S.meta || {};
      for (const f of F) if (had.has(f.id)) f.open = had.get(f.id).open; // (open or closed: as it is now)
      for (const n of names) if (!(n in s.M)) for (const f of PF.path(now, PF.folderOf(now, S.meta, n))) if (!ids.has(f.id)) { F.push({ ...f }); ids.add(f.id); } // (came since: it keeps its folder)
      S.projFolders = F;
      for (const n of names) if (n in s.M) { const m = S.meta[n] || (s.M[n] ? (S.meta[n] = { ...pmeta(n) }) : null); if (m) { if (s.M[n]) m.folder = s.M[n]; else delete m.folder; } }
      if (s.D) for (const n of names) if (s.D[n] && S.meta[n]) { for (const k of ['siteFields', 'siteName', 'plaId', 'serial', 'siteOff', 'site', 'siteAuto']) delete S.meta[n][k]; Object.assign(S.meta[n], s.D[n]); } // ((beta 7.68) Edit project details
      if (s.T) for (const n of names) if (n in s.T && S.meta[n]) { if (s.T[n]) S.meta[n].territory = s.T[n]; else delete S.meta[n].territory; }
      const seen = (S.pfAuto || {}).seen || {}, A = s.A ? JSON.parse(s.A) : null; if (A) { if (A.on) A.seen = { ...(A.seen || {}), ...seen }; S.pfAuto = A; } else delete S.pfAuto;
      pfSel = new Set(); pfClip = null; persist();
    }
    pfRefresh(); pfUndoBtn(); toast(`Undone: ${u.t}`, 2400, 'Undone'); LOG.info('pfold.undo', { bin: !!u.bin, left: pfUn.length });
    return true;
  }
  /** (beta 7.67, the owner: "collapse or expand all folder when right clicked") Every folder open, or closed. */
  function pfFoldAll(open) {
    const st = ppState(), box = $('ppRows'); for (const f of pfList()) PF.setOpen(S.projFolders, f.id, open);
    if (st.group) { st.fold = st.fold || {}; for (const h of box.querySelectorAll('.pp-grp')) { if (open) delete st.fold[h.dataset.k]; else st.fold[h.dataset.k] = true; } }
    persist(); pfRefresh(); LOG.info('pfold.all', { open: !!open });
  }
  /** The last rows of a right-click menu of the list: all the folders, and Undo when there is something to undo. */
  function pfAllRows() { const u = pfUnLast(); return ['-', { t: 'Expand all folders', do: () => pfFoldAll(true) }, { t: 'Collapse all folders', do: () => pfFoldAll(false) }, u && { t: `Undo: ${u.t}`, do: () => pfUndo() }].filter(Boolean); }
  /** One or several rows moved (dragged, pasted, Move to folder…) into a folder ('' = the top). Never a folder into itself. */
  function pfMove(keys0, to, how) {
    const L = pfList(), keys = pfKeysOk(keys0); S.meta = S.meta || {};
    const s = pfSnap();
    for (const k of keys) if (PF.kindOf(k) === 'p' && !S.meta[PF.valOf(k)]) S.meta[PF.valOf(k)] = { ...pmeta(PF.valOf(k)) };
    const r = PF.move(L, S.meta, keys, to);
    if (!r.ok) { if (r.error === 'self') toast('It cannot go there: a folder cannot be put into itself.', 3200); return false; }
    if (!pfSelMode) pfSel = new Set(); /* moved: the picks are let go (a menu opened next is for its own row only). In Select they stay until it is over */
    persist(); pfRefresh();
    const n = r.projects + r.folders; pfDid(`${n === 1 ? (r.projects ? 'project' : 'folder') : `${n} items`} moved`, { s });
    toast(`${n === 1 ? (r.projects ? 'Project' : 'Folder') : `${n} items`} moved to ${pfWhere(r.parent)}`, 2200, `${n} moved to a folder`); LOG.info('pfold.move', { how: how || '', projects: r.projects, folders: r.folders, top: !r.parent });
    return true;
  }
  /** A folder's name asked (new, rename): never empty, never the name of another folder at the same place. */
  async function pfNameAsk(title, text, initial, parent, exceptId) {
    let v = initial || '';
    for (;;) {
      const t = await promptText(title, text, 'e.g. North area', v); if (t == null) return null;
      const n = PF.cleanName(t); if (!n) continue;
      if (PF.nameTaken(pfList(), parent, n, exceptId)) { toast(`There is already a folder “${n}” here: give it another name`, 3500, 'A folder of that name is there'); v = n; continue; }
      return n;
    }
  }
  async function pfNew(parent) {
    pfMenuClose();
    const par = pfList().some((f) => f.id === parent) ? parent : '';
    const n = await pfNameAsk('New folder', `${par ? `In ${pfWhere(par)}.` : 'At the top of the list.'} Its name (it can be changed later). Projects go in it by dragging them, or with Move to folder….`, '', par); if (!n) return '';
    const s = pfSnap(), r = PF.add(pfList(), n, par, `pf${uid()}`); if (!r.ok) return '';
    if (par) PF.setOpen(S.projFolders, par, true);
    pfSel = new Set([PF.fkey(r.id)]); pfAnchor = PF.fkey(r.id);
    persist(); pfRefresh(); pfDid('folder made', { s }); LOG.info('pfold.new', { depth: PF.path(S.projFolders, r.id).length, n: S.projFolders.length }); toast(`Folder “${n}” made`, 1800, 'Folder made');
    return r.id;
  }
  async function pfRename(id) {
    const f = pfList().find((x) => x.id === id); if (!f) return;
    const n = await pfNameAsk('Rename the folder', 'Its projects stay in it.', f.name, f.parent, id); if (!n || n === f.name) return;
    const s = pfSnap(); if (PF.rename(pfList(), id, n).ok) { persist(); pfRefresh(); pfDid('folder renamed', { s }); LOG.info('pfold.rename', {}); }
  }
  /** A folder deleted: asked first. Only the folder goes: its projects and its folders move up to where it was. */
  async function pfDelete(id) {
    const L = pfList(), f = L.find((x) => x.id === id); if (!f) return;
    const h = PF.holds(L, S.meta || {}, allProjects(), id), what = [h.projects && pfPl(h.projects, 'project'), h.folders && pfPl(h.folders, 'folder')].filter(Boolean).join(' and ');
    const ok = await ask(`Delete the folder “${f.name}”?`, what ? `Only the folder is deleted. Its ${what} ${h.projects + h.folders === 1 ? 'moves' : 'move'} up to ${pfWhere(f.parent)}. No project is deleted.` : 'It is empty. No project is deleted.',
      [{ label: 'Keep', value: false }, { label: 'Delete the folder', value: true, primary: true }]);
    if (!ok) return;
    const s = pfSnap(), r = PF.remove(pfList(), S.meta || {}, id); if (!r.ok) return;
    pfSel.delete(PF.fkey(id)); if (pfClip) { pfClip.keys = pfClip.keys.filter((k) => k !== PF.fkey(id)); if (!pfClip.keys.length) pfClip = null; }
    persist(); pfRefresh(); pfDid('folder deleted', { s }); LOG.info('pfold.delete', { projects: r.projects, folders: r.folders });
    toast(`Folder deleted${r.projects + r.folders ? `: ${[r.projects && pfPl(r.projects, 'project'), r.folders && pfPl(r.folders, 'folder')].filter(Boolean).join(' and ')} moved up` : ''}`, 2400);
  }
  /* ---- Cut and Paste: what was cut is held only while the app is open; it moves when it is pasted ---- */
  function pfCut(keys0) {
    const c = PF.cut(pfList(), S.meta || {}, pfKeysOk(keys0)); if (!c.keys.length) return;
    pfClip = c; pfSelMode = false; pfSel = new Set(); pfRefresh(); LOG.info('pfold.cut', { n: c.keys.length });
    toast(`${c.keys.length === 1 ? '1 row' : `${c.keys.length} rows`} cut: Paste in a folder’s menu${deskOn() ? ' (or Ctrl+V)' : ''}, or at the top of the list. Nothing moves until then.`, 3600);
  }
  function pfPaste(parent) {
    if (!pfClip) return false;
    const c = pfClip, keys = pfKeysOk(c.keys); pfMenuClose();
    if (!keys.length) { pfClip = null; pfRefresh(); toast('Nothing to paste: what was cut is no longer there', 2600); return false; }
    pfClip = null; pfSel = new Set(); /* pasted: the folder picked for it is let go */
    if (pfMove(keys, { parent: parent || '', before: null }, 'paste')) return true;
    pfClip = c; pfRefresh(); return false;
  }
  function pfClipDrop() { if (!pfClip) return false; pfClip = null; pfRefresh(); return true; }
  /** Move to folder…: the folders to choose from (each with the folders it is in), the top of the list, a new folder. For phones, and anywhere. */
  async function pfMoveAsk(keys0) {
    pfMenuClose();
    const L = pfList(), T = PF.tops(L, S.meta || {}, pfKeysOk(keys0)); if (!T.length) return false;
    const nP = T.filter((k) => PF.kindOf(k) === 'p').length, nF = T.length - nP, one = T.length === 1 ? T[0] : '';
    const at = new Set(T.map((k) => (PF.kindOf(k) === 'p' ? PF.folderOf(L, S.meta || {}, PF.valOf(k)) : (L.find((f) => f.id === PF.valOf(k)) || {}).parent || ''))), here = at.size === 1 ? [...at][0] : null; // (all in one place: that place is not offered)
    const what = one ? (PF.kindOf(one) === 'p' ? `The project “${PF.valOf(one)}”` : `The folder “${(L.find((f) => f.id === PF.valOf(one)) || {}).name || ''}”, with all it holds,`) : `${[nP && pfPl(nP, 'project'), nF && pfPl(nF, 'folder')].filter(Boolean).join(' and ')}`;
    const btns = [...(here === '' ? [] : [{ label: 'Top of the list', value: '/' }]), ...PF.targets(L, T).filter((t) => !t.no && t.id !== here).map((t) => ({ label: PF.pathText(L, t.id), value: t.id })),
      { label: '＋ New folder…', value: '+' }, { label: 'Cancel', value: '' }];
    const pick = await ask('Move to folder', `${what} ${T.length === 1 ? 'goes' : 'go'} to:${here ? `\n(now in ${pfWhere(here)})` : ''}`, btns);
    if (!pick) return false;
    let to = pick === '/' ? '' : pick;
    if (pick === '+') { to = await pfNew(''); if (!to) return false; }
    const ok = pfMove(T, { parent: to, before: null }, 'pick'); if (ok && pfSelMode) { pfSelMode = false; pfSel = new Set(); pfRefresh(); }
    return ok;
  }
  /* ---- the rows ---- */
  /** A row's marks: its key (the picks, the drag and the menu find it by it), how deep it is, picked, cut. */
  function pfRowMark(el, key, depth) { el.dataset.pf = key; if (depth != null) { el.classList.add('pf-in'); el.style.setProperty('--d', String(Math.min(depth, PF_IND))); } el.classList.toggle('pf-sel', pfSel.has(key)); el.classList.toggle('pf-cut', pfIsCut(key)); }
  function pfMarks() {
    document.querySelectorAll('#taskList [data-pf], #ppRows [data-pf]').forEach((r) => { const k = r.dataset.pf; r.classList.toggle('pf-sel', pfSel.has(k)); r.classList.toggle('pf-cut', pfIsCut(k)); });
    pfBar();
  }
  /** Projects: Select beside New folder (once there is a folder), and the bar of what is selected or cut. */
  function pfBar() {
    const on = pfOn(), n = on ? pfPicked().length : 0, nc = on && pfClip ? pfKeysOk(pfClip.keys).length : 0; if (!on) { pfSelMode = false; pfClip = null; }
    $('pfSelBtn').hidden = !on; $('pfSelBtn').setAttribute('aria-pressed', String(pfSelMode)); $('pfSelBtn').textContent = pfSelMode ? 'Done' : 'Select';
    $('taskList').classList.toggle('pf-selmode', pfSelMode); $('taskList').classList.toggle('pf-tree', on); $('ppRows').classList.toggle('pf-tree', on);
    $('pfBar').hidden = !(pfSelMode || nc); if ($('pfBar').hidden) return;
    $('pfBarN').textContent = pfSelMode ? (n ? `${n} selected` : 'Tap the rows to select') : `${nc} cut: Paste in a folder’s ⋯, or`;
    $('pfBarMove').hidden = $('pfBarCut').hidden = !pfSelMode; $('pfBarMove').disabled = $('pfBarCut').disabled = !n;
    $('pfBarPaste').hidden = $('pfBarDrop').hidden = pfSelMode || !nc;
  }
  /** A folder's row: its arrow and name open and close it (kept), the count of its projects (the ones in its folders too), its ⋯. */
  /* (beta 7.66, B11) Ticks: a task, or every task of a project folder, shown on the map as the computer's pane shows a project: faded, in its own
     colour, view only (otherDraw), on a phone too, with a small legend of what is shown. A tick only shows: it never opens a task, never loads it
     for the Drawing, the CEF plan or splicing, and never changes S.project (the task open is drawn as always, the one being edited). Kept per
     phone in S.pane.show by the task's name. On a phone at most PF_TICK_MAX at once (the 11th is said). */
  const PF_TICK_MAX = 10;
  const pfTicked = () => { const st = ppState(); return allProjects().filter((n) => n !== S.project && st.show[n]); };
  /** Ticks names on or off (the open task is always shown); on a phone no more than PF_TICK_MAX. Returns how many could not be ticked. */
  function pfTick(names, on) {
    const st = ppState(); let left = deskOn() ? Infinity : PF_TICK_MAX - pfTicked().length, over = 0, ch = false;
    for (const n of names) {
      if (n === S.project) { if (pfWorkCan() && workHidden() === !!on) { if (on) delete st.hideWork; else st.hideWork = n; ch = true; } continue; } // ((beta 7.68) in the Globe view its folder's tick hides the open task too, as its own tick does)
      if (on) { if (st.show[n]) continue; if (left <= 0) { over++; continue; } st.show[n] = true; left--; ch = true; } else if (st.show[n]) { delete st.show[n]; ch = true; }
    }
    if (over) toast(`At most ${PF_TICK_MAX} tasks on the map at once: untick one first.`, 5000);
    if (ch) { persist(); if (pfWorkCan()) workApply(); otherDraw(); LOG.info('pfold.tick', { on: !!on, n: names.length, over, shown: pfTicked().length }); }
    pfTickSync(); return over;
  }
  /** A tick's state: a task's own; a folder's from its tasks (all: ticked; some: a dash; only the open task: ticked and fixed). */
  const pfWorkCan = () => deskOn() && !ppState().gcap && !!window.GeGlobe; // (the open task can be unticked: the computer's Globe view)
  function pfTickOf(names) {
    const st = ppState(), w = names.includes(S.project), L = names.filter((n) => n !== S.project), k = L.filter((n) => st.show[n]).length;
    if (w && pfWorkCan()) { const t = k + (workHidden() ? 0 : 1); return { on: t === names.length, part: t > 0 && t < names.length, fixed: false }; } // ((beta 7.68) as a folder of Layers: every task counts)
    return { on: L.length > 0 && k === L.length, part: k > 0 && k < L.length, fixed: !L.length && w };
  }
  function pfTickSet(cb, names) { const s = pfTickOf(names); cb.checked = s.on || s.fixed; cb.indeterminate = s.part; cb.disabled = s.fixed; }
  function pfTickSync() {
    document.querySelectorAll('input.pf-tk').forEach((cb) => pfTickSet(cb, cb.dataset.tf ? pfTasksIn(cb.dataset.tf) : [cb.dataset.tn]));
    if (pfWorkCan()) document.querySelectorAll('#ppRows input.pp-wk').forEach((cb) => { cb.checked = !workHidden(); }); // ((beta 7.68) the open task's own tick follows its folder's)
    ppHead(); pfMapBtn();
  }
  /** A tick (a 44 px target): a task's (names: [it]) or a project folder's (fid: its tasks, read when ticked). */
  function pfTickEl(names, fid, label) {
    const w = document.createElement('label'); w.className = 'pf-tkw';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'pf-tk';
    if (fid) cb.dataset.tf = fid; else { cb.dataset.tn = names[0]; w.style.setProperty('--c', ppColor(names[0])); }
    cb.setAttribute('aria-label', `Show ${label} on the map`); w.title = fid ? `Show every task of ${label} on the map (view only)` : `Show ${label} on the map (view only): it is not opened`;
    pfTickSet(cb, names);
    ['click', 'pointerdown', 'mousedown', 'touchstart', 'dblclick', 'dragstart'].forEach((ev) => w.addEventListener(ev, (e) => e.stopPropagation()));
    cb.addEventListener('change', () => pfTick(fid ? pfTasksIn(fid) : names, cb.checked));
    w.appendChild(cb); return w;
  }
  /** Projects' heading: the map button with the number of ticked tasks (hidden when none). */
  function pfMapBtn() { const b = $('pfMapBtn'); if (!b) return; const n = pfAutoOn() ? pfTicked().length : 0; b.hidden = !n; b.querySelector('b').textContent = String(n); b.setAttribute('aria-label', `Show the ${pfPl(n, 'ticked task')} on the map`); }
  /** The map with the ticked tasks: Projects closed, the map on them (from zoom 12, where they are drawn). */
  async function pfMapShow() {
    const T = new Set(pfTicked()), pts = points.filter((p) => T.has(p.project) && Number.isFinite(p.lat) && Number.isFinite(p.lon));
    await closeAll(); if (!pts.length) { toast('The ticked tasks have no place on the map yet.', 4000); return; }
    const b = L.latLngBounds(pts.map((p) => [p.lat, p.lon])); map.fitBounds(b.pad(0.15), { maxZoom: 17, animate: false });
    if (map.getZoom() < 12) map.setView(b.getCenter(), 12, { animate: false });
    otherDraw(); LOG.info('pfold.tick.map', { n: T.size });
  }
  /* (beta 7.68, the owner: "the layers is much more intuitive and easily understood while the expanded project folders is very not good. have it fix")
     pane: the computer's pane, whose rows look and work as the rows of Layers: one plain line each, the arrow, a tick (every folder has one: all in it),
     the folder, its name, how many. The ⋯ and a task's buttons show when the row is pointed at, picked or has the focus. */
  const PF_ICO2 = '<svg viewBox="0 0 24 24" fill="#f2b705" stroke="#b58900" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  function pfFolderRow(r, pane) {
    const el = document.createElement('div'); el.className = `pf-row pf-fold${r.open ? ' open' : ''}`;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pf-tw'; b.setAttribute('aria-expanded', String(r.open)); b.title = PF.pathText(pfList(), r.id);
    b.setAttribute('aria-label', `Folder ${r.name}, ${pfPl(r.n, 'project')}${r.shown === r.n ? '' : `, ${r.shown} listed`}: ${r.open ? 'close' : 'open'} it`);
    b.innerHTML = pane ? PF_ICO2 : `<i class="pf-chev" aria-hidden="true">▾</i>${PF_ICO}`;
    const nm = document.createElement('span'); nm.className = 'pf-nm'; nm.textContent = r.name;
    const ct = document.createElement('span'); ct.className = 'pf-ct'; ct.textContent = r.shown === r.n ? String(r.n) : `${r.shown} of ${r.n}`; ct.title = `${pfPl(r.n, 'project')} in this folder and the folders in it`;
    b.append(nm, ct);
    const af = pfAutoF(r.id); // ((beta 7.66, B5.3) the app's folder: a territory's or a project's (navy edge, its name on one line); a tap on a project folder's name opens its details)
    if (af) {
      el.classList.add('pf-auto', af.auto === 'terr' ? 'pf-terr' : 'pf-proj');
      if (af.auto === 'proj') {
        const T = pfTasksIn(r.id); b.title = `${r.name}\n${T.map((n) => pfTaskLabel(n, true)).join(', ')}`;
        nm.classList.add('pf-info'); nm.title = `${r.name}: its details`;
        nm.addEventListener('click', (e) => { if (pfSelMode || e.ctrlKey || e.metaKey || e.shiftKey) return; e.stopPropagation(); pfInfoOpen(r.id); });
      }
    }
    b.addEventListener('click', () => {
      const box = el.parentElement; if (PF.setOpen(pfList(), r.id, !r.open)) persist(); pfRefresh();
      const again = box && [...box.querySelectorAll('.pf-fold')].find((x) => x.dataset.pf === r.key); if (again) again.querySelector('.pf-tw').focus({ preventScroll: true });
    });
    const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'pf-more'; mb.textContent = '⋯'; mb.setAttribute('aria-haspopup', 'menu'); mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-label', `More for the folder ${r.name}`);
    mb.addEventListener('click', (e) => { e.stopPropagation(); pfBtnMenu(r.key, mb); });
    if (pane) { const ch = document.createElement('span'); ch.className = 'pf-chb'; ch.setAttribute('aria-hidden', 'true'); ch.textContent = r.open ? '▾' : '▸'; ch.addEventListener('click', (e) => { if (!(e.ctrlKey || e.metaKey || e.shiftKey)) b.click(); }); el.append(ch); }
    if (pane || (af && af.auto === 'proj')) el.append(pfTickEl(pfTasksIn(r.id), r.id, r.name)); // ((beta 7.66, B11) a project folder's tick: all its tasks)
    el.append(b, mb);
    if (af && af.auto === 'proj') { // (beta 7.67, the owner: "a little details on that folder when expanded … its project name and date added")
      const T = pfTasksIn(r.id), top = pfTopName(), d = T.length ? siteDetailsOf(T.find((n) => siteDetailsOf(n).proj) || T[0]) : {}, w = [d.proj || d.site, pfAddedText(T)].filter(Boolean);
      if (top && T.includes(top)) { const nw = document.createElement('span'); nw.className = 'pf-new'; nw.textContent = 'New'; b.insertBefore(nw, ct); }
      if (r.open && w.length) { const dt = document.createElement('small'); dt.className = 'pf-dt'; w.forEach((x, i) => { const s = document.createElement('span'); if (i && pane) s.textContent = ` · ${x}`; else { s.textContent = x; if (i) dt.append(' · '); } dt.append(s); }); if (pane) dt.title = w.join(' · '); el.append(dt); }
    }
    pfRowMark(el, r.key, r.depth); return el;
  }
  /** Projects: the open project's own row in the tree (its card is above), so its folder's count is what is seen and it can be moved too. */
  function pfCurRow(r) {
    const el = document.createElement('div'); el.className = 'pf-row pf-cur'; el.title = 'The project you work on: its card is above';
    const dot = document.createElement('i'); dot.className = 'pf-dot'; dot.setAttribute('aria-hidden', 'true');
    const nm = document.createElement('span'); nm.className = 'pf-nm'; nm.textContent = r.name; const h = document.createElement('span'); h.className = 'pf-here'; h.textContent = 'Open now';
    const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'pf-more'; mb.textContent = '⋯'; mb.setAttribute('aria-haspopup', 'menu'); mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-label', `Move ${r.name}`);
    mb.addEventListener('click', (e) => { e.stopPropagation(); pfBtnMenu(r.key, mb); });
    el.append(dot, nm, h, mb); pfRowMark(el, r.key, r.depth); return el;
  }
  /** Projects, with folders: the list as a tree (the filters and the search as before; a project found is listed inside its folders, opened
      for the search). Returns how many other projects are listed. */
  function pfSheetRows(box, info, q, mkCard) {
    const cur = S.project, ql = q.toLowerCase();
    const keep = (n) => n === cur || (!!info[n] && (tmShow === 'all' || (tmShow === 'done') === info[n].completed) && (!tmKind || projKind(n) === tmKind));
    const rows = PF.rows(pfList(), S.meta || {}, allProjects(), { keep, search: !!q, hit: (n) => projMatch(n, q), hitFolder: (f) => f.name.toLowerCase().includes(ql),
      folderSort: pfFoldSort(''),
      sort: (a, b) => (a === cur ? -1 : b === cur ? 1 : (info[a].completed - info[b].completed) || (info[a].last < info[b].last ? 1 : -1)) });
    let n = 0;
    for (const r of rows) {
      if (r.kind === 'f') { box.appendChild(pfFolderRow(r)); continue; }
      if (r.name === cur) { box.appendChild(pfCurRow(r)); continue; }
      const card = mkCard(r.name, pfInProj(r.folder)); pfRowMark(card, r.key, r.depth); box.appendChild(card); n++;
    }
    return n;
  }
  /** (beta 7.66) Is this folder a project folder the app made (its tasks are named by their labels in it)? */
  const pfInProj = (id) => !!id && pfAutoOn() && (pfAutoF(id) || {}).auto === 'proj';
  /** The Projects pane, with folders (not while it is grouped by category or territory): the rows of the tree, in the pane's own sort. */
  function pfPaneRows(q, tOf, sort, cmp, vOf) { // ((beta 7.67) cmp, vOf: the pane's order of the projects, and what it is by)
    if (!pfOn()) return null;
    return PF.rows(pfList(), S.meta || {}, allProjects(), { search: !!q, hit: (n) => String(n).toUpperCase().includes(q), hitFolder: (f) => f.name.toUpperCase().includes(q), sort: cmp, folderSort: pfFoldSort(sort, vOf), reveal: ppLit ? [ppLit] : [] })
      .map((r) => (r.kind === 'f' ? { pf: r } : { name: r.name, t: tOf(r.name), d: r.depth, ip: pfInProj(r.folder) }));
  }
  /* ---- the menu of a row (a right-click, its ⋯, the keyboard's menu key): as the Globe's ---- */
  let pfMenuAt = null;
  function pfMenuClose() { const m = $('pfMenu'); if (m.hidden) return false; m.hidden = true; m.innerHTML = ''; if (pfMenuBack && pfMenuBack.isConnected) pfMenuBack.setAttribute('aria-expanded', 'false'); pfMenuBack = null; return true; }
  function pfMenuOpen(x, y, title, rows, from) {
    pfMenuClose(); ppMenuClose();
    const m = $('pfMenu'); m.innerHTML = '';
    if (title) { const h = document.createElement('span'); h.className = 'h'; h.textContent = title; m.appendChild(h); }
    for (const r of rows.filter(Boolean)) {
      if (r === '-') { m.appendChild(document.createElement('hr')); continue; }
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = r.t; if (r.danger) b.className = 'danger';
      b.addEventListener('click', () => { pfMenuClose(); guard(() => r.do(), `${r.t.replace('…', '')} failed`); }); m.appendChild(b);
    }
    m.hidden = false; const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = `${Math.max(6, Math.min(x, innerWidth - w - 6))}px`; m.style.top = `${Math.max(6, Math.min(y, innerHeight - h - 6))}px`;
    pfMenuBack = from || null; if (from) from.setAttribute('aria-expanded', 'true');
    pfMenuAt = { t: performance.now(), q: from ? from.getBoundingClientRect() : null }; // (where its button was: a scroll that does not move it leaves the menu open)
    const first = m.querySelector('button'); if (first) first.focus({ preventScroll: true });
  }
  /** The menu of a row. Several rows picked and this one among them: Cut and Move to folder… are for all of them. */
  function pfRowMenu(key, x, y, from) {
    const L = pfList(), many = pfSel.size > 1 && pfSel.has(key), keys = many ? pfPicked() : [key];
    if (!many && !pfSelMode) { pfSel = new Set([key]); pfAnchor = key; pfMarks(); }
    const isF = PF.kindOf(key) === 'f', id = PF.valOf(key), f = isF ? L.find((x0) => x0.id === id) : null; if (isF && !f) return;
    const proj = isF && f.auto === 'proj'; // ((beta 7.66, B5.4) a project folder the app made: its own items first, then the folder's of 7.57)
    const rows = many ? [{ t: 'Cut', do: () => pfCut(keys) }, { t: 'Move to folder…', do: () => pfMoveAsk(keys) }]
      : isF ? [...(proj ? [{ t: 'Add a task…', do: () => pfAddTask(id) }, { t: 'Open on the map', do: () => pfMapOpen(pfLatest(id)) }, { t: 'Edit project details…', do: () => pfEditOpen(id) }, { t: 'Share the project…', do: () => pfShareProj(id) }, { t: 'Set territory…', do: () => pfSetTerr(id) }, '-'] : []),
        { t: 'New folder inside…', do: () => pfNew(id) }, { t: 'Rename…', do: () => pfRename(id) }, proj && { t: 'Delete project…', danger: true, do: () => pfDelProject(id) }, '-', { t: 'Cut', do: () => pfCut(keys) }, pfClip && { t: 'Paste into this folder', do: () => pfPaste(id) }, { t: 'Move to folder…', do: () => pfMoveAsk(keys) }, '-', { t: 'Delete the folder…', danger: true, do: () => pfDelete(id) }]
        : pfAutoOn() ? pfTaskRows(id, keys)
          : [{ t: 'Cut', do: () => pfCut(keys) }, pfClip && { t: 'Paste here', do: () => pfPaste(pfIntoOf(key)) }, { t: 'Move to folder…', do: () => pfMoveAsk(keys) }];
    if (!from) rows.push(...pfAllRows()); // ((beta 7.67) a right-click (or the keyboard's menu key): Expand all, Collapse all, Undo. The ⋯ keeps its own rows
    pfMenuOpen(x, y, many ? `${keys.length} picked` : isF ? f.name : id, rows, from);
  }
  function pfBtnMenu(key, btn) { if (pfMenuBack === btn && !$('pfMenu').hidden) { pfMenuClose(); return; } const q = btn.getBoundingClientRect(); pfRowMenu(key, q.right - 200, q.bottom + 4, btn); }
  document.addEventListener('pointerdown', (e) => { if (!$('pfMenu').hidden && !(e.target.closest && (e.target.closest('#pfMenu') || (pfMenuBack && e.target.closest('button') === pfMenuBack)))) pfMenuClose(); }, true);
  window.addEventListener('resize', () => { pfMenuClose(); if (pfDnd.armed) pfDndEnd(false); });
  document.addEventListener('scroll', (e) => { if ($('pfMenu').hidden || (e.target.closest && e.target.closest('#pfMenu'))) return;
    /* the list scrolled under an open menu: closed. Not for the scroll that brought its button into view as it was tapped (the event comes a frame later, the button where it was when the menu opened) */
    if (pfMenuAt && pfMenuBack && pfMenuBack.isConnected && pfMenuAt.q) { const q = pfMenuBack.getBoundingClientRect(); if (Math.abs(q.top - pfMenuAt.q.top) < 4 && Math.abs(q.left - pfMenuAt.q.left) < 4) return; }
    else if (pfMenuAt && performance.now() - pfMenuAt.t < 250) return;
    pfMenuClose(); }, true);
  /* ---- picks: Ctrl (or Cmd) + click one more, Shift + click a run; on a phone, Select and a tap ---- */
  function pfPick(key, e, box) {
    if (e.shiftKey && pfAnchor) { const ks = [...box.querySelectorAll('[data-pf]')].map((r) => r.dataset.pf), a = ks.indexOf(pfAnchor), b = ks.indexOf(key); if (a >= 0 && b >= 0) { pfSel = new Set(ks.slice(Math.min(a, b), Math.max(a, b) + 1)); pfMarks(); return; } }
    if (e.ctrlKey || e.metaKey) {
      if (pfSel.has(key)) { pfSel.delete(key); if (!pfSel.has(pfAnchor)) pfAnchor = [...pfSel].pop() || ''; pfMarks(); return; } /* let go: a Shift + click then runs from the last one still picked */
      pfSel.add(key);
    } else pfSel = new Set([key]);
    pfAnchor = key; pfMarks();
  }
  function pfClickCap(e, box) {
    if (pfDnd.just && Date.now() - pfDnd.just < 120) { pfDnd.just = 0; e.preventDefault(); e.stopPropagation(); return; } // (the click that ends a drag opens nothing: it comes with the mouse let go, so only that one, and only then)
    if (!pfOn()) return;
    const row = e.target.closest && e.target.closest('[data-pf]'); if (!row || !box.contains(row)) return;
    const key = row.dataset.pf;
    if (pfSelMode && box.id === 'taskList') { e.preventDefault(); e.stopPropagation(); if (pfSel.has(key)) pfSel.delete(key); else pfSel.add(key); pfAnchor = key; pfMarks(); return; }
    if (e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); e.stopPropagation(); pfPick(key, e, box); return; }
    if (e.target.closest('.pf-more, .pp-more, .tmtool')) return; // (a menu or a tool: its own row is picked there, the picks kept for it)
    pfSel = new Set([key]); pfAnchor = key; pfMarks(); // (a plain click: this row, and what the click does goes on)
  }
  function pfCtx(e, box) {
    if (!pfOn()) return;
    if (pfDnd.armed && pfDnd.type === 'touch') { e.preventDefault(); return; } // (a long press drags here: not the browser's own menu)
    const row = e.target.closest && e.target.closest('[data-pf]'); if (!row || !box.contains(row) || typingIn(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    let x = e.clientX, y = e.clientY; if (!x && !y) { const q = row.getBoundingClientRect(); x = q.left + 24; y = q.bottom - 4; } // (the keyboard's menu key)
    pfRowMenu(row.dataset.pf, x, y, null);
  }
  /* ---- the drag: a mouse or a pen after 6 px; a finger after a long press (the list scrolls as before until then). Dropped on a folder: into
     it; between two rows: into the folder of that place (a folder also takes that place among the folders). A line shows where. ---- */
  function pfDown(e, box) {
    if (!pfOn() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const row = e.target.closest && e.target.closest('[data-pf]'); if (!row || !box.contains(row) || e.target.closest('input, textarea, select, .pf-more, .pp-more, .tmtool, .ppi, .pp-open')) return;
    pfDndEnd(false);
    Object.assign(pfDnd, { armed: true, on: false, pid: e.pointerId, type: e.pointerType || 'mouse', box, key: row.dataset.pf, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, at: null });
    if (pfDnd.type === 'touch') pfDnd.lp = setTimeout(() => { if (pfDnd.armed && !pfDnd.on) pfDragStart(); }, 450);
  }
  function pfDragStart() {
    const D = pfDnd; if (!D.box.querySelector('[data-pf]')) { pfDndEnd(false); return; }
    const order = [...D.box.querySelectorAll('[data-pf]')].map((r) => r.dataset.pf);
    if (!(pfSel.has(D.key) && pfSel.size > 1)) { pfSel = new Set([D.key]); pfAnchor = D.key; }
    D.keys = pfKeysOk([...pfSel]).sort((a, b) => order.indexOf(a) - order.indexOf(b)); if (!D.keys.length) { pfDndEnd(false); return; }
    D.on = true; pfMenuClose(); pfMarks(); document.body.classList.add('pf-dnd');
    D.box.querySelectorAll('[data-pf]').forEach((r) => r.classList.toggle('pf-drag', D.keys.includes(r.dataset.pf)));
    const L = pfList(), k0 = D.keys[0], g = document.createElement('div'); g.id = 'pfGhost'; g.textContent = D.keys.length > 1 ? `${D.keys.length} items` : PF.kindOf(k0) === 'f' ? ((L.find((f) => f.id === PF.valOf(k0)) || {}).name || 'Folder') : PF.valOf(k0);
    const ln = document.createElement('div'); ln.id = 'pfLine'; ln.hidden = true; document.body.append(g, ln); D.ghost = g; D.line = ln;
    let s = D.box.parentElement; while (s && s !== document.body) { const oy = getComputedStyle(s).overflowY; if ((oy === 'auto' || oy === 'scroll') && s.scrollHeight > s.clientHeight + 2) break; s = s.parentElement; } D.scr = s && s !== document.body ? s : null;
    D.tick = setInterval(() => { // near the top or the bottom of the list: it scrolls
      if (!D.on || !D.scr) return; const q = D.scr.getBoundingClientRect(), dy = D.y < q.top + 40 ? -14 : D.y > q.bottom - 40 ? 14 : 0; if (!dy) return;
      const was = D.scr.scrollTop; D.scr.scrollTop = was + dy; if (D.scr.scrollTop !== was) pfDragAt();
    }, 40);
    if (D.type === 'touch') { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* (no vibration on this device) */ } }
    LOG.info('pfold.drag', { n: D.keys.length, by: D.type }); pfDragAt();
  }
  /** Where the rows held would go if let go here: { ok, to, zone, row, y, x0, x1 }, or null (over themselves, or off the list: nothing moves). */
  function pfDropAt(x, y) {
    const D = pfDnd, bq = D.box.getBoundingClientRect(); if (x < bq.left - 40 || x > bq.right + 40) return null;
    const els = [...D.box.querySelectorAll('[data-pf]')]; if (!els.length) return null;
    const L = pfList(), last = els[els.length - 1].getBoundingClientRect();
    if (y > last.bottom + 2) return { ok: PF.canMove(L, D.keys, ''), to: { parent: '', before: null }, zone: 'end', row: null, y: last.bottom + 4, x0: bq.left, x1: bq.right }; // (under the list: the top level, last)
    let row = els.find((r) => { const q = r.getBoundingClientRect(); return y >= q.top && y <= q.bottom; }), gap = false;
    if (!row) { row = els.find((r) => r.getBoundingClientRect().top > y) || els[0]; gap = true; } // (in the space between two rows: before the lower one)
    const key = row.dataset.pf; if (D.keys.includes(key)) return null;
    const q = row.getBoundingClientRect(), f = gap ? 0 : (y - q.top) / Math.max(1, q.height), isF = PF.kindOf(key) === 'f';
    const zone = isF ? (f < 0.28 ? 'before' : f > 0.72 && !row.classList.contains('open') ? 'after' : 'into') : f < 0.5 ? 'before' : 'after';
    const to = PF.dropTo(L, S.meta || {}, key, zone);
    return { ok: PF.canMove(L, D.keys, to.parent), to, zone, row, y: zone === 'before' ? q.top - 3 : q.bottom + 3, x0: q.left, x1: q.right };
  }
  function pfDragAt() {
    const D = pfDnd; if (!D.on) return;
    D.ghost.style.left = `${Math.min(D.x + 14, innerWidth - 150)}px`; D.ghost.style.top = `${D.y + 16}px`;
    const at = pfDropAt(D.x, D.y); D.at = at;
    D.box.querySelectorAll('.pf-dropin').forEach((r) => r.classList.remove('pf-dropin'));
    D.ghost.classList.toggle('no', !!at && !at.ok);
    if (!at || !at.ok || at.zone === 'into') { D.line.hidden = true; if (at && at.ok && at.row) at.row.classList.add('pf-dropin'); return; }
    D.line.hidden = false; D.line.style.left = `${at.x0}px`; D.line.style.width = `${Math.max(20, at.x1 - at.x0)}px`; D.line.style.top = `${at.y - 1}px`;
  }
  function pfDndEnd(dragged) {
    const D = pfDnd; clearTimeout(D.lp); clearInterval(D.tick); D.lp = 0; D.tick = 0;
    if (D.ghost) D.ghost.remove(); if (D.line) D.line.remove(); D.ghost = D.line = null;
    if (D.on) { document.body.classList.remove('pf-dnd'); document.querySelectorAll('.pf-drag, .pf-dropin').forEach((r) => r.classList.remove('pf-drag', 'pf-dropin')); }
    if (dragged) D.just = Date.now();
    D.armed = D.on = false; D.at = null;
  }
  function pfMoveEv(e) {
    const D = pfDnd; if (!D.armed || e.pointerId !== D.pid) return;
    D.x = e.clientX; D.y = e.clientY;
    if (!D.on) {
      const far = Math.hypot(D.x - D.x0, D.y - D.y0);
      if (D.type === 'touch') { if (far > 8) pfDndEnd(false); return; } // (a finger that moves before the long press: the list scrolls, as before)
      if (far < 6) return;
      pfDragStart(); if (!D.on) return;
    }
    pfDragAt();
  }
  function pfUp(e) {
    const D = pfDnd; if (!D.armed || e.pointerId !== D.pid) return;
    const was = D.on, keys = D.keys.slice(); if (was && e.type !== 'pointercancel') { D.x = e.clientX; D.y = e.clientY; pfDragAt(); }
    const at = D.at; pfDndEnd(was);
    if (was) { pfSel = new Set(); pfMarks(); } /* a drag over: what it held is let go (the next Ctrl + click starts a new pick) */
    if (!was || e.type === 'pointercancel') return;
    if (at && at.ok) pfMove(keys, at.to, 'drag'); else if (at) toast('It cannot go there: a folder cannot be put into itself.', 3200);
  }
  for (const id of ['taskList', 'ppRows']) {
    const box = $(id);
    box.addEventListener('pointerdown', (e) => pfDown(e, box));
    box.addEventListener('click', (e) => pfClickCap(e, box), true);
    box.addEventListener('contextmenu', (e) => pfCtx(e, box));
    box.addEventListener('touchmove', (e) => { if (pfDnd.on && e.cancelable) e.preventDefault(); }, { passive: false }); // (while a row is held by a finger the list does not scroll under it)
  }
  document.addEventListener('pointermove', pfMoveEv); document.addEventListener('pointerup', pfUp); document.addEventListener('pointercancel', pfUp);
  // the empty part of the pane: New folder, and Paste at the top of the list
  const ppCtx = (e) => { // ((beta 7.67) the heading "Projects", its lines and the empty part of the list; grouped by category or territory: a group's heading too)
    const g = !!ppState().group && !pfAutoOn(); if (!(pfOn() || g || pfUnLast()) || (e.target.closest && e.target.closest('[data-pf], input, button:not(.pp-grp), .pp-row, .pp-menu'))) return;
    e.preventDefault(); pfMenuOpen(e.clientX, e.clientY, 'Projects', [{ t: 'New folder…', do: () => pfNew('') }, pfClip && { t: 'Paste at the top of the list', do: () => pfPaste('') }, ...pfAllRows()], null);
  };
  $('ppBody').addEventListener('contextmenu', ppCtx); document.querySelector('#projPane .pp-head').addEventListener('contextmenu', ppCtx);
  $('ppUndoBtn').addEventListener('click', () => { ppMenuClose(); guard(() => pfUndo(), 'Not undone'); });
  $('pfUndoBtn').addEventListener('click', () => guard(() => pfUndo(), 'Not undone')); // (nothing to undo as the app opens: index.html has the two buttons so)
  /* ---- the keys, on a computer: Ctrl+X cuts what is picked, Ctrl+V pastes (into the folder picked, the folder of the project picked, or the top),
     Esc lets go of what was cut or picked; on a folder: F2 renames, Delete deletes it (asked first). In Projects while it is open; in the pane
     while it has the focus. The map's own keys stay as they are. ---- */
  function pfKeyBox() {
    const top = stack[stack.length - 1]; if (top === 'projects') return $('taskList');
    if (stack.length || !deskOn() || !ppState().open) return null;
    const a = document.activeElement, inPane = !!(a && a.closest && a.closest('#projPane')) && !(a.closest && a.closest('#ggLay, #ggFind'));
    return inPane || ((pfSel.size || pfClip) && (!a || a === document.body)) ? $('ppRows') : null;
  }
  /** (beta 7.67) Ctrl+Z is the list's: Projects open, or the pane with nothing else in hand (no cable, excavation, record or Globe drawing, whose own it is). */
  function pfUnKey() {
    if (!pfUnLast()) return false; const top = stack[stack.length - 1]; if (top === 'projects') return true;
    if (stack.length || !deskOn() || !ppState().open || routeMode || ['routing', 'fixing', 'visiting', 'xcdraw', 'xfix', 'edopen', 'xcbar', 'gg-drawing'].some((c) => document.body.classList.contains(c))) return false;
    const a = document.activeElement; return !a || a === document.body || !!(a.closest && a.closest('#projPane') && !a.closest('#ggLay, #ggFind'));
  }
  window.addEventListener('keydown', (e) => {
    const menu = $('pfMenu');
    if (!menu.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const b = pfMenuBack; pfMenuClose(); if (b && b.isConnected) b.focus({ preventScroll: true }); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const bs = [...menu.querySelectorAll('button')], i = bs.indexOf(document.activeElement); if (bs.length) bs[e.key === 'ArrowDown' ? (i + 1) % bs.length : (i <= 0 ? bs.length : i) - 1].focus(); }
      else if (e.key === 'Tab') pfMenuClose();
      return;
    }
    if (pfDnd.on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pfDndEnd(true); return; }
    if (typingIn(e.target) || !$('askBox').hidden || boxOpen()) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'z' || e.key === 'Z') && pfUnKey()) { e.preventDefault(); e.stopPropagation(); guard(() => pfUndo(), 'Not undone'); return; } // ((beta 7.67)
    if (!pfOn()) return;
    const box = pfKeyBox(); if (!box) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, a = document.activeElement, row = a && a.closest ? a.closest('[data-pf]') : null, fk = row && box.contains(row) ? row.dataset.pf : '';
    if (mod && !e.altKey && !e.shiftKey && k === 'x') { const keys = pfSel.size ? pfPicked() : fk ? [fk] : []; if (!keys.length) return; e.preventDefault(); e.stopPropagation(); pfCut(keys); return; }
    if (mod && !e.altKey && !e.shiftKey && k === 'v') { if (!pfClip) return; e.preventDefault(); e.stopPropagation(); pfPaste(pfIntoOf(pfSel.size === 1 ? [...pfSel][0] : fk)); return; }
    if (mod || e.altKey) return;
    if (k === 'Escape') {
      if (pfClip) { pfClipDrop(); toast('The cut was let go: nothing moves.', 2200); } else if (pfSelMode) { pfSelMode = false; pfSel = new Set(); pfMarks(); } else if (pfSel.size > 1) { pfSel = new Set(); pfMarks(); } else return;
      e.preventDefault(); e.stopPropagation(); return;
    }
    if (fk && PF.kindOf(fk) === 'f' && (k === 'F2' || k === 'Delete')) { e.preventDefault(); e.stopPropagation(); guard(() => (k === 'F2' ? pfRename(PF.valOf(fk)) : pfDelete(PF.valOf(fk))), ''); }
  }, true);
  /* ---- the buttons: New folder (Projects and the pane), Select and its bar (Projects, for a phone) ---- */
  $('pfNewBtn').addEventListener('click', () => guard(() => pfNew(''), 'New folder'));
  $('ppFoldBtn').addEventListener('click', () => { ppMenuClose(); guard(() => pfNew(''), 'New folder'); });
  $('pfSelBtn').addEventListener('click', () => { pfSelMode = !pfSelMode; pfSel = new Set(); pfMarks(); if (pfSelMode) toast('Tap projects and folders to select them, then Move to folder… or Cut', 3200); });
  $('pfBarMove').addEventListener('click', () => guard(() => pfMoveAsk(pfPicked()), 'Move to folder'));
  $('pfBarCut').addEventListener('click', () => pfCut(pfPicked()));
  $('pfBarPaste').addEventListener('click', () => pfPaste(''));
  $('pfBarDrop').addEventListener('click', () => { pfClipDrop(); });
  $('pfMoveOk').addEventListener('click', () => { if (S.pfAuto) delete S.pfAuto.note; persist(); pfNoteRender(); LOG.info('pfold.auto.ok', {}); }); // ((beta 7.66, B5.6) the move-over's notice
  $('pfMoveUndo').addEventListener('click', () => guard(() => pfAutoBack(), 'Not put back'));
  $('pfSortBtn').addEventListener('click', () => guard(() => pfAutoSort(), 'Not sorted'));
  $('pfInfoX').addEventListener('click', () => pfInfoClose());
  $('pfInfoEdit').addEventListener('click', () => { const id = $('pfInfo').dataset.id; pfInfoClose(); pfEditOpen(id); }); // (beta 7.68)
  ['pfEditX', 'pfEditCancel', 'pfEditScrim'].forEach((id) => $(id).addEventListener('click', () => pfEditClose()));
  $('pfEditSave').addEventListener('click', () => pfEditSave());
  $('pfEditTerr').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; peS.terr = peS.terr === b.dataset.t ? '' : b.dataset.t; $('pfEditTerr').querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.t === peS.terr))); });
  $('pfEdit').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pfEditClose(); } else if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); pfEditSave(); } });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('pfInfo').hidden) { e.preventDefault(); e.stopPropagation(); pfInfoClose(); } }, true); // (Esc: the details card first)
  document.addEventListener('pointerdown', (e) => { if (!$('pfInfo').hidden && !(e.target.closest && e.target.closest('#pfInfo, .pf-info'))) pfInfoClose(); }, true);

  /* v2.22: the projects on this phone as a task list (filter, search, progress); tap one to open it. */
  let tmShow = 'active', tmKind = '';
  const tmCache = {};
  function taskInfo(name) {
    const pts = points.filter((p) => p.project === name), m = pmeta(name);
    const key = `${pts.length}|${pts.reduce((t, p) => (p.updated > t ? p.updated : t), '')}|${JSON.stringify(m)}|${allProjects().length}|${splHooks.stepSay ? splHooks.stepSay(name) : ''}`;
    if (tmCache[name] && tmCache[name].key === key) return tmCache[name];
    const was = S.project; let W = null;
    try { S.project = name; W = workflowModel(); } catch (e) { W = null; } finally { S.project = was; }
    const steps = W ? W.steps : [], done = steps.filter((x) => x.done).length;
    const last = pts.reduce((t, p) => (p.updated > t ? p.updated : t), [m.created, m.completedAt, m.editedAt].filter(Boolean).sort().pop() || ''); // v2.41: also completing or editing the project
    return (tmCache[name] = { key, n: pts.length || (cefHooks.started ? cefHooks.started(name) : 0), done, all: steps.length, next: W && W.next ? W.next.t : '', last, completed: !!m.completedAt });
  }
  /** v2.28: Other projects folds open or shut (kept on this phone). */
  const otherToggle = () => { S.otherShut = !S.otherShut; persist(); renderTaskList(); };
  $('tmListTitle').addEventListener('click', otherToggle);
  $('tmListTitle').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); otherToggle(); } });
  function renderTaskList() {
    pfAutoRun(); pfNoteRender(); pfMapBtn(); $('pfSortBtn').hidden = pfAutoOn() || !allProjects().length; // ((beta 7.66, B5.6) the app's folders: filed first; the move-over's notice; Sort into project folders after Put them back
    const names = allProjects().filter((n) => n !== S.project), q = $('projSearch').value.trim(), box = $('taskList'); box.innerHTML = '';
    const pfT = pfList().length > 0; pfBar(); // (beta 7.57, project folders) with a folder: the list as a tree (pfSheetRows); with none: as before
    $('tmListBox').hidden = !names.length && !pfT;
    if (!names.length && !pfT) return;
    $('tmListCount').textContent = String(names.length); $('tmListBox').classList.toggle('shut', !!S.otherShut); $('tmListTitle').setAttribute('aria-expanded', String(!S.otherShut)); // v2.28
    $('projSearch').hidden = names.length < 4 && !q;
    const info = Object.fromEntries(names.map((n) => [n, taskInfo(n)])); if (splHooks.stepSay) names.forEach((n) => { if (!info[n].completed && splHooks.stepSay(n) === 'checking…') splHooks.check(n); }); // ((beta 7.69) its steps done count the splicing too)
    const nAct = names.filter((n) => !info[n].completed).length, nDone = names.length - nAct;
    if (tmShow === 'active' && !nAct && nDone) tmShow = 'all';
    const kinds = ['survey', 'PAT', 'Cleanup', 'FAT'].filter((k) => names.some((n) => projKind(n) === k));
    if (tmKind && !kinds.includes(tmKind)) tmKind = '';
    const fil = $('tmFilter'); fil.innerHTML = '';
    const chip = (label, on, fn, cls) => { const c = document.createElement('button'); c.type = 'button'; c.className = `chip small${cls ? ' ' + cls : ''}`; c.textContent = label; c.setAttribute('aria-pressed', String(on)); c.addEventListener('click', fn); fil.appendChild(c); };
    [['active', `In progress · ${nAct}`], ['done', `Completed · ${nDone}`], ['all', `All · ${names.length}`]].forEach(([k, l]) => chip(l, tmShow === k, () => { tmShow = k; renderTaskList(); }));
    if (kinds.length > 1) kinds.forEach((k) => chip(STAGE_LABEL[k], tmKind === k, () => { tmKind = tmKind === k ? '' : k; renderTaskList(); }, `kind k-${k.toLowerCase()}`));
    const shown = names.filter((n) => (tmShow === 'all' || (tmShow === 'done') === info[n].completed) && (!tmKind || projKind(n) === tmKind) && (!q || projMatch(n, q)))
      .sort((a, b) => (info[a].completed - info[b].completed) || (info[a].last < info[b].last ? 1 : -1));
    const mkCard = (name, inProj) => { // ((beta 7.66, B5.5) in a project folder the app made: the task's label (As-Built 2), its full name on hover)
      const t = info[name], k = projKind(name), m = pmeta(name);
      const b = document.createElement('button'); b.type = 'button'; b.className = `task k-${k.toLowerCase()}${t.completed ? ' done' : ''}`; b.dataset.name = name;
      const badge = document.createElement('span'), B = taskBadge(name); badge.className = B.c; badge.textContent = B.t; // ((beta 7.69) its purpose)
      const ti = document.createElement('span'); ti.className = 'ti';
      const tn = document.createElement('span'); tn.className = 'tn'; tn.textContent = pfTaskLabel(name, inProj); if (inProj) { b.title = name; b.classList.add('pf-task'); }
      const ts = document.createElement('span'); ts.className = 'ts'; ts.textContent = [projSummary(name), m.site && m.site !== name ? m.site : ''].filter(Boolean).join(' · ');
      const phL = inProj ? pfPhotoLine(name) : '', tq = phL ? document.createElement('span') : null; if (tq) { tq.className = 'ts pf-ph'; tq.textContent = phL; } // ((beta 7.66, B8.5) its photos, and those it shares with which task
      const tp = document.createElement('span'); tp.className = 'tp';
      const bar = document.createElement('span'); bar.className = 'bar'; const fill = document.createElement('i'); fill.style.width = t.all ? `${Math.round((t.done / t.all) * 100)}%` : '0'; bar.appendChild(fill);
      const tx = document.createElement('span'); tx.textContent = t.completed ? `${patClosed(name) ? '🔒 ' : '✓ '}Completed ${dateOnly(m.completedAt)}${m.noDefects ? ' · no defects, FAT done' : ''}` : !t.n ? 'Not started' : t.next ? `Next: ${t.next}` : `${t.done} of ${t.all} steps`;
      tp.append(bar, tx); ti.append(tn, ts, ...(tq ? [tq] : []), tp); b.append(badge, ti);
      if (t.last) { const tl = document.createElement('span'); tl.className = 'tl'; tl.textContent = `Last edit ${fmtTime(t.last)}`; ti.insertBefore(tl, tp); } // v2.41
      if (m.sample) { const sb = document.createElement('span'); sb.className = 'badge sample'; sb.textContent = 'SAMPLE'; ti.prepend(sb); }
      b.addEventListener('click', () => openTask(name));
      const card = document.createElement('div'); card.className = `taskcard k-${k.toLowerCase()}${t.completed ? ' done' : ''}`; card.dataset.name = name;
      card.append(b, projTools(name, true)); // v2.26: Share, Folder and Delete on every project
      if (pfAutoOn()) { card.classList.add('pf-tkc'); card.prepend(pfTickEl([name], '', name)); } // ((beta 7.66, B11) its tick first: shown on the map, not opened)
      return card;
    };
    const nListed = pfT ? pfSheetRows(box, info, q, mkCard) : (shown.forEach((name) => box.appendChild(mkCard(name))), shown.length); // (beta 7.57, project folders)
    if (!nListed) { const p0 = document.createElement('p'); p0.className = 'hint'; p0.style.margin = '4px 2px'; p0.textContent = !names.length ? 'No other project yet.' : q ? 'No project matches the search.' : tmShow === 'done' ? 'No completed project.' : 'No project in progress.'; box.appendChild(p0); }
  }
  /* v2.26: the tools of a project, on its card: Share, Folder (its Drive folder from the online sheet) and Delete */
  const TOOL_ICON = { fix: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', accfix: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3', mbx: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z', info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01', send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z', ref: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14', share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5', folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6' };
  TOOL_ICON.pfopen = 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'; TOOL_ICON.pfdraw = 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4'; TOOL_ICON.more = 'M4 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M16.8 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0'; // ((beta 7.66, B5.5) map, pencil, more)
  TOOL_ICON.pfmove = 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM8.5 13.5h7M13 11l2.5 2.5L13 16'; // (beta 7.57, project folders) Move: a folder with an arrow
  function projTools(name, small) {
    const row = document.createElement('div'); row.className = 'tmtools'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', `Project ${name}`);
    if (!name) return row;
    const m = pmeta(name);
    const mk = (kind, label, fn, title) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = `tmtool ${kind}${/✓/.test(label) ? ' on' : ''}`; b.dataset.tool = kind; b.title = `${label.replace(/ ✓$/, '')}: ${title}`; b.dataset.tip = label.replace(/ ✓$/, '');
      b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TOOL_ICON[kind]}"/></svg>`;
      const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = label; b.appendChild(sr); b.setAttribute('aria-label', `${label} ${name}`); // v2.43 beta 2.1: icons; the name stays for screen readers
      b.addEventListener('click', (e) => { e.stopPropagation(); guard(() => fn(name), `${label} failed`); });
      if (kind === 'share' || kind === 'send') permMark(b, 'kmz'); // (beta 7.16, Permissions) project share and the team mailbox: KMZ export (🔒 when locked)
      row.appendChild(b); return b;
    };
    if (tmHooks.tools) tmHooks.tools(name, mk); // v2.43 beta 2: Send, through the team mailbox
    mk('share', 'Share', shareProject, 'Send this project: the whole project, with its photos (the one who opens it chooses Replace or Keep both)');
    if (C.driveLink(m.siteLink)) mk('folder', 'Folder', (n) => openExternal(C.driveLink(pmeta(n).siteLink)), 'Open its Google Drive folder');
    if (!small && name === S.project) mk('ref', refInfo(name) ? 'KMZ ✓' : 'KMZ', refTool, 'The KMZ reference of this project (e.g. the As-Plan for an As-Built): load, show or hide, replace'); // v2.28
    if (siteInfoRows(name).length > 1) mk('info', 'Site details', siteInfoOpen, 'The site details from the online sheet (OSP build ID, serial, PLA ID, site name…), to copy'); // v2.43 beta 2.1
    if (pfAutoOn() && name !== S.project) { const ob = mk('pfopen', 'Map', pfMapOpen, 'Open it on the map: work on it'); ob.classList.add('pf-open'); ob.disabled = !!routeMode; } // ((beta 7.66, B5.5) its map button and its pencil (B12))
    if (pfAutoOn() && name !== S.project && pfCanDraw(name)) { const db = mk('pfdraw', 'Drawing', pfDraw, cefHooks.isCef && cefHooks.isCef(name) ? 'Open its CEF plan' : 'Open it in the Drawing'); db.classList.add('pf-draw'); db.disabled = !!routeMode; }
    if (pfOn()) { const au = pfAutoOn(), pb = mk('pfmove', au ? 'More' : 'Move', () => pfBtnMenu(PF.pkey(name), pb), au ? 'Open it, the Drawing, its CEF plan or splicing, share it, Cut, Move to folder…, Delete' : 'Cut it and Paste it in a folder, or Move to folder…'); pb.setAttribute('aria-haspopup', 'menu'); pb.setAttribute('aria-expanded', 'false'); if (au) { pb.querySelector('path').setAttribute('d', TOOL_ICON.more); pb.classList.add('pf-more-t'); } } // (beta 7.57, project folders) once there is a folder ((beta 7.66) with the app's folders: the task's whole menu)
    if (!(pfOn() && pfAutoOn())) mk('del', 'Delete', deleteProject, `Delete this project from this ${DEV}`); // ((beta 7.80, interface fix 13) one Delete for a project: its More menu's "Delete task…". While a card has no such menu, its bin)
    return row;
  }
  /** v2.28: the KMZ reference from the open project's card: load one, or show / hide, replace or remove it. */
  async function refTool(name) {
    const info = refInfo(name);
    if (!info) { $('refInput').value = ''; $('refInput').click(); return; }
    const hidden = (S.refHidden || {})[name];
    const how = await ask('KMZ reference', `${info.name}: ${[info.n.lines && `${info.n.lines} line${info.n.lines === 1 ? '' : 's'}`, info.n.pins && `${info.n.pins} pin${info.n.pins === 1 ? '' : 's'}`, info.n.plan && `As-Plan: ${info.n.plan} element${info.n.plan === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}${hidden ? ' · hidden on the map' : ''}.`,
      [{ label: 'Cancel', value: '' }, { label: hidden ? 'Show on the map' : 'Hide on the map', value: 'toggle' }, { label: 'Remove', value: 'remove' }, { label: 'Replace…', value: 'replace', primary: true }]);
    if (how === 'toggle') $('refToggle').click(); else if (how === 'remove') $('refRemove').click(); else if (how === 'replace') { $('refInput').value = ''; $('refInput').click(); }
  }
  /** Share one project: the project file (records and photos, for a colleague of your company); a PAT or cleanup can also go as
      its locked KMZ for the next stage. */
  async function shareProject(name) {
    if (!permGate('kmz', 'share')) return; // (beta 7.16, Permissions) project share goes with KMZ export
    const m = pmeta(name), st = m.mode === 'acceptance' ? m.stage || 'PAT' : '';
    const hand = (st === 'PAT' || st === 'Cleanup') && !m.noDefects && !m.sample ? 'For the contractor, use Hand on.' : ''; // ((beta 7.80, interface fix 14) Share sends the project file, for a colleague of the company, with no question first; Hand on is the only way to the locked KMZ. Until 7.79 Share asked: PAT KMZ or Project file)
    if (!profileOk()) { toast('Enter your details first (Settings → You)'); return; }
    const U = m.mode !== 'acceptance' ? await shareChoice(name) : null; // v2.42.18: a survey: with its update number ((beta 7.57) always the whole project)
    if (m.mode !== 'acceptance' && !U) return;
    const blob = await bundleZip([name], U ? { update: U } : undefined); busy(false);
    LOG.info('project.share', { kind: projKind(name), mb: +(blob.size / 1048576).toFixed(1), ...(U ? { update: U.n, full: U.full, records: U.pts ? U.pts.length : null, gone: U.nGone, route: U.route } : {}) });
    const sent = U ? () => { S.meta[name] = { ...pmeta(name), shares: { n: U.n, at: U.at, full: U.full } }; persist(); LOG.info('project.share.sent', { update: U.n, full: U.full }); if (!$('projects').hidden) renderProjects(); } : null;
    await shareFile(blob, `G-eSAA_${String(name).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60)}_${U && !U.full ? `update${U.n}_` : ''}${todayIso()}.zip`, 'application/zip', sent, hand); // v2.42.4: the phone's date (was UTC)
  }
  const pl1 = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  /** v2.42.18: each share of a survey is numbered, so the other phone says which one it opened. (beta 7.57, no merge) Share always sends the whole project:
      the owner, "two users' edits are never merged": the other phone opens it in place of its copy, or beside it. "Only the changes" is gone (the team
      mailbox still sends its own); the number stays, to say "update N". Returns { n, full: true, since: '', at, pts: null, route: true, sender, nGone } or
      null (cancelled). */
  async function shareChoice(name) {
    const m = pmeta(name), sh = m.shares || {}, at = new Date().toISOString(), all = points.filter((p) => p.project === name);
    const n = (sh.n || 0) + 1, u = S.user || {}, sender = String(u.email || u.mobile || u.name || '').trim().toLowerCase();
    const text = `The whole project: ${pl1(all.length, 'record')} · ${pl1(projPhotos(name), 'photo')}, with its Drawing, Plan style, plan template, splicing details and CEF plans. This is update ${n}${sh.n ? ` (update ${sh.n} was shared ${fmtTime(sh.at)})` : ''}.\n\nNext: pick Viber, Messenger, Quick Share or Gmail. The other phone opens the file in G-eSAA. If it already has this project, it is asked: Replace its copy with yours, or Keep both. The two copies are never put together.`;
    const pick = await ask(`Share “${name}”`, text, [{ label: 'Cancel', value: '' }, { label: 'The whole project', value: 'full', primary: true }]); if (!pick) return null;
    return { n, full: true, since: '', at, pts: null, route: true, sender, nGone: Object.keys(m.gone || {}).length };
  }
  /** v2.42.18: a project's details as they go in a shared file: without this phone's share counts; with only the changes, the
      route only when it changed (an older route never undoes the other phone's). */
  /** (stage 40, item 159) What an update's Drawing edits did here, said after it is opened (R: its result): each was put in, and this phone's own stay. */
  function shareMeta(name, U) { const { shares, recv, updates, team, chg, ...m } = pmeta(name); /* ((beta 7.57, no merge) always the whole project: its route, cables and existing cables as they are (until 7.56 only the changes left them out when unchanged)) */ delete m.folder; delete m.pfPath; delete m.cefSwap; /* ((beta 7.61, G) the sites this phone's user is to check after taking CEF plans alone: this phone's) */ /* ((beta 7.57, folders) its folder in the Projects list: this phone's own */ delete m.tplUse; delete m.logoUse; delete m.cefTplUse; /* ((beta 7.57, matching shares; E17) the template, logo and CEF template that came with it: named in the file (tpl), kept per phone */ delete m.dupOk; delete m.phPin; delete m.numPin; delete m.lblPin; delete m.cabPin; /* (Drawing photos; (beta 7.10, Drawing labels): the photos, numbers, pole details and cable labels placed by hand stay on this phone for now) */ delete m.planGrid; delete m.planRoads; /* ((beta 7.10, Plan kept) the grid kept with them and the plan's roads too) */ delete m.mvPin; delete m.mvStyle; delete m.mvKind; delete m.poleAt; /* ((beta 7.11, Drawing tools) the items turned and styled, the poles moved on the plan: on this phone too) */ delete m.mvText; delete m.mvOrder; delete m.drwNotes; delete m.mvHide; /* ((beta 7.12, Drawing edit) the texts edited, the draw order, the texts and photos added: on this phone, as the other Drawing edits) */ if (typeof m.notes !== 'string') delete m.notes; /* ((beta 7.16, Fixes) the remarks go to the team again (a text only), as before beta 7.12 */ delete m.tpl; /* ((beta 7.15, Client templates) the project's client template: on this phone in this beta) */ delete m.mvTurn; delete m.mvRec; /* ((beta 7.14, Changed by hand) its notes of what was changed by hand: the same) */ delete m.plLock; /* ((beta 7.21, fast edits) the places kept: on this phone, with its plan) */ delete m.autoOff; /* ((beta 7.22, automatic) Automatic On / Off: this phone's, as the Drawing's other state) */ delete m.drwAt; delete m.drwGone; delete m.look; delete m.lookSaid; delete m.lookOut; /* ((beta 7.29) its Plan style rides with the Drawing's too) */ /* ((beta 7.24, Drawing edits shared) all of these travel in points.json's drawing (drwPack), merged item by item; meta as before for the apps before it) */ delete m.rtaEd; /* ((beta 7.26, RTA plans editable) the plans' own Drawing edits: with the Drawing's too */ return m; } // (v2.42.20: + the fibers; beta 3.3: + who made them)
  /** Delete a project (any, not only the open one): always asked first. (stage 11, small) A completed one too, with no admin's approval (the
      owner: "remove the PIN requirement for deletion of completed sites. allow each user to delete as they needed."; from v2.22 it took an
      approval code or the admin PIN). (beta 7.59) It moves to Recently deleted for 7 days (binDelete). */
  async function deleteProject(name) {
    if (pointsLost) throw new Error(`The records did not load from the ${DEV}\u2019s storage at start: close and reopen G-eSAA first`); // v2.42.4
    const ok = await ask(`Delete “${name}”?`, binText(name), [{ label: 'Keep', value: false }, { label: 'Delete', value: true, primary: true, danger: true }]);
    if (!ok) return; const had = new Set(binList().map((x) => x.k)); await binDelete(name);
    { const bin = binList().map((x) => x.k).filter((k) => !had.has(k)); if (bin.length) pfDid(`${pfInProj(PF.folderOf(pfList(), S.meta || {}, name)) || pfAutoOn() ? 'task' : 'project'} deleted`, { bin }); } // ((beta 7.67) Undo in the list too
  }
