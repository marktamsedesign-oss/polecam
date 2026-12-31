  /* ================= (beta 7.16, Permissions) what each user may do =================
     The owner: "functionality limit per user": "Per user, the admin allows or blocks features: e.g. which exports, the CEF plan, Drawing
     editing, client templates, team admin. allow also to be edit or update via the googlesheet. By default, they are only allow to do the
     survey and kmz export (includes project share and team mailbox)". The features: PERM_F (by pol()). Survey is always allowed; a user
     not listed has KMZ export too, and nothing else.
     Where a user's permissions come from (by the email in Your details), for each feature and for the switch:
       - the online sheet of this list (sheet script v2.43.5: its tab "User permissions" and Settings → User permissions), as this phone last read
         it (S.permSheet, kept for use without signal): where it says Yes or No it wins (what the admin types in the tab reaches the phones at
         their next sync);
       - where it is blank (or the user has no row, or the sheet's script is older): the signed company list (S.team.perms: what Administration
         → User permissions saved; it travels with every list version, by the online sheet or the join link, as the policies do), so that the
         admin's switch and settings reach every phone even when the admin phone could not write them to the sheet;
       - else what a user not listed has. A phone with neither: as before.
     Nobody is limited on a phone with no company list (a solo phone keeps every feature it had), on the admin phone and for the admin
     company's admin users (isAdmin; the admin company with adminUserOk), nor anywhere until the admin turns permissions on (Administration
     → User permissions → Limit what users may do, or the sheet's Settings → User permissions = Yes): an update locks nobody out by itself.
     A locked feature is shown with a 🔒 and "Ask your admin to allow <feature>" (not hidden), and its action is refused by every way in: a
     tap, a key, the tutorial's Show me, a click() of the app or of a test (the click gate below), and the functions themselves (the Drawing's
     Edit, Undo and Redo, Edit route; the CEF plan's editor and files; the splicing details; the shares and the team mailbox). An export under
     way is never left half-made: what was allowed when it started holds until it ends (permHold). Client templates: (stage 11, templates) no
     longer a choice of a user (the admin makes and publishes the templates in Administration › Plan templates): not shown, not used; kept in
     the list and the sheet's tab (PERM_F's gone) so both read as before. */
  let permHold = null, permHoldAt = 0; // (an export under way: the features as they were when it started) ((beta 7.27, team roles) and when)
  const permMe = () => String((S.user && S.user.email) || '').trim().toLowerCase();
  /** The admin phone, and the admin company's admin users (the admin PIN, or verified by the online sheet's Admin users tab): everything. */
  function permAdmin() { if (sheetV13()) return !!admPass(); /* (beta 7.85: a typed email is no proof) */ return isAdmin() || (!!pol().owner && isAdminCo() && adminUserOk()); }
  /** The online sheet's answer kept on this phone, when it is from this list's sheet and for this user's email. */
  function permSheetNow() { const P = S.permSheet, u = S.team && S.team.src && S.team.src.url; return P && u && P.src === u && P.e === permMe() ? P : null; }
  /** The list's permissions, when well formed (else not used: the list itself is kept as it is). */
  function listPerms() { const p = S.team && S.team.perms; return permValid(p) ? p : null; }
  /** Where this user's permissions come from now: { on, why (solo, admin, sheet, list, none), row: what is set for them ({ plan: true, … }) }. */
  function permState() {
    if (!S.team) return { on: false, why: 'solo', row: null };
    try { if (permAdmin()) return { on: false, why: 'admin', row: null }; } catch (e) { return { on: false, why: 'start', row: null }; } // (while the app starts: nothing to export yet)
    const sh = permSheetNow(), L = listPerms(); if (!sh && !L) return { on: false, why: 'none', row: null };
    const d = permDecode(L && L.u ? L.u[permMe()] : ''), co = normCo((S.user && S.user.company) || S.keyCompany || ''), lrow = d.c && co && normCo(d.c) !== co ? {} : d.f; // (an entry of another company's user: not theirs)
    const son = sh && typeof sh.on === 'boolean' ? sh.on : null; // (the sheet's Settings → User permissions: Yes, No, or blank: the list's switch)
    const on = son != null ? son : !!(L && L.on);
    if (!on) { const tr = permTeamRow(sh); if (tr) return { on: true, why: 'team', row: tr, ...(sh.rowAt ? { at: sh.rowAt } : {}) }; } // (beta 7.26, team and QR) the switch off: a team user follows their coordinator
    return { on, why: son != null ? 'sheet' : L ? 'list' : 'none', row: { ...lrow, ...((sh && sh.row) || {}) }, ...(sh && sh.rowAt ? { at: sh.rowAt } : {}) }; // (each feature: the sheet's Yes / No, else the list's, else the default)
  }
  /** (beta 7.26, team and QR) The owner (7.25: a coordinator set a field partner to KMZ export only): "not working. the other features still
      able to access by the field partners": the admin's switch (User permissions) was off, so every phone kept every feature. Now, with the
      switch off, a user of their company's team (Team on for the company, their email confirmed in Settings → Team, so the Team tab has their
      row) follows their own row of the online sheet's User permissions tab: what their coordinator set there (the sheet sends it within what
      the admin allows the company, and the admin's own override of that user as the admin set it); a feature nobody set stays allowed.
      Everyone else, and a team user with no row: every feature, as before; the admin's list (Administration → User permissions) only with the
      switch on, as before. The sheet (v2.43.8) sends a user's row whatever the switch: no change to it. Returns that row, or null. */
  function permTeamRow(sh) {
    if (!sh || !sh.row || !Object.keys(sh.row).length) return null;
    try { if (!tmOn()) return null; const t = tmSnap(); return t && t.me ? { ...sh.row } : null; } catch (e) { return null; } // (before the team part of the app has run: as before)
  }
  /** Whether this user may use the feature k now. */
  function permOk(k) {
    const f = PERM_F.find((x) => x.k === k); if (!f || f.always) return true;
    if (permHold && Date.now() - permHoldAt > 180000) { LOG.warn('perm.hold.old', { s: Math.round((Date.now() - permHoldAt) / 1000) }); permHold = null; } // ((beta 7.27, team roles) an export whose task never ended no longer keeps the features of 3 minutes ago: the owner turned Drawing editing on and the partner's phone kept it off)
    if (permHold && typeof permHold[k] === 'boolean') return permHold[k];
    const st = permState(); if (!st.on) return true;
    return st.row && typeof st.row[k] === 'boolean' ? st.row[k] : st.why === 'team' ? true : !!f.on; // ((beta 7.26, team and QR) a team user's feature nobody set: allowed, the switch being off)
  }
  const permName = (k) => (PERM_F.find((x) => x.k === k) || { n: k }).n;
  const permAsk = (k) => `Ask your ${permState().why === 'team' ? 'coordinator' : 'admin'} to allow ${permName(k)}`; // ((beta 7.26, team and QR) set by the coordinator: ask them)
  /** Said when a locked feature is asked for (how: what asked, for the log). */
  function permSay(k, how) { toast(permAsk(k), 4500); LOG.info('perm.refused', { k, how: String(how || '').slice(0, 40), why: permState().why }); }
  /** true when the user may use k; else said, and false. */
  function permGate(k, how) { if (permOk(k)) return true; permSay(k, how); return false; }
  /** An export starts: what is allowed now holds until done() (several at once: the first keeps it). */
  function permFreeze() { if (permHold) return () => {}; const snap = {}; PERM_F.forEach((f) => { snap[f.k] = permOk(f.k); }); permHold = snap; permHoldAt = Date.now(); return () => { if (permHold === snap) permHold = null; }; }
  /** The buttons of a feature, by id: the export rows' own buttons (also the tiles and Several at once, which press them), the shares,
      the Drawing's Edit and Export plan, Invite a coworker. */
  const PERM_IDS = { doKmz: 'kmz', doAccKmz: 'kmz', xShare: 'kmz', sendPat: 'kmz', bulkShareBtn: 'kmz', bsGo: 'kmz', bkShare: 'kmz', bkMany: 'kmz', bkMbx: 'kmz', ppShareMany: 'kmz',
    doDxf: 'plan', xOnePdf: 'plan', drawDxf: 'plan', doCef: 'cef',
    doBoq: 'exp', doPhotos: 'exp', doCsv: 'exp', doRouteXlsx: 'exp', doPhotoReport: 'exp', doCompletion: 'exp', doDataset: 'exp', doPdf: 'exp', doXlsx: 'exp', doRectPdf: 'exp', doAccCsv: 'exp',
    drawModeEdit: 'edit', drawEdit: 'edit', inviteBtn: 'admin', teamShare: 'admin' };
  const PERM_SEL = Object.keys(PERM_IDS).map((id) => `#${id}`).concat('[data-perm]').join(',');
  const xPermOf = (k) => PERM_IDS[k] || 'survey'; // (an export tile's key is its row's button)
  // A tap or a click() on a locked feature's button: refused before its own handler, and said. An export's own button, allowed: the features
  // stay as they are until its work ends (its guard: lastGuard), so that a sync meanwhile never stops it half-made.
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest(PERM_SEL) : null; if (!t) return;
    const k = t.dataset.perm || PERM_IDS[t.id]; if (!k) return;
    if (!permOk(k)) { e.preventDefault(); e.stopImmediatePropagation(); permSay(k, t.id || t.dataset.xt || t.dataset.tool || 'tap'); return; }
    if (t.id && PERM_IDS[t.id] && /^(do|x)[A-Z]/.test(t.id) && !permHold) { const done = permFreeze(); lastGuard = null; setTimeout(() => { const p = lastGuard; if (p && p.finally) p.finally(done); else done(); }, 0); }
  }, true);
  const permTitles = new WeakMap();
  /** A feature's button shown locked (🔒, faded, its title says what to do) or as it was. */
  function permMark(el, k) {
    if (!el) return; const lk = !permOk(k), was = el.classList.contains('permlock');
    el.dataset.perm = k;
    if (lk === was) { if (lk) el.title = permAsk(k); return; }
    el.classList.toggle('permlock', lk);
    if (lk) { permTitles.set(el, el.getAttribute('title')); el.title = permAsk(k); el.setAttribute('aria-disabled', 'true'); }
    else { const t0 = permTitles.get(el); if (t0 == null) el.removeAttribute('title'); else el.title = t0; el.removeAttribute('aria-disabled'); }
  }
  /** Settings → Account: what this user may do (when permissions apply to them). */
  function renderPermMe() {
    const el = $('permMe'); if (!el) return; const st = permState(); el.hidden = !st.on; if (!st.on) return;
    const no = PERM_F.filter((f) => !f.gone && !permOk(f.k)).map((f) => f.n); // ((stage 11, templates) not Client templates)
    el.textContent = `Your features: ${PERM_F.filter((f) => !f.gone && permOk(f.k)).map((f) => f.n).join(', ')}.${no.length ? ` 🔒 ${no.join(', ')}: ask your ${st.why === 'team' ? 'coordinator' : 'admin'}.` : ''}`; // ((beta 7.26, team and QR) set by the coordinator)
  }
  /** The export rows of a locked feature: 🔒 and what to do, under their name (a row is shown only when picked: its tile is locked). */
  function permRows() {
    document.querySelectorAll('#export .xcard').forEach((c) => {
      const k = xPermOf(xKey(c)), lk = !permOk(k); c.classList.toggle('permlock', lk);
      let p = c.querySelector(':scope > .permline'); if (lk && !p) { p = document.createElement('p'); p.className = 'permline'; c.querySelector(':scope > .head').after(p); }
      if (p) { p.hidden = !lk; if (lk) p.textContent = `🔒 ${permAsk(k)}`; }
    });
  }
  /** After a change of permissions (a sync, a new list version, Your details, the admin's save): the locks shown anew; the Drawing back to
      View when Edit is no longer allowed (not while a text is being typed there: at the next change). */
  function permUi() {
    try {
      Object.entries(PERM_IDS).forEach(([id, k]) => permMark($(id), k));
      renderPermMe(); permRows();
      if (!$('export').hidden) xTilesRender();
      if (!permOk('edit')) { if (drw && drw.mode === 'edit' && $('drawTxtBox').hidden) drwModeSet('view', 'perm'); if (drwEd) drwEditSet(false); }
      try { if (!$('projects').hidden) renderProjects(); } catch (e) { /* not open */ }
      try { renderStyle(); } catch (e) { LOG.warn('perm.tpl', errInfo(e)); } // ((templates, permissions) Plan style › Template: the company template only, or the client templates again)
    } catch (e) { LOG.warn('perm.ui', errInfo(e)); }
  }
  let permSig = '';
  /** Called where permissions may change: the locks shown anew only when what this user may do changed. */
  function permAfter(force) { const s = PERM_F.map((f) => (permOk(f.k) ? 1 : 0)).join('') + permState().why; if (!force && s === permSig) return; permSig = s; permUi(); }
  /** The sheet's answer of a read (cleanCloud's perm; none: a sheet script older than v2.43.5): kept on this phone for its user's email. */
  function permNote(url, p) {
    const was = JSON.stringify(S.permSheet || null);
    S.permSheet = p && (typeof p.on === 'boolean' || p.on === null) && permMe() ? { src: url, e: permMe(), at: new Date().toISOString(), on: p.on, row: p.row || null, ...(p.at ? { rowAt: p.at } : {}) } : null;
    if (JSON.stringify({ ...(S.permSheet || {}), at: '' }) !== JSON.stringify({ ...(JSON.parse(was) || {}), at: '' })) LOG.info('perm.sheet', { on: S.permSheet ? S.permSheet.on : null, row: S.permSheet && S.permSheet.row ? Object.keys(S.permSheet.row).length : 0 });
  }
  setTimeout(() => permAfter(true), 0); // (the locks shown once the app has started: the list and the sheet's row kept are read then)
  /** A row as the sheet sends it ({ kmz: true, plan: false, … }): the known features with a yes or no; null when none. */
  function permRowClean(r) { if (!r || typeof r !== 'object') return null; const o = {}; PERM_SET.forEach((x) => { if (typeof r[x.k] === 'boolean') o[x.k] = r[x.k]; }); return o; }

  /* ---- Administration → User permissions (the admin phone): a card per user, a chip per feature (dark green: allowed), Add, search.
     Saved with the list (Save and share the list); with the online sheet's Admin key on this phone, the users changed here are written to
     its User permissions tab too, and the switch to its Settings (S.permPend: sent again at the next sync when the sheet did not answer). */
  const permFull = (f) => Object.fromEntries(PERM_SET.map((x) => [x.k, f && typeof f[x.k] === 'boolean' ? f[x.k] : x.on]));
  /** The editor's draft: the list's users, the sheet's tab over them (the sheet wins; a user only in the list is written to the sheet at the
      next save), the switch as the sheet (or else the list) has it. */
  function permDraft(C0) { // (C0: an answer of the sheet just read by Administration, else this phone's last read of the list's sheet)
    const L = listPerms(), C = C0 || (S.cloud && S.team && S.team.src && S.cloud.src === S.team.src.url ? S.cloud : null), rows = C && Array.isArray(C.perms) ? C.perms : null;
    const users = new Map(), chg = new Set();
    const f0 = {}; // (each user's features as the list sets them: under the sheet's blank cells)
    if (L && L.u) Object.entries(L.u).forEach(([e, v]) => { const d = permDecode(v); f0[e] = d.f; users.set(e, { c: d.c, f: permFull(d.f) }); });
    if (rows) {
      const seen = new Set(rows.map((r) => r.e)); [...users.keys()].forEach((e) => { if (!seen.has(e)) chg.add(e); });
      rows.forEach((r) => users.set(r.e, { c: r.c || (users.get(r.e) || {}).c || '', f: permFull({ ...(f0[r.e] || {}), ...r.f }), n: r.n || '', at: r.at || '', b: r.b || '' })); // ((beta 7.24, team setup) b: who set it)
    }
    const son = C && typeof C.permsOn === 'boolean' ? C.permsOn : C && C.perm && typeof C.perm.on === 'boolean' ? C.perm.on : null, on = son != null ? son : !!(L && L.on); // (the sheet's switch blank: the list's)
    return { on, on0: on, sheetOn: son, sheet: !!rows, users, chg, q: '', more: 0, touched: false };
  }
  function renderAdmPerm() {
    const D = admDraft && admDraft.perm, box = $('admPermList'); if (!D || !box) return;
    const e = (x) => C.xmlEsc(String(x == null ? '' : x)), q = D.q.trim().toLowerCase(), all = [...D.users.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const L = q ? all.filter(([m, u]) => `${m} ${u.c || ''}`.toLowerCase().includes(q)) : all, show = L.slice(0, 40 + D.more);
    $('admPermOn').checked = !!D.on; $('admPermQ').hidden = all.length < 8;
    box.innerHTML = show.map(([m, u]) => `<div class="permu${D.on ? '' : ' off'}" role="listitem" data-e="${e(m)}"><div class="permh"><b>${e(m)}</b><small>${e([u.c, D.chg.has(m) ? 'changed here' : u.b && u.b !== 'admin' ? `set by the coordinator ${u.b}` : ''].filter(Boolean).join(' · '))}</small>`
      + `<button type="button" class="permx" data-pa="del" aria-label="${e(`Remove ${m}: back to what a user not listed has`)}" title="Remove: back to what a user not listed has">×</button></div>`
      + `<div class="permf" role="group" aria-label="${e(`What ${m} may do`)}">${PERM_SET.filter(permShown).map((x) => `<button type="button" class="chip small" data-pf="${x.k}" aria-pressed="${!!u.f[x.k]}" title="${e(`${x.n}: ${x.d}`)}">${e(x.n)}</button>`).join('')}</div></div>`).join('')
      + (L.length > show.length ? `<button type="button" class="btn sm" data-pa="more">Show ${Math.min(40, L.length - show.length)} more of ${L.length - show.length}</button>` : '')
      + (!all.length ? '<p class="hint" style="margin:0">No user listed yet: every user has what a user not listed has. Add one by their email (as in their Your details).</p>' : q && !L.length ? '<p class="hint" style="margin:0">No user matches the search.</p>' : '');
    const n = D.chg.size, viaSheet = !!(S.team && S.team.src && admKeyed());
    $('admPermInfo').textContent = `${D.on ? 'On: users follow what is set here.' : 'Off: every user has every feature, as before.'} ${all.length} user${all.length === 1 ? '' : 's'} listed${D.sheet ? ' (with the online sheet’s User permissions tab)' : ''}.${n ? ` ${n} changed here: saved with the list${viaSheet ? ' and written to the online sheet' : ''} when you save.` : ''}`;
  }
  $('admPermList').addEventListener('click', (ev) => {
    const D = admDraft && admDraft.perm; if (!D) return; const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.pa === 'more') { D.more += 40; renderAdmPerm(); return; }
    const card = b.closest('[data-e]'), m = card && card.dataset.e, u = m && D.users.get(m); if (!u) return;
    if (b.dataset.pa === 'del') { D.users.delete(m); D.chg.add(m); D.touched = true; renderAdmPerm(); return; }
    const k = b.dataset.pf; if (!k) return;
    u.f[k] = !u.f[k]; D.chg.add(m); D.touched = true; b.setAttribute('aria-pressed', String(u.f[k])); renderAdmPerm();
    const nb = $('admPermList').querySelector(`[data-e="${CSS.escape(m)}"] [data-pf="${k}"]`); if (nb) nb.focus({ preventScroll: true });
  });
  $('admPermOn').addEventListener('change', () => { const D = admDraft && admDraft.perm; if (!D) return; D.on = $('admPermOn').checked; D.touched = true; renderAdmPerm(); });
  $('admPermQ').addEventListener('input', () => { const D = admDraft && admDraft.perm; if (!D) return; D.q = $('admPermQ').value; D.more = 0; renderAdmPerm(); });
  $('admPermAdd').addEventListener('click', () => {
    const D = admDraft && admDraft.perm; if (!D) return; const m = $('admPermEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) || m.length > 120) { toast('Type the user’s email, as in their Your details', 3500); $('admPermEmail').focus(); return; }
    if (!D.users.has(m)) { D.users.set(m, { c: '', f: permFull({}) }); D.chg.add(m); D.touched = true; }
    $('admPermEmail').value = ''; D.q = ''; $('admPermQ').value = ''; renderAdmPerm();
    const card = $('admPermList').querySelector(`[data-e="${CSS.escape(m)}"]`); if (card) { card.scrollIntoView({ block: 'nearest' }); const c0 = card.querySelector('[data-pf]'); if (c0) c0.focus({ preventScroll: true }); }
  });
  $('admPermEmail').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('admPermAdd').click(); } });
  /** What the list carries (the users whose features differ from a user not listed; 500 at most), or null: never used (the list as before). */
  function permForList() {
    const D = admDraft && admDraft.perm; if (!D) return listPerms();
    const u = {}; let n = 0, over = 0;
    [...D.users.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([m, x]) => { const v = permEncode(x.f, x.c); if (!v) return; if (n >= 500) { over++; return; } u[m] = v; n++; });
    if (over) toast(`${over} user${over === 1 ? '' : 's'} with features set did not fit in the list (500 at most): the online sheet keeps them; phones without it give them what a user not listed has.`, 8000);
    if (!D.on && !n && !listPerms()) return null;
    return { on: !!D.on, at: new Date().toISOString(), u };
  }
  /** What the online sheet is sent after the save: the users changed here (their features; those removed: gone), the switch. */
  function permPayload() {
    const D = admDraft && admDraft.perm; if (!D) return null;
    const P0 = S.permPend && S.team && S.team.src && S.permPend.url === S.team.src.url ? S.permPend : null, users = new Map(), gone = new Set();
    if (P0) { (P0.users || []).forEach((x) => users.set(x.e, x)); (P0.gone || []).forEach((x) => gone.add(x)); }
    D.chg.forEach((m) => { const x = D.users.get(m); if (x) { users.set(m, { e: m, c: x.c || '', f: { ...x.f } }); gone.delete(m); } else { users.delete(m); gone.add(m); } });
    if (!users.size && !gone.size && D.on === D.on0 && !(P0 && typeof P0.on === 'boolean')) return null; // (the switch is written to the sheet when changed here)
    return { users: [...users.values()], gone: [...gone], ...(D.on !== D.on0 || (P0 && typeof P0.on === 'boolean') ? { on: !!D.on } : {}) }; // (a blank switch in the sheet stays blank unless changed here)
  }
  /** The admin phone writes the users changed here to the online sheet's User permissions tab (sheet script v2.43.5), and its switch. Not
      answered: kept (S.permPend) and sent again at the next sync. */
  async function pushPermsToSheet(url, pay, quiet) {
    if (!url || !admKeyed() || !pay) return false;
    try {
      const U = pay.users || [], G = pay.gone || [];
      for (let i = 0; i === 0 || i < Math.max(U.length, G.length); i += 400) {
        const j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...admBody({}), action: 'setPerms', users: U.slice(i, i + 400), gone: G.slice(i, i + 400), on: pay.on, by: permMe() }) });
        if (!j || !j.ok) throw new Error(j && j.error === 'action' ? 'its script is older than v2.43.5 (update it to keep them in its User permissions tab)' : (j && j.error) || 'no answer');
      }
      S.permPend = null; persist(); LOG.info('sheet.perms', { n: U.length, gone: G.length, on: pay.on });
      return true;
    } catch (e) {
      S.permPend = { url, ...pay }; persist(); LOG.warn('sheet.perms.fail', errInfo(e));
      if (!quiet) toast(`User permissions not written to the online sheet: ${e.message || e}. Phones get them with this list version; they are sent again at the next sync.`, 8000);
      return false;
    }
  }

  /* ---- New project form: site from the online sheet (or a typed name), category / purpose limited to the vendor's part
     of the site, vendor and location from the site, and for PAT / cleanup / FAT the form details printed on the list ---- */
  const taskProject = (id) => allProjects().find((n) => pmeta(n).taskId === id);
  function visibleTasks(anyArea) {
    const me = S.user && S.user.company, c = S.cloud || {};
    const open = (c.tasks || []).filter((t) => !/^(closed|done|cancel)/i.test(t.status) && (anyArea || areaOk(t))); // v2.25: and the user's regions / territories
    if (c.scope === 'company') return open; // the sheet already sent only this company's rows
    const seeAll = isAdmin() || !me || (pol().owner && isInspector());
    return open.filter((t) => !t.company || seeAll || coList(t.company).includes(normCo(me)));
  }
  const siteName = (t) => [t.site, t.project].filter(Boolean).join(' ').slice(0, 100); // PLA ID + site name
  const rowCat = (t) => (t.category === 'Survey' ? 'survey' : t.category || '');
  const vendorsOf = (t) => String((t && (t.contractor || t.company)) || '').split(/\s*(?:[,;\/&+\n]|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean);
  const isAdminCo = () => !!(pol().owner && S.user && normCo(S.user.company) === normCo(pol().owner));
  /** The user's part of a site: a site with several vendors ("NOKIA , HUAXIN") gives the survey (As-Plan) to the first and
      the construction (As-Built, PAT, defect cleanup, FAT) to the others. One vendor, or the admin company, does all. */
  function siteRole(t) {
    const vs = vendorsOf(t).map(normCo), i = vs.indexOf(normCo(S.user && S.user.company));
    if (!t || vs.length < 2 || isAdminCo() || i < 0) return 'all';
    return i === 0 ? 'plan' : 'build';
  }
