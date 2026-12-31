  const CAT_PURPOSES = { survey: ['As-plan', 'As-built', 'Audit', 'CEF-plan'], PAT: ['PAT'], Cleanup: ['Cleanup'], FAT: ['FAT'] }; // purposes of each task category
  const ROLE_PURPOSES = { all: ['As-plan', 'As-built', 'Audit', 'CEF-plan', 'PAT', 'Cleanup', 'FAT'], plan: ['As-plan', 'CEF-plan'], build: ['As-built', 'Audit', 'PAT', 'Cleanup', 'FAT'] };
  /** Vendor printed on the form: the user's company, or (admin) the vendor of that part of the site. */
  function vendorFor(t, purpose) {
    const me = (S.user && S.user.company) || '', vs = vendorsOf(t);
    if (!t || !vs.length || (!isAdminCo() && vs.map(normCo).includes(normCo(me)))) return me;
    if (vs.length < 2) return vs[0];
    return purpose === 'As-plan' ? vs[0] : vs.slice(1).join(', ');
  }
  const extraOf = (t, key) => { const e = (t && t.extra || []).find(([k]) => normCo(k) === normCo(key)); return e ? e[1] : ''; };
  const CAT_CODE = { survey: 'SURVEY', PAT: 'PAT', Cleanup: 'CLEANUP', FAT: 'FAT' };
  /** Task category _ project name _ PLA ID _ site name, e.g. PAT_KV_MIN2463_TCFGACGRANDAVAODDS. */
  const joinParts = (parts) => parts.map((x) => String(x || '').trim()).filter(Boolean).join('_');
  /** Site in the picker: Territory_Project Name_Serial Number_PLA ID_Site name (v2.11). */
  const siteLabel = (t) => joinParts([t.territory || extraOf(t, 'Territory'), extraOf(t, 'Project Name'), extraOf(t, 'Serial Number'), t.site, t.project]).slice(0, 140) || t.id;
  /** Location / site on the forms: Serial Number_PLA ID_Site name. */
  const siteLoc = (t) => joinParts([extraOf(t, 'Serial Number'), t.site, t.project]).slice(0, 120);
  /** Project name: Task category_Project Name_Serial Number_PLA ID_Site name, e.g. PAT_KV_TRS-PSOW26-KV-0011_MIN2463_TCFGACGRANDAVAODDS. */
  const autoName = (t, cat) => joinParts([CAT_CODE[cat] || '', extraOf(t, 'Project Name'), extraOf(t, 'Serial Number'), t.site, t.project]).slice(0, 100);
  const siteDetail = (t) => [vendorsOf(t).length && `Vendor: ${vendorsOf(t).join(', ')}`, ...(t.extra || []).slice(0, 2).map(([k, v]) => `${k}: ${v}`), t.id && `ID: ${t.id}`].filter(Boolean).join(' · ');
  /** What a project made from a sheet row keeps (shown in Projects, printed on the forms). */
  /** beta 3.8: each project made from a sheet site takes the site's Drive folder link as the sheet has it now (added or corrected
      after the project was made); a blank cell takes nothing away. */
  function folderLinks() {
    const T = (S.cloud && S.cloud.tasks) || []; if (!T.length || !S.meta) return 0; let n = 0;
    allProjects().forEach((name) => { const m = S.meta[name]; if (!m || !m.taskId) return; const t = T.find((x) => x.id === m.taskId);
      if (t && t.link && t.link !== m.siteLink) { S.meta[name] = { ...m, siteLink: t.link }; n++; } });
    if (n) { LOG.info('site.folder.links', { n }); try { if (!$('projects').hidden) renderProjects(); } catch (e) { /* at start */ } }
    return n;
  }
  const siteMeta = (t) => (t ? { taskId: t.id, siteLink: t.link || '', siteExtra: t.extra || [], ...(t.globeRep ? { globeRep: t.globeRep } : {}),
    siteName: t.project || '', plaId: t.site || '', serial: extraOf(t, 'Serial Number') || '', territory: t.territory || extraOf(t, 'Territory') || '' } : {}); // v2.34: for the plan drawing's title blocks (v2.42.12: its territory, for the CSE Lead)
  /* v2.41: the site's details from the Project Data sheet: the columns between Territory and OSP VENDOR (Project Name, Serial Number,
     PLA ID, site name…), which the vendor keeps up to date. Shown in New project and Project details, editable there (the changes stay
     with the project on this phone); they go on the plan's title blocks, the completion report and the DXF's README. The sheet script
     v2.41 sends exactly those columns (t.cols); an older script sends the other columns (t.extra), the PLA ID and the site name. */
  function sfSkip(k) { return /^(region|territory|osp vendor|vendor|contractor|gdrive link|drive link|link|status|osp build id|task id)$/i.test(String(k).trim()); }
  function taskFields(t) {
    if (!t) return [];
    if (Array.isArray(t.cols) && t.cols.length) return t.cols.filter((x) => Array.isArray(x) && x[0]).map(([k, v]) => [String(k).slice(0, 40), String(v == null ? '' : v).slice(0, 100)]).slice(0, 12);
    return [...(t.extra || []).filter(([k]) => !sfSkip(k)), ...(t.site ? [['PLA ID', t.site]] : []), ...(t.project ? [['Site name', t.project]] : [])].slice(0, 12);
  }
  function siteFieldsOf(name) {
    const m = pmeta(name);
    if (Array.isArray(m.siteFields) && m.siteFields.length) return sfRows(isOdn(name), m.siteFields);
    if (!m.taskId) return [];
    return sfRows(isOdn(name), [...(m.siteExtra || []).filter(([k]) => !sfSkip(k)), ...(m.plaId ? [['PLA ID', m.plaId]] : []), ...(m.siteName ? [['Site name', m.siteName]] : [])]);
  }
  /* (beta 7.78, the owner, 25 Dec 2026: "for ODN, project details will be change, these are the rows that it will take, Project Name, PLA ID, OLT ID, OLT Name, Site Name") An ODN project's details have these
     rows, in this order, whatever the sheet's columns are; another one with something typed (a serial number) stays under them, so nothing typed is lost. A project of another type keeps its own rows: one
     that was an ODN has its Serial Number back, and no empty OLT row. sfRows: the rows F of a project (odn: it is an ODN); it changes nothing. */
  const SF_ODN = [['Project Name', /project\s*name/i], ['PLA ID', /pla\s*id/i], ['OLT ID', /^\s*olt\s*id\s*$/i], ['OLT Name', /^\s*olt\s*name\s*$/i], ['Site Name', /site\s*name|searchring|segment/i]], sfIsOlt = (k) => /^\s*olt\s*(id|name)\s*$/i.test(k);
  function sfRows(odn, F) {
    const L = (F || []).map(([k, v]) => [k, v == null ? '' : String(v)]); if (!L.length) return F || [];
    if (!odn) { if (!L.some(([k]) => sfIsOlt(k))) return F; const G = L.filter(([k, v]) => !sfIsOlt(k) || v.trim()); if (!G.some(([k]) => /serial/i.test(k))) G.splice(1, 0, ['Serial Number', '']); return G; }
    const used = new Set(), top = SF_ODN.map(([k, re]) => { const at = L.map((x, i) => i).filter((i) => !used.has(i) && re.test(L[i][0])), i = at.find((q) => L[q][1].trim()) ?? at[0]; if (i == null) return [k, '']; used.add(i); return [k, L[i][1]]; });
    return top.concat(L.filter(([, v], i) => !used.has(i) && v.trim()));
  }
  /** The row of G that is the row k of another task's details: by its name, else by what it holds (Site Name, a sheet's "SearchRing Name / Site Name"). */
  const sfSame = (G, k) => { const r = SF_ODN.find((x) => x[0] === k); return G.find((x) => x[0] === k) || (r && G.find((x) => r[1].test(x[0]))) || null; };
  /* The OLT of an ODN project: as Project details says it (oltDet), and its pin on the map (oltPin; its own SITE NAME / ID: siteRecOwn). The owner: "OLT name and id will be compare to the Single line
     diagram and the PIN of the surveyed plan. it should be align else flagged it." The splicing (its single line, its title blocks, the FTP) and the OLT's CEF plan print Project details'; where the pin says
     another, it is said on the splicing, on the ODN network page, in the checks before an export and under Project details, with one button (oltFix) that asks which one is right. A pin with no name of its own
     goes by the details. */
  const oltDet = (name) => { const F = siteFieldsOf(name); return { name: sfGet(F, SF_ODN[3][1]).trim(), id: sfGet(F, SF_ODN[2][1]).trim() }; }, oltSay = (o) => [o.name, o.id].filter(Boolean).join(' / ');
  const oltPin = (name) => points.find((p) => p.project === name && elemOf(p) === 'Site' && p.siteKind === 'OLT' && !isRef(p)) || null;
  /** (beta 7.79, the owner's gap 32) The OLT as it is printed: Project details', and where only its name or only its ID is typed there and is the pin's too, the other half from the pin (half: which one is missing in
      the details, else ''). It writes nothing. */
  const oltUp = (v) => String(v || '').toUpperCase().replace(/\s+/g, ' ').trim();
  function oltFull(name, pin) {
    const d = oltDet(name), own = pin && siteRecOwn(pin); if (!own || !own.name || !own.id || !d.name === !d.id) return { ...d, half: '' };
    if (d.name) return oltUp(d.name) === oltUp(own.name) ? { name: d.name, id: own.id, half: 'OLT ID' } : { ...d, half: '' }; return oltUp(d.id) === oltUp(own.id) ? { name: own.name, id: d.id, half: 'OLT Name' } : { ...d, half: '' };
  }
  /** { k: 'differ' | 'none' (no OLT in the details yet, or half of it), t: in words, det, own, pin } or null: nothing to say. */
  function oltCheck(name) {
    const n = name || S.project; if (!n || !isOdn(n)) return null; const pin = oltPin(n), own = pin && siteRecOwn(pin); if (!own) return null;
    const det = oltDet(n), up = oltUp, eq = (a, b) => !a || up(a) === up(b), half = oltFull(n, pin).half;
    if (!det.name && !det.id) return { k: 'none', t: `Project details has no OLT ID and OLT Name yet: the OLT\u2019s pin on the map says \u201c${oltSay(own)}\u201d`, det, own, pin };
    if (half) return { k: 'none', t: `Project details has no ${half} yet: the OLT\u2019s pin on the map says \u201c${oltSay(own)}\u201d`, det, own, pin };
    if (own.id ? eq(det.name, own.name) && eq(det.id, own.id) : [det.name, det.id].some((v) => v && up(v) === up(own.name))) return null; // (a pin with one name: it is the one or the other)
    return { k: 'differ', t: `The OLT is \u201c${oltSay(det)}\u201d in Project details and on the single line diagram, but \u201c${oltSay(own)}\u201d on its pin on the map`, det, own, pin };
  }
  /** Asks which one is right and writes the other: { ok, name: the OLT as it is said now }. */
  async function oltFix(name) {
    const n = name || S.project, X = oltCheck(n); if (!X) return { ok: true, name: '' }; if (!permGate('edit', 'the OLT\u2019s name')) return { ok: false };
    const v = await ask(X.k === 'none' ? 'The OLT in Project details' : 'Which one is right?', X.k === 'none' ? `${X.t}. Taken from the pin, it goes on the single line diagram and the cover page. You can correct it in Project details.` : `${X.t}. The other one is changed to it: the map, the plan, the splicing and the cover page then say the same.`,
      [{ label: 'Cancel', value: '' }, ...(X.k === 'none' ? [] : [{ label: `The pin: ${oltSay(X.own)}`, value: 'pin' }]), X.k === 'none' ? { label: 'Take the pin\u2019s', value: 'pin', primary: true } : { label: `Project details: ${oltSay(X.det)}`, value: 'det', primary: true }]); if (!v || !allProjects().includes(n)) return { ok: false };
    if (v === 'pin') { const one = !X.own.id, id = one && /\d/.test(X.own.name) && !/\s/.test(X.own.name), F0 = siteFieldsOf(n), F = (F0.length ? F0 : sfBlank(true)).map((x) => x.slice()), put = (i, w) => { F.find(([k]) => SF_ODN[i][1].test(k))[1] = w; }; if (one) put(id ? 2 : 3, X.own.name); else { put(2, X.own.id); put(3, X.own.name); } S.meta[n] = { ...pmeta(n), siteFields: F }; persist(); }
    else { const p = points.find((q) => q.id === X.pin.id); if (!p) return { ok: false }; if (tmHooks.locked && tmHooks.locked(p.id, 'edit')) { toast('The OLT\u2019s pin is locked: its record is accepted', 5000); return { ok: false }; }
      const rec = { ...p, poleId: oltSay(X.det), updated: new Date().toISOString(), updatedBy: byLine() }; await dbPut('points', rec); const i = points.findIndex((q) => q.id === rec.id); if (i >= 0) points[i] = rec; changedAfterApproval(n, 'record'); renderPoles(); }
    LOG.info('olt.same', { by: v }); if (!$('projects').hidden) renderProjects(); if (!$('export').hidden) xChecksRender(); if (drw && drw.project === n && !$('drawing').hidden) openDrawing(true);
    toast(`The OLT is \u201c${oltSay(v === 'pin' ? oltDet(n) : X.det)}\u201d everywhere now`, 3500); return { ok: true, name: siteNameOf(n, oltPin(n)) };
  }
  function sfGet(F, re) { return ((F || []).find(([k]) => re.test(k)) || [])[1] || ''; }
  /** beta 6.0: the project's details from the online sheet (as Project details keeps them): Project Name, PLA ID, serial number and
      site name; the same sources as the plan's title blocks. known: at least one of them. */
  function siteDetailsOf(name) {
    const m = pmeta(name), task = m.taskId && S.cloud && (S.cloud.tasks || []).find((t) => t.id === m.taskId), SF = siteFieldsOf(name);
    const proj = sfGet(SF, /project\s*name/i) || (task && extraOf(task, 'Project Name')) || ((m.siteExtra || []).find(([k]) => /project\s*name/i.test(k)) || [])[1] || '';
    const { siteName: site, plaId: pla, serial } = site3(name);
    return { proj, pla, serial, site, known: !!(proj || pla || serial || site) };
  }
  /** The title-block fields from the site details: site name, PLA ID, serial number (and the project name / type). */
  const SF3 = { siteName: /site\s*name|searchring|segment/i, plaId: /pla\s*id/i, serial: /serial/i };
  function sfMeta(F) { return { siteName: sfGet(F, SF3.siteName), plaId: sfGet(F, SF3.plaId), serial: sfGet(F, SF3.serial) }; }
  /** (beta 7.79, the owner's gap 34: what is emptied in Project details prints empty) The rows F written on a project's settings m, with the older copies of Site Name, PLA ID and Serial Number (m.siteName, .plaId,
      .serial). One emptied by hand (was: what the three rows showed before) has its copy emptied and a mark, m.siteOff { plaId: 1 }, that travels with the project; typed again, the mark is off. One never filled is
      left as it was. */
  /** (beta 7.80, interface fix 24) A PAT, Cleanup or FAT asks for the site twice: its Site Name, and the Location of its form. The Location says what the site's details say (Serial Number_PLA ID_Site name, as New project
      puts it: beta 7.66) and follows them, until the user types something there (m.siteAuto: what the app put; '' once typed by hand). One already typed never changes by itself, nor does a completed one's form.
      made: the project is being made: what New project put there is the app's. */
  function locAuto(m, made) {
    if (!m || m.mode !== 'acceptance' || m.completedAt) return m; const s = joinParts([m.serial, m.plaId, m.siteName]).slice(0, 120), now = String(m.site || '').trim();
    if (made) { if (s && (!now || now === s)) m.site = m.siteAuto = s; return m; }
    if (m.siteAuto ? m.siteAuto === m.site : m.siteAuto === undefined && !now && s) m.site = m.siteAuto = s; return m;
  }
  function sfPut(m, F, was) {
    const now = sfMeta(F), off = { ...(m.siteOff || {}) }; for (const k of Object.keys(SF3)) { if (String(now[k] || '').trim()) { m[k] = now[k]; delete off[k]; } else if (String((was && was[k]) || '').trim()) { m[k] = ''; off[k] = 1; } }
    m.siteFields = F; if (Object.keys(off).length) m.siteOff = off; else delete m.siteOff; return m;
  }
  /** (beta 7.79) Site Name, PLA ID and Serial Number of a project, the one place they are read from (plans, splicing, CEF plan, folders, reports): its row; a row emptied by hand: nothing, also with the online sheet
      (the owner's choice); an empty row and no sheet job: nothing; else the copy, then the sheet's. gone: the ones emptied that had a value (.any: one of them, so the project's older location text does not stand in). */
  function site3(name) {
    const m = pmeta(name), off = m.siteOff || {}, F = siteFieldsOf(name), f = sfMeta(F), kept = Array.isArray(m.siteFields) && m.siteFields.length > 0, task = m.taskId && S.cloud && (S.cloud.tasks || []).find((t) => t.id === m.taskId), out = { gone: { any: false } };
    const alt3 = { siteName: m.siteName || (task && task.project), plaId: m.plaId || (task && task.site), serial: m.serial || (task && extraOf(task, 'Serial Number')) || ((m.siteExtra || []).find(([k]) => /serial/i.test(k)) || [])[1] };
    for (const [k, re] of Object.entries(SF3)) { const row = String(f[k] || '').trim() ? f[k] : '', stop = !row && (off[k] || (kept && !m.taskId && F.some((x) => re.test(x[0])))); if (stop && (off[k] || alt3[k])) out.gone[k] = out.gone.any = true; out[k] = row || (stop ? '' : alt3[k] || ''); }
    return out;
  }
  /** v2.42.19: the site details of a project with no site of the sheet: the sheet's columns (as its sites have them), else these. */
  const SF_DEFAULT = ['Project Name', 'Serial Number', 'PLA ID', 'Site name'];
  function sfBlank(odn) { if (odn) return SF_ODN.map(([k]) => [k, '']); const t = ((S.cloud && S.cloud.tasks) || []).find((x) => Array.isArray(x.cols) && x.cols.length); return (t ? t.cols.map(([k]) => String(k).slice(0, 40)) : SF_DEFAULT).slice(0, 12).map((k) => [k, '']); }
  /** v2.42.19: the site's details as boxes, each editable. (beta 7.66, B3) No field is locked any more, whatever the sheet or the company says
      (siteReq is no longer read): a site of the online sheet is a shortcut, and its details can always be typed or corrected. */
  function renderFieldBox(box, F, onEdit, note, head) {
    box.innerHTML = ''; box.hidden = !F || !F.length; if (box.hidden) return;
    const h = document.createElement('b'); h.textContent = head || 'Site details · Project Data sheet'; box.appendChild(h);
    F.forEach(([k, v], i) => {
      const row = document.createElement('label'), t = document.createElement('span'), inp = document.createElement('input');
      row.className = 'sf'; t.textContent = k; inp.type = 'text'; inp.value = v || ''; inp.maxLength = 100; inp.setAttribute('aria-label', k); inp.dataset.i = String(i);
      inp.addEventListener('input', () => onEdit(i, inp.value.replace(/\s+/g, ' ').trimStart().slice(0, 100)));
      row.append(t, inp); box.appendChild(row);
    });
    if (note) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = note; box.appendChild(p); }
  }
  let npFields = null;
  let npFile = null, npFileKind = '', npSite = null, npAuto = '', npTried = false;
  /* (beta 7.66, the New project form) Territory (npTerr: T1…T8), the project's details (a site of the sheet, npSite, or typed: npFields), the
     folder they make (its name from the details, or typed after Change: npFolderOwn), then Task and Type. The task's name inside is the folder's
     name and its code, made unique (GeProjFold.innerName). A name given outright in #npName (out of sight: the team code and the tests set it) is
     the project's name as before 7.66, with the territory and the details optional. */
  let npTerr = '', npFolderOwn = '', npFolderEditing = false, npSiteEdit = false;
  const npUp = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  /** The project's details as the form has them: { proj, serial, pla, site } from its boxes (a site's own where a box is empty). */
  function npDet() {
    const F = npFields || [], t = npSite, g = (re) => npUp(sfGet(F, re)), had = t && F.tid === t.id ? sfMeta(taskFields(t)) : {}, d3 = (k, v) => g(SF3[k]) || (npUp(had[k]) ? '' : npUp(t && v)); // ((beta 7.79, gap 34) one the sheet filled in and the user emptied: not the sheet's again)
    return { proj: g(/project\s*name/i) || npUp(t && extraOf(t, 'Project Name')), serial: d3('serial', t && extraOf(t, 'Serial Number')), pla: d3('plaId', t && t.site), site: d3('siteName', t && t.project) };
  }
  const npHasDet = () => !!npSite || (npFields || []).some(([, v]) => npUp(v));
  const npOutright = () => $('npName').value.trim().slice(0, 100);
  const npKindNow = () => { const k = $('npCat').value; return k === 'survey' ? $('npPurpose').value || '' : k || ''; };
  const npAutoFolder = () => window.GeProjFold.folderName(npDet(), 100) || npUp(npSite && (siteName(npSite) || npSite.id)).slice(0, 100);
  const npLocNow = () => { const d = npDet(); return joinParts([d.serial, d.pla, d.site]).slice(0, 120); };
  /** A project's folder key (GeProjFold.keyOf: its details, else its sheet row, else its name). */
  const projKeyOf = (n) => window.GeProjFold.keyOf(siteDetailsOf(n), pmeta(n).taskId, n);
  const npKey = () => window.GeProjFold.keyOf(npDet(), npSite && npSite.id, npAutoFolder());
  /** The projects already on this phone in the folder these details make. */
  const npSame = () => { if (!npHasDet()) return []; const k = npKey(); return allProjects().filter((n) => projKeyOf(n) === k); };
  /* (beta 7.67, the owner: "allow detecting if project are duplicate vs the current project folders") The projects in the list, one group per project
     folder (its tasks, its details, its folder's id), and the ones these details look like (GeProjFold.lookAlikes): the same Serial Number, PLA ID or
     Site name written another way, or the same folder name. */
  function npGroups() {
    const PF = window.GeProjFold, L = pfList(), M = S.meta || {}, G = new Map();
    for (const n of allProjects()) {
      const f = PF.path(L, PF.folderOf(L, M, n)).filter((x) => x.auto === 'proj').pop(), k = projKeyOf(n), id = f ? `f:${f.id}` : k, d = siteDetailsOf(n);
      const g = G.get(id) || G.set(id, { fid: f ? f.id : '', name: f ? f.name : PF.folderName(d, 100) || n, key: f ? f.key : k, keys: [], tasks: [], d: { proj: '', serial: '', pla: '', site: '' } }).get(id);
      g.tasks.push(n); if (!g.keys.includes(k)) g.keys.push(k); for (const x of Object.keys(g.d)) if (!g.d[x] && d[x]) g.d[x] = d[x];
    }
    return [...G.values()];
  }
  const npLike = () => (npHasDet() ? window.GeProjFold.lookAlikes(npDet(), npGroups(), npKey(), npFolder()) : []);
  /** What a project that is there already holds, in words: "As-Plan, As-Built · Added 12 Dec 2026". */
  const npHeld = (g) => [g.tasks.map((n) => pfTaskLabel(n, true)).join(', '), pfAddedText(g.tasks)].filter(Boolean).join(' · ');
  const npSameTx = (x) => (x.same[0] === 'name' ? 'the same folder name' : `the same ${x.same.join(x.same.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1')}`);
  /** Open a project that is there already: its latest task (FAT, then Defects, PAT, As-Built, As-Plan), or the task given. */
  const npOpenThere = (tasks) => guard(async () => { const PF = window.GeProjFold, have = tasks.slice().sort((a, b) => PF.ORDER.indexOf(PF.taskKind(pmeta(b))) - PF.ORDER.indexOf(PF.taskKind(pmeta(a))) || b.localeCompare(a))[0] || ''; if (!have) return; S.project = have; persist(); renderPoles(); await closeAll(); fitProject(); toast(`Now working on: ${projShown(have)}`); });
  /** Add a task to a project that is there already, in place of a second one like it (the task chosen in the form comes along). */
  const npAddThere = (g) => guard(async () => { const kind = npKindNow(); npReset(); await closeSheet(); atOpen(g.fid, { kind }); });
  /** Create, with a project like it in the list: asked. Returns true to go on (made as the form says). */
  async function npDupAsk(kind) {
    const L = npLike(), ex = L.filter((x) => x.exact), PF = window.GeProjFold, lab = PF.TASK[kind][1];
    if (ex.length) { // the same project: the new task goes in its folder; asked only when it has a task of that kind
      const had = npSame().filter((n) => PF.taskKind(pmeta(n)) === kind); if (!had.length) return true;
      const last = had.slice().sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0], next = PF.taskLabel(kind, npInner(kind).n);
      const v = await ask(`This project already has ${/^[AF]/.test(lab) ? 'an' : 'a'} ${lab}`, `“${npFolder()}”\nIt holds: ${npHeld(ex[0].g)}`, [{ label: `Open ${pfTaskLabel(last, true)}`, value: 'open', primary: true }, { label: `Make ${next}`, value: 'go' }, { label: 'Cancel', value: '' }]);
      LOG.info('project.new.dup', { exact: true, n: had.length, pick: v || 'cancel' }); if (v === 'open') npOpenThere([last]); return v === 'go';
    }
    if (!L.length) return true;
    const x = L[0], more = L.length - 1;
    const v = await ask('Is this project already in Projects?', `“${x.g.name}” has ${npSameTx(x)}.\nIt holds: ${npHeld(x.g)}${more ? `\n${more === 1 ? 'One more project looks' : `${more} more projects look`} like it too.` : ''}`,
      [{ label: 'Open it', value: 'open', primary: true }, ...(x.g.fid ? [{ label: `Add ${lab} to it`, value: 'add' }] : []), { label: 'Make a new project', value: 'go' }, { label: 'Cancel', value: '' }]);
    LOG.info('project.new.dup', { exact: false, n: L.length, pick: v || 'cancel' });
    if (v === 'open') npOpenThere(x.g.tasks); else if (v === 'add') npAddThere(x.g); return v === 'go';
  }
  /** The projects that look like this one, under the folder line as the details are typed: each with Open it and Add a task…. */
  function npDupRender() {
    const box = $('npDup'), L = npLike().filter((x) => !x.exact); box.hidden = !L.length; box.innerHTML = ''; if (!L.length) return;
    const h = document.createElement('b'); h.textContent = L.length === 1 ? 'A project like this is already in Projects' : `${L.length} projects like this are already in Projects`; box.append(h);
    for (const x of L.slice(0, 3)) {
      const r = document.createElement('div'), t = document.createElement('span'), nm = document.createElement('b'), s = document.createElement('small'), a = document.createElement('span'); r.className = 'npdr'; a.className = 'row';
      nm.textContent = x.g.name; s.textContent = `Has ${npSameTx(x)}. ${npHeld(x.g)}`; t.append(nm, s);
      const mk = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = label; b.setAttribute('aria-label', `${label}: ${x.g.name}`); b.addEventListener('click', fn); a.append(b); };
      mk('Open it', () => npOpenThere(x.g.tasks)); if (x.g.fid) mk('Add a task…', () => npAddThere(x.g));
      r.append(t, a); box.append(r);
    }
    if (L.length > 3) { const p = document.createElement('small'); p.textContent = `and ${L.length - 3} more`; box.append(p); }
  }
  /** The folder's name: typed after Change, else the one its tasks already have (an inner name read back), else the details. */
  function npFolder() {
    if (npUp(npFolderOwn)) return npUp(npFolderOwn).slice(0, 100);
    const had = npSame().map((n) => { const o = window.GeProjFold.innerOf(n, window.GeProjFold.taskKind(pmeta(n))); return o && o.folder; }).find(Boolean);
    return had || npAutoFolder();
  }
  /** The new task's name inside: { name, n } (B4.2). */
  function npInner(kind) {
    const PF = window.GeProjFold, nOf = npSame().filter((n) => PF.taskKind(pmeta(n)) === kind).length;
    return PF.innerName(npFolder(), kind, nOf, (x) => allProjects().includes(x) || !!(S.meta && S.meta[x]), 100);
  }
  /** (beta 7.66, B4.3) The open project as the screen names it: "<site name> · <task>" for a task with an inner name, else its own name. */
  function projShown(n) {
    const PF = window.GeProjFold; if (!n || !PF) return n || '';
    const kind = PF.taskKind(pmeta(n)), o = PF.innerOf(n, kind); if (!o) return n;
    return `${siteDetailsOf(n).site || o.folder} · ${PF.taskLabel(kind, o.n)}`;
  }
  /** (beta 7.69, navigation 7; the owner: the site only) The same beside the badge, which says the task: the site's name, with the number of a second task of its kind. */
  function projBeside(n) {
    const PF = window.GeProjFold, o = n && PF ? PF.innerOf(n, PF.taskKind(pmeta(n))) : null;
    return o ? `${siteDetailsOf(n).site || o.folder}${o.n > 1 ? ` (${o.n})` : ''}` : n || '';
  }
  /** A territory's sites: a sheet row of that territory, or with none. */
  const npTerrOk = (t) => { if (!npTerr) return true; const c = cellCodes(t.territory || extraOfT(t, 'Territory'), terrCode); return !c.length || c.includes(npTerr); };
  const npStageCat = () => ['Cleanup', 'FAT'].includes($('npCat').value);
  const npRow = () => npSite;
  /** Category and purpose follow each other within the user's part of the site; the rest of the form follows them. */
  /** The category is chosen by the user (nothing preselected); the purposes offered are those of the category, within the
      user's part of the site. */
  function npSync() {
    const cat = $('npCat'), pur = $('npPurpose'), allowed = ROLE_PURPOSES[siteRole(npSite)];
    [...cat.options].forEach((o) => { if (o.value) o.disabled = !CAT_PURPOSES[o.value].some((p) => allowed.includes(p)); });
    if (tmHooks.npCats) tmHooks.npCats(cat); // v2.43 beta 2: a field partner in a team gets his surveys from his coordinator
    if (cat.value && cat.selectedOptions[0] && cat.selectedOptions[0].disabled) cat.value = '';
    const list = cat.value ? CAT_PURPOSES[cat.value].filter((p) => allowed.includes(p)) : [], keep = pur.value;
    pur.innerHTML = !list.length ? '<option value="">Choose the task category first</option>' : list.length > 1 ? '<option value="" disabled>Choose…</option>' : '';
    list.forEach((p) => pur.add(new Option(`${PURPOSE_LABEL[p]}${p === 'CEF-plan' && !permOk('cef') ? ' 🔒' : ''}`, p))); // ((beta 7.16, Permissions) a CEF-Plan needs CEF plan allowed)
    pur.value = list.includes(keep) ? keep : list.length === 1 ? list[0] : ''; pur.disabled = !list.length;
    const role = siteRole(npSite);
    $('npScope').hidden = role === 'all';
    $('npScope').textContent = role === 'plan' ? 'Your part of this site: the survey for the As-Plan.' : role === 'build' ? 'Your part of this site: As-Built, PAT, defect cleanup and FAT.' : '';
    const k = cat.value, kind = npStageCat() ? 'stage' : 'ref', acc = !!k && k !== 'survey', out = !!npOutright();
    $('npRest').hidden = !npHasDet() && !out; // ((beta 7.66, B1.1) Task and what follows: once the project has details (or a name is given outright)
    $('npPurposeBox').hidden = k !== 'survey'; // (Type: a Survey's; PAT, Defects and FAT keep their one purpose, saved as before)
    $('npStartBox').hidden = k !== 'survey';
    $('npPatEmpty').hidden = k !== 'PAT'; // ((B9) a PAT starts empty)
    if (npFile && npFileKind !== kind) { npFile = null; $('npKmzInput').value = ''; }
    { const fp = $('npFromPlan'), L = k === 'survey' && pur.value === 'As-built' ? npFromPlans() : [], was = fp.value, stage = kind === 'stage', file = !!(stage && npFile); // ((beta 7.61, H) From As-Plan; ((beta 7.66) Defects and FAT: from a file you were sent)
      fp.innerHTML = '<option value="">No: start empty</option>'; L.forEach((n) => fp.add(new Option(npTaskName(n), n))); fp.value = L.includes(was) ? was : '';
      $('npFromBox').hidden = !L.length && !stage; fp.hidden = !L.length; $('npFromHint').hidden = !L.length;
      $('npFromT').innerHTML = k === 'Cleanup' ? 'From PAT <span class="req" aria-hidden="true">*</span>' : k === 'FAT' ? 'From Defects <small>optional</small>' : 'From As-Plan <small>optional</small>';
      $('npFromFile').hidden = !stage || file; $('npFromFileRow').hidden = !file; $('npFromFileName').textContent = file ? `📎 ${npFile.name}` : '';
      $('npFromFile').textContent = 'Or a file you were sent…'; }
    npNetRender(); // ((beta 7.72) after the As-Plan list: an As-Built takes its As-Plan's network type
    const ref = !k || k === 'survey' || k === 'PAT', refFile = kind === 'ref' && npFile; // ((beta 7.66) Reference map: Survey and PAT
    $('npKmzBox').hidden = !ref;
    $('npKmzBtn').textContent = refFile ? `📎 ${npFile.name}` : 'Choose a KMZ…';
    $('npKmzBtn').classList.remove('primary'); $('npKmzClear').hidden = !refFile;
    $('npVendor').value = vendorFor(npSite, pur.value);
    $('npLoc').value = npLocNow(); // ((beta 7.66, B1.3) Location: Serial Number_PLA ID_Site name, from the project's details (still editable in Project details)
    $('npAcc').hidden = !acc; $('npRepLine').hidden = !acc;
    ['npLocNeed', 'npVendorNeed', 'npRepNeed'].forEach((id) => { $(id).hidden = !(k === 'PAT' && !$(id.replace(/Need$/, '')).value.trim()); }); // (B6) what completeGaps asks of a PAT, at completion: said under it when empty
    npFolderRender(); npTerrRender(); npPickers(); npMark();
  }
  /* (beta 7.72, ODN session 2) Network type: CORE, ACCESS (to start with), ODN; ODN's version and NAP size. An As-Built started from an As-Plan takes the As-Plan's. */
  let npNet = 'access', npOdn = { ver: 2, nap: 16 };
  /** Chips of one choice: [[value, words, off (a reason: shown, not chosen)]], the value now, what a tap does. */
  function odnChips(box, L, now, pick) {
    box.textContent = ''; L.forEach(([v, t, off]) => { const b = document.createElement('button'); b.type = 'button'; b.className = box.classList.contains('seg') ? 'chip small' : 'chip'; b.dataset.v = String(v); b.textContent = t; b.disabled = !!off; if (off) b.title = off; b.setAttribute('aria-pressed', String(String(v) === String(now))); b.addEventListener('click', () => pick(v)); box.appendChild(b); });
  }
  /** (beta 7.78, the owner's gap 26) A NAP on the ODN network page: its size as always; on the splitters that are not its version's usual ones (chosen on the splicing page), those too. */
  /** (beta 7.83) The NAP boxes on two 1:8s, for the plan: { two: { '<record>:<slot>': 1 } }, or {}. */
  const odnTwoOf = (m) => { const o = (m && m.odn) || {}, two = {}; if (+o.sp !== 2 && !Object.keys(o.split || {}).length) return {}; const nm = Object.keys(S.meta || {}).find((n) => S.meta[n] === m) || (drw && drw.project) || S.project; ODN.boxes({ records: odnIn(nm).records, runs: [] }, {}).forEach((x) => { if (!x.lcp && ODN.ports(x.t) > 8 && ODN.splitsOf(m, x.key, 16) > 1) two[x.key] = 1; }); return Object.keys(two).length ? { two } : {}; };
  const odnBoxSay = (z) => { const n = ODN.splitsOf(pmeta(), z.key, z.size); return n > 1 ? `${n} × 1:${z.size / n}` : odnNapSay(z.size); };
  const ODN_VER = [[2, 'Version 2'], [1, 'Version 1']], odnNapSay = (n) => `1:${n}`, // ((beta 7.83) Version 1's too: one 1:16)
    /* (beta 7.77, the owner: "NAP box only holds 16 ports, meaning it is either 1 1:16 or 2 1:8"; an 1x8 "8 ports active with addtl 8 for future upgrades") what a new NAP box starts with, its version's own first */
    ODN_SPL = { '16x1': '1 × 1:16', '16x2': '2 × 1:8', 8: '1 × 1:8' }, odnNaps = () => ['16x1', '16x2', '8'].map((k) => [k, ODN_SPL[k]]), odnNapK = (s) => (s.nap === 8 ? '8' : `16x${+s.sp === 2 ? 2 : 1}`), odnNapO = (k) => (k === '8' ? { nap: 8 } : { nap: 16, sp: +k.slice(3) });
  /** What a new NAP box starts with, changed on the open project: the boxes there now stay on the splitters they have. */
  const odnNapPut = (k) => { const o = odnNapO(k); odnPut(ODN.napPut(odnIn(S.project), pmeta(S.project), o.nap, o.sp)); };
  /* (beta 7.81, the owner: "Does each Version 1 leg keep six ODF ports, or take twelve? allow user to choose how many ODF ports to use") the chips: 6, 12, or a number between */
  const odnLegL = (m) => { const q = ODN.legPorts(m), L = [6, 12].filter((n) => n >= q.min && n <= q.max); if (!L.includes(q.now)) L.push(q.now); return [...L.sort((a, b) => a - b).map((n) => [n, `${n}${n === q.own ? ' (usual)' : ''}`]), ['other', 'Another number\u2026']]; };
  async function odnLegNum(m) { const q = ODN.legPorts(m), v = Math.round(+(await promptText('ODF ports of a leg', `From ${q.min} (one for each LCP of a leg, after the first port) to ${q.max} (the cores of its cable).`, `e.g. ${q.own}`, String(q.now), { ok: 'Use it', empty: 'Type a number.', max: 2 }) || 0)); if (!v) return 0; if (v < q.min || v > q.max) { toast(`From ${q.min} to ${q.max}`, 3500); return 0; } return v; }
  /** Changed on the open project: with LCPs there, what moves is said and asked first (netAsk). */
  const odnLegPick = (v) => guard(async () => { const n = v === 'other' ? await odnLegNum(pmeta()) : +v; if (n && n !== ODN.legPorts(pmeta()).now) await netAsk({ leg: n }); }, 'Not changed');
  function npNetRender() {
    const on = ['', 'survey'].includes($('npCat').value || ''), from = on && $('npPurpose').value === 'As-built' ? $('npFromPlan').value : '', net = from ? netOf(from) : npNet, set = from ? odnSet(from) : npOdn;
    /* ((beta 7.74) the form's first row: it stays for a PAT, Defects or FAT, with nothing to choose, so the rows under it do not move) */ $('npNetNone').hidden = on;
    odnChips($('npNetChips'), ODN.NETS.map(([v, t]) => [v, t, !on ? 'PAT, Defects and FAT have no network type' : from && v !== net ? 'The As-Plan\u2019s network type' : '']), on ? net : '', (v) => { npNet = v; npNetRender(); });
    $('npOdnRows').hidden = !on || net !== 'odn';
    odnChips($('npOdnVer'), ODN_VER.map(([v, t, off]) => [v, t, off || (from && v !== set.ver ? 'As the As-Plan' : '')]), set.ver, (v) => { npOdn = { ...npOdn, ver: v }; npNetRender(); });
    { const m = { odn: from ? pmeta(from).odn || {} : npOdn }; odnChips($('npOdnLeg'), odnLegL(m).map(([v, t]) => [v, t, from && v !== ODN.legPorts(m).now ? 'As the As-Plan' : '']), ODN.legPorts(m).now, (v) => guard(async () => { const n = v === 'other' ? await odnLegNum(m) : +v; if (!n) return; npOdn = { ...npOdn, ...ODN.legPut({ odn: npOdn }, n) }; npNetRender(); }, 'Not changed')); }
    odnChips($('npOdnNap'), odnNaps(set.ver).map(([v, t]) => [v, t, from && v !== odnNapK(set) ? 'As the As-Plan' : '']), odnNapK(set), (v) => { npOdn = { ver: npOdn.ver, rules: npOdn.rules, rules1: npOdn.rules1, ...odnNapO(v) }; npNetRender(); });
    if (npFields && npFieldsNet()) renderSiteRow(); // ((beta 7.78) an ODN's rows of the details)
  }
  $('npFromPlan').addEventListener('change', () => npNetRender()); $('curOltFix').addEventListener('click', () => guard(() => oltFix(S.project), 'Not changed'));
  /** What a new project keeps of it. */
  const npNetMeta = () => ({ net: npNet, ...(npNet === 'odn' ? {} : { plook: { sd: 1, nm: 1, rd: 1 } }) /* ((beta 7.84, the owner's finalized list) a new CORE or ACCESS plan as ODN draws it: Plan style has each switch; a project made before: as it was) */, ...(npNet === 'odn' ? { odn: { ver: npOdn.ver, nap: npOdn.nap, ord: 1, ...(npOdn.nap === 16 && npOdn.sp === 2 ? { sp: 2 } : {}), ...(npOdn[ODN.rulesKey(npOdn.ver)] ? { [ODN.rulesKey(npOdn.ver)]: npOdn[ODN.rulesKey(npOdn.ver)] } : {}) } } : {}) });
  /** Written on the open project (or name): its network type, or some of its ODN settings; what shows it drawn again. */
  function netPut(net, name) { const n = name || S.project; if (!n || !ODN.NET_LABEL[net] || netOf(n) === net) return; S.meta = S.meta || {}; S.meta[n] = { ...pmeta(n), net, ...(net === 'odn' && !pmeta(n).odn ? { odn: { ver: 2, nap: 16, ord: 1 } } : {}) }; LOG.info('project.net', { net }); netAfter(); }
  function odnPut(o, name) { const n = name || S.project; if (!n) return; S.meta = S.meta || {}; S.meta[n] = { ...pmeta(n), odn: { ...(pmeta(n).odn || {}), ...o } }; LOG.info('project.odn', { k: Object.keys(o).join(',') }); netAfter(); if (o.ver && n === S.project) renderCableSel(); /* (Route's cables: the 6C drop cable on Version 1 only) */ }
