  const invPost = (body) => cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const invWhy = (j) => { const e = String((j && j.error) || 'nothing'); return e === 'action' ? 'its script is older than v2.43.10: update it' : e === 'company' ? 'that company cannot be invited this way (the admin company, or not on the list): ask an admin' : e === 'company key' ? 'the sheet uses company keys: ask your admin for an invite' : e === 'key' ? 'the key was refused' : `it answered ${e}`; };
  let invPick = { admin: false, kind: '', cos: [], days: 7 }, qrInv = null, invLists = null, invListAt = 0;
  /** The Invite screen. admin: Admin settings › People and invites (pick: 'any' or 'staff' chosen); else the user's own company. */
  function openInvite(admin, pick) {
    const own = (keyMode() ? S.keyCompany : S.user && S.user.company) || '';
    invPick = { admin: !!admin, kind: admin ? pick || '' : 'own', cos: admin ? [] : [own], days: 7 };
    $('invTitle').textContent = admin ? 'Invite people' : 'Invite a coworker';
    $('invOwn').hidden = !!admin; $('invOwn').textContent = `New users join ${own}, your company.`; $('invWhoBox').hidden = !admin;
    const box = $('invCos'); box.innerHTML = '';
    if (admin) {
      const chip = (v, l) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = v; b.textContent = l; box.appendChild(b); };
      vendorCos().forEach((c) => chip(`co:${c}`, c)); if (adminCos().length) chip('staff', 'Admin staff'); if (vendorCos().length) chip('any', 'Any vendor');
    }
    invRender(); openSheet('invBox'); LOG.info('invite.screen', { admin: !!admin, pick: pick || '' });
  }
  function invRender() {
    $('invCos').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === invPick.kind)));
    $('invDays').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.d === invPick.days)));
    $('invEnds').textContent = `Ends ${dayText(new Date(Date.now() + invPick.days * 86400000).toISOString().slice(0, 10))}. You can stop it sooner. Everyone who joins is listed under People and invites.`;
    $('invMake').disabled = !invPick.kind;
  }
  $('invCos').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { invPick.kind = b.dataset.v; invRender(); } });
  $('invDays').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { invPick.days = +b.dataset.d; invRender(); } });
  $('invCancel').addEventListener('click', () => closeSheet());
  $('invPeople').addEventListener('click', () => { if (sheetV13()) guard(() => openInvite13(), 'Invite'); else openInvite(true); });
  $('invMake').addEventListener('click', () => guard(async () => {
    const P = invPick, by = (S.user && S.user.email) || '', byName = (S.user && S.user.name) || '', rkey = (S.team && S.team.src && S.team.src.key) || '';
    if (!P.kind) return;
    if (!navigator.onLine) { toast('Connect to the internet: the online sheet keeps the invite', 4500); return; }
    let cos = P.cos, body;
    if (P.admin) {
      if (!S.onlineAdminKey) { await ask('Admin key needed', `The online sheet makes the invite with its Admin key. Enter it once on this ${DEV}: Admin settings › Setup → Online Google Sheet → Admin key, then Send to all phones.`, [{ label: 'OK', value: true, primary: true }]); return; }
      cos = P.kind === 'any' ? ['*'] : P.kind === 'staff' ? adminCos() : [P.kind.slice(3)];
      body = { action: 'makeInvite', key: S.onlineAdminKey, cos, days: P.days, by, byName };
    } else if (keyMode()) body = { action: 'makeInvite', ckey: S.companyKey, days: P.days, by, byName };
    else if (isAdmin() && S.onlineAdminKey) body = { action: 'makeInvite', key: S.onlineAdminKey, cos, days: P.days, by, byName };
    else body = { action: 'makeInvite', rkey, company: cos[0], days: P.days, by, byName };
    let j = null; busy('Making the invite…');
    try { j = await invPost(body); } catch (e) { j = { ok: false, error: e.message || String(e) }; } finally { busy(false); }
    LOG.info('invite.make', { admin: P.admin, kind: P.admin ? P.kind.split(':')[0] : 'own', days: P.days, ok: !!(j && j.ok) });
    if (!j || !j.ok || !/^[A-Za-z0-9]{8,24}$/.test(String(j.code || ''))) { await ask('No invite made', `The online sheet did not make the invite: ${invWhy(j)}.`, [{ label: 'OK', value: true, primary: true }]); return; }
    let link = await shortCodeLink(j.code);
    if (!link) { await ask('No invite link', `This ${DEV}’s company list is not the version the online sheet holds. Tap Sync, then make the invite again.`, [{ label: 'OK', value: true, primary: true }]); return; }
    // only the admin staff invite carries the encrypted admin key (where the sheet does not hand it out: no company keys, or the company not marked ADMIN)
    if (P.admin && P.kind === 'staff' && (!(S.cloud && S.cloud.strict) || !cos.every((c) => ((S.cloud && S.cloud.admins) || []).some((a) => normCo(a) === normCo(c))))) link += keTail(cos);
    const co = cos[0] === '*' ? 'a vendor' : cos.join(', ') || (keyMode() ? S.keyCompany : '');
    await closeSheet(); // the Invite screen
    qrLink = link; qrAlt = null;
    await showQr(`Invite to ${co}`, `Scan to join ${co}.`, link);
    qrInv = { code: String(j.code) };
    $('qrLinkBtn').textContent = 'Share link';
    $('qrInvInfo').hidden = false; $('qrInvInfo').textContent = `Works until ${dayText(j.until)} · 0 joined so far`;
    $('qrStop').hidden = false; invListAt = 0;
  }, 'No invite'));
  /** Stop: the user who made the invite, or an admin (with the Admin key). Active becomes No in the sheet's Invites tab. */
  async function invStop(code) {
    let j = null;
    try { j = sheetV13() ? await post13({ action: 'stopInvite', code }) : await invPost({ action: 'stopInvite', code, ...invAsk(), email: (S.user && S.user.email) || '' }); } catch (e) { j = { ok: false, error: e.message || String(e) }; }
    LOG.info('invite.stop', { ok: !!(j && j.ok) });
    if (!j || !j.ok) { toast(`Not stopped: ${j && j.error === 'mine' ? 'only the person who made it, or an admin, can stop it' : invWhy(j)}`, 5000); return false; }
    toast('Invite stopped'); invListAt = 0; invRefresh(true); return true;
  }
  $('qrStop').addEventListener('click', () => guard(async () => {
    if (!qrInv || !(await invStop(qrInv.code))) return;
    $('qrStop').hidden = true; $('qrLinkBtn').hidden = true; $('qrMore').hidden = true; $('qrImg').classList.add('qrstop'); qrLink = '';
    $('qrState').hidden = false; $('qrState').className = 'qrstate'; $('qrState').textContent = 'Stopped. The QR code and link no longer work.';
  }, 'Not stopped'));
  ['admInvList', 'myInvites'].forEach((id) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button[data-code]'); if (b) guard(() => invStop(b.dataset.code), 'Not stopped'); }));
  /** The invites read from the sheet: an admin's (Admin key) every invite and who joined; a user's own. At most once a minute unless forced. */
  async function invRefresh(force) {
    if (!sheetV10() || !navigator.onLine || !sheetUrl() || !S.team) { renderInvLists(); return; }
    if (!force && invLists && Date.now() - invListAt < 60000) { renderInvLists(); return; }
    let j = null; try { j = await invPost({ action: 'listInvites', ...invAsk(), email: (S.user && S.user.email) || '' }); } catch (e) { j = null; }
    if (j && j.ok && Array.isArray(j.invites)) { invLists = { invites: j.invites.slice(0, 200), joined: Array.isArray(j.joined) ? j.joined.slice(0, 50) : null, days: +j.days || 30 }; invListAt = Date.now(); }
    LOG.info('invite.list', { ok: !!(j && j.ok), n: invLists ? invLists.invites.length : 0, joined: invLists && invLists.joined ? invLists.joined.length : null });
    renderInvLists();
  }
  const invCo = (x) => (x.any ? 'Any vendor' : (Array.isArray(x.cos) ? x.cos : []).map((c) => s100(c)).join(', '));
  function invRow(x, box) {
    const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button');
    d.className = 'invrow'; t.textContent = `${invCo(x)} · by ${x.mine ? 'you' : s100(x.by, 80) || 'someone'} · ${Math.max(0, x.joined | 0)} joined · ends ${dayText(s100(x.until, 30))}`;
    b.type = 'button'; b.className = 'btn sm danger'; b.textContent = 'Stop'; b.dataset.code = s100(x.code, 24); d.append(t, b); box.appendChild(d);
  }
  function invNone(box, text) { const p = document.createElement('p'); p.className = 'hint'; p.style.margin = '0'; p.textContent = text; box.appendChild(p); }
  function renderInvLists() {
    const L = sheetV10() ? invLists : null, open = L ? L.invites.filter((x) => x && x.state === 'open') : [], mine = open.filter((x) => x.mine);
    const my = $('myInvites'); my.innerHTML = ''; my.hidden = !mine.length;
    if (mine.length) { const h = document.createElement('h4'); h.className = 'invh'; h.textContent = 'Your open invites'; my.appendChild(h); mine.forEach((x) => invRow(x, my)); }
    const a = $('admInvList'), jn = $('admJoinList'); a.innerHTML = ''; jn.innerHTML = '';
    if (!L || !L.joined) return; // (the Admin key's answer only)
    if (open.length) open.forEach((x) => invRow(x, a)); else invNone(a, 'No open invites.');
    if (!L.joined.length) invNone(jn, `Nobody joined in the last ${L.days} days.`);
    L.joined.forEach((x) => { const d = document.createElement('div'), t = document.createElement('span'); d.className = 'invrow'; t.textContent = [s100(x.name, 100) || 'Someone', s100(x.company, 100), x.mine ? 'invited by you' : x.by ? `invited by ${s100(x.by, 80)}` : ''].filter(Boolean).join(' · '); d.appendChild(t); jn.appendChild(d); });
  }
  /** The joining phone: whom it joins and who invited it, before any form. false: "This isn't my company" (nothing saved). */
  async function inviteWelcome(got) {
    const one = !got.any && got.cos.length === 1;
    let name = ''; if (!one) { try { const p = await unpackShare(got.list); name = p && p.kind === 'PCT' ? s100(JSON.parse(p.obj.b).name) : ''; } catch (e) { name = ''; } }
    const line = [got.by ? `Invited by ${got.by}` : '', got.until ? `${got.by ? 'works' : 'Works'} until ${dayText(got.until)}` : ''].filter(Boolean).join(' · ');
    const v = await ask('Welcome to G-eSAA', `You’re joining ${one ? got.cos[0] : name || 'your company’s list'}${line ? `\n${line}` : ''}`, [{ label: 'This isn’t my company', value: 'no' }, { label: 'Continue', value: 'go', primary: true }]);
    LOG.info('invite.welcome', { v: v || 'none', one });
    if (v === 'go') return true;
    if (v === 'no') await ask('Not joined', 'Ask the person who invited you for the right invite.', [{ label: 'OK', value: true, primary: true }]);
    return false;
  }
  /* ---- v2.42.7: Settings → User credits (the admin phone with the sheet's Admin key): the online sheet's Credits tab; add credits,
     set a balance, make a user unlimited (always or until a date) or limited again. The user's phone sees it at its next sync. ---- */
  let crUsers = [], crOn = false;
  const crInfoText = () => `${crOn ? 'Credits are ON.' : 'Credits are OFF (online sheet: Settings → Credits = No): nothing is counted and users see nothing until you turn them on.'} ${crUsers.length} user${crUsers.length === 1 ? '' : 's'}. 1 credit = 1 m of survey route, used by KMZ and DXF exports, once per project; the admin company never needs credits. Tap a user to change; their phone sees it at its next sync.`;
  const crStatus = (u) => (u.unl ? `Unlimited${u.until ? ` until ${u.until}` : ''}` : `${fmtM(u.bal)} left · used ${fmtM(u.used)} of ${fmtM(u.credits)}`);
  function renderCreditsList() {
    const q = /** @type {HTMLInputElement} */ ($('crSearch')).value.trim().toLowerCase(), box = $('crList'); box.innerHTML = '';
    const shown = crUsers.filter((u) => !q || u.email.includes(q) || String(u.company || '').toLowerCase().includes(q));
    shown.forEach((u) => {
      const b = document.createElement('button'), t = document.createElement('b'), c = document.createElement('span'), st = document.createElement('span');
      b.type = 'button'; b.className = 'crrow'; t.textContent = u.email; c.className = 's'; c.textContent = `${u.company || 'company not set'}${u.last ? ` · last export ${fmtTime(u.last)}` : ''}`;
      st.className = `s${u.unl ? ' unl' : u.bal <= 0 ? ' low' : ''}`; st.textContent = crStatus(u);
      b.append(t, c, st); b.addEventListener('click', () => guard(() => creditsEdit(u), 'Not changed')); box.appendChild(b);
    });
    if (!shown.length) { const p0 = document.createElement('p'); p0.className = 'hint'; p0.textContent = crUsers.length ? 'No user matches.' : 'No user listed yet: users are listed at their first sync while Credits = Yes (or Add a user).'; box.appendChild(p0); }
  }
  async function creditsLoad() {
    $('crInfo').textContent = 'Reading the online sheet…'; $('crList').innerHTML = '';
    let j = null;
    try { j = sheetV13() ? await post13({ action: 'credits' }) : await cloudRequest({ url: sheetUrl(), key: (S.team && S.team.src && S.team.src.key) || '' }, null, { credits: true }); } catch (e) { j = { ok: false, error: e.message || String(e) }; }
    if (!j || !j.ok || !Array.isArray(j.users)) {
      $('crInfo').textContent = j && j.ok ? 'The online sheet’s script is older than v2.42.7: update it to manage credits here (or edit its Credits tab).' : j && j.error === 'key' ? `The online sheet refused this ${DEV}’s Admin key (Admin settings › Setup → Online Google Sheet → Admin key).` : `The online sheet did not answer${j && j.error ? ` (${j.error})` : ''}.`;
      return;
    }
    crUsers = j.users.filter((u) => u && typeof u.email === 'string').slice(0, 3000).map((u) => ({ email: s100(u.email, 120).toLowerCase(), company: s100(u.company), credits: +u.credits || 0, used: +u.used || 0, bal: +u.bal || 0, unl: !!u.unl, until: /^\d{4}-\d{2}-\d{2}$/.test(String(u.until || '')) ? u.until : '', last: s100(u.last, 30) }));
    crOn = !!j.on; $('crInfo').textContent = crInfoText();
    renderCreditsList(); LOG.info('credits.admin.list', { n: crUsers.length, on: !!j.on });
  }
  async function creditsEdit(u) {
    const op = await ask(u.email, `${u.company || 'Company not set'} · ${crStatus(u)}.`, [{ label: 'Cancel', value: '' }, { label: 'Add credits', value: 'add', primary: true }, { label: 'Set the balance', value: 'set' },
      u.unl ? { label: 'Make limited again', value: 'limit' } : { label: 'Make unlimited', value: 'unl' }]);
    if (!op) return;
    const body = { ...admBody({}), action: 'setCredit', email: u.email, company: u.company || '', op, by: (S.user && S.user.email) || '' };
    if (op === 'add' || op === 'set') {
      const t = await promptText(op === 'add' ? 'Add credits' : 'Set the balance', op === 'add' ? `Metres of credit to add for ${u.email} (1 credit = 1 m of survey route).` : `The balance of ${u.email} becomes this many metres (used so far: ${fmtM(u.used)}).`, 'e.g. 5000', '');
      if (t == null) return;
      const m = Math.round(Number(String(t).replace(/[,\s]/g, '').replace(/m$/i, '')));
      if (!Number.isFinite(m) || m < 0 || m > 1e7) { toast('Type a number of metres, e.g. 5000', 4000); return; }
      body.m = m;
    } else if (op === 'unl') {
      const how = await ask('Make unlimited', `${u.email}: no credits are counted while unlimited (e.g. a beta tester, or a trial until a date).`, [{ label: 'Cancel', value: '' }, { label: 'Always', value: 'always', primary: true }, { label: 'Until a date', value: 'until' }]);
      if (!how) return;
      if (how === 'until') {
        const d = await promptText('Unlimited until', 'The last day it is unlimited (YYYY-MM-DD).', 'e.g. 2026-12-31', '');
        if (d == null) return;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.trim())) { toast('Type the date as YYYY-MM-DD, e.g. 2026-12-31', 4000); return; }
        body.until = d.trim();
      }
    }
    busy('Saving in the online sheet…');
    let j = null;
    try { j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }); } catch (e) { j = { ok: false, error: e.message || String(e) }; } finally { busy(false); }
    if (!j || !j.ok || !j.user) { toast(j && j.error === 'date' ? 'That date has passed or is not a date' : j && j.error === 'action' ? 'The online sheet’s script is older than v2.42.7: update it' : `Not saved${j && j.error ? ` (${j.error})` : ''}`, 6000); return; }
    const n = j.user, i = crUsers.findIndex((x) => x.email === n.email), nu = { ...u, ...n, until: n.until || '' };
    if (i >= 0) crUsers[i] = nu; else crUsers.unshift(nu);
    $('crInfo').textContent = crInfoText(); renderCreditsList(); LOG.info('credits.admin.set', { op });
    toast(`Saved: ${n.email} · ${crStatus(nu)}`, 4500);
  }
  $('creditsBtn').addEventListener('click', () => { openSheet('credits'); /** @type {HTMLInputElement} */ ($('crSearch')).value = ''; guard(creditsLoad, 'Credits not read'); });
  $('crRefresh').addEventListener('click', () => guard(creditsLoad, 'Credits not read'));
  $('crSearch').addEventListener('input', renderCreditsList);
  $('crAdd').addEventListener('click', () => guard(async () => {
    const e = await promptText('Add a user', 'The user’s email, as they typed it in G-eSAA (Your details).', 'name@company.com', '');
    if (e == null) return;
    const email = e.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('Type a valid email address', 4000); return; }
    const have = crUsers.find((x) => x.email === email); if (have) { await creditsEdit(have); return; }
    const V = vendorCos(), co = V.length ? await pickFrom('Their company', `The company of ${email}.`, V.map((c) => [c, c])) : '';
    if (co == null) return;
    await creditsEdit({ email, company: co || '', credits: 0, used: 0, bal: 0, unl: false, until: '' });
  }, 'Not added'));
  /** v2.42: Settings → Invite a vendor: one vendor (its users join it), or several / any vendor (the new user chooses theirs the first
      time; then it is fixed). The admin company is not offered here: admin staff have their own invite. The key comes from the sheet. */
  $('inviteVendor').addEventListener('click', () => guard(async () => {
    if (sheetV10()) { openInvite(true, 'any'); return; } // (beta 7.59, invites) Invite people, Any vendor chosen
    const V = vendorCos();
    if (!V.length) { toast('No vendor companies on the list yet: add them to the online sheet (Companies tab), then Sync', 5000); return; }
    if (!S.onlineAdminKey) { await ask('Admin key needed', `A vendor invite takes the company\u2019s key from the online sheet. Enter the sheet\u2019s Admin key once on this ${DEV}: Admin settings › Setup → Online Google Sheet → Admin key, then Send to all phones.`, [{ label: 'OK', value: true, primary: true }]); return; }
    const picked = await pickMany('Invite a vendor', 'Tick the vendor whose users you invite. Tick several, or let the user choose, and the new user picks their company the first time (it cannot be changed afterwards). The phone then gets that company\u2019s key from the online sheet by itself, and the user can invite coworkers. Admin staff: Invite admin staff.', V, 'Let the user choose their company (any vendor)');
    if (picked == null) return;
    // any vendor: the sheet (script v2.42) keeps it as '*', checked when the invite is used (a vendor added later can use it too); a
    // v2.41 sheet does not know '*': then the vendors on the list now
    const any = !picked.length, cos = any ? V : picked; let r = await sheetInvite(any ? ['*'] : cos);
    if (any && !r.code && /\*/.test(r.why || '')) r = await sheetInvite(cos);
    LOG.info('admin.invite.vendor', { n: cos.length, any, code: !!r.code });
    if (!r.code) { await ask('No invite made', `The online sheet did not make the invite: ${r.why}.`, [{ label: 'OK', value: true, primary: true }]); return; }
    await showTeamQr(undefined, any ? ['*'] : cos, r.code, '', any ? V : null, r.inv);
  }, 'No invite'));
  /** v2.42: Settings → Invite admin staff: an invite to the admin company only (its own invite, apart from the vendors'). */
  $('inviteAdminStaff').addEventListener('click', () => guard(async () => {
    if (sheetV10()) { openInvite(true, 'staff'); return; } // (beta 7.59, invites) Invite people, Admin staff chosen
    let cos = adminCos();
    if (!cos.length) { toast('No admin company set: Admin settings › People and invites → Admin company', 5000); return; }
    if (cos.length > 1) { const p = await pickMany('Invite admin staff', 'Which admin company?', cos); if (p == null) return; if (p.length) cos = p; }
    const r = await sheetInvite(cos); // with the admin company's key when the sheet has one; without, the plain invite to the list
    LOG.info('admin.invite.staff', { n: cos.length, code: !!r.code });
    if (!r.code && orgKeyed()) { await ask('No invite made', `Your organisation\u2019s online sheet uses company keys, so admin staff join with one, and the sheet did not make the invite: ${r.why}.`, [{ label: 'OK', value: true, primary: true }]); return; } // v2.42.4 (a plain invite there cannot work)
    await showTeamQr(undefined, cos, r.code || '', r.code ? '' : r.why, null, r.inv);
  }, 'No invite'));
  /** v2.41: several choices from a list (check boxes in a dialog): the values ticked ([] = the "any" choice), or null when cancelled. */
  function pickMany(title, text, options, anyLabel) {
    $('pickMTitle').textContent = title; $('pickMText').textContent = text || '';
    const box = $('pickMList'); box.innerHTML = '';
    const mk = (v, l, cls) => { const lab = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = v; lab.className = cls || ''; lab.append(cb, document.createTextNode(l)); box.appendChild(lab); return cb; };
    const any = anyLabel ? mk('__any', anyLabel, 'any') : null, cbs = options.map((o) => mk(o, o));
    if (any) { any.addEventListener('change', () => { if (any.checked) cbs.forEach((c) => { c.checked = false; }); }); cbs.forEach((c) => c.addEventListener('change', () => { if (c.checked) any.checked = false; })); }
    return new Promise((res) => {
      const done = (v) => { $('pickMBox').hidden = true; $('pickMYes').onclick = null; $('pickMNo').onclick = null; res(v); };
      $('pickMYes').onclick = () => { const v = cbs.filter((c) => c.checked).map((c) => c.value); if (!v.length && !(any && any.checked)) { toast('Tick a company (or Any company)', 2500); return; } done(v); };
      $('pickMNo').onclick = () => done(null);
      $('pickMBox').hidden = false;
    });
  }
  /** v2.28: one choice from a list (a dropdown in a dialog): the value, or null when cancelled. */
  function pickFrom(title, text, options) {
    $('pickTitle').textContent = title; $('pickText').textContent = text || '';
    const sel = $('pickSel'); sel.innerHTML = ''; options.forEach(([v, l]) => sel.add(new Option(l, v)));
    return new Promise((res) => {
      const done = (v) => { $('pickBox').hidden = true; $('pickYes').onclick = null; $('pickNo').onclick = null; res(v); };
      $('pickYes').onclick = () => done(sel.value); $('pickNo').onclick = () => done(null);
      $('pickBox').hidden = false; sel.focus();
    });
  }

  /* ---- showing a QR code / sharing the file ---- */
  let qrLink = '', qrAlt = null;
  function drawQr(text) {
    const box = $('qrImg'); box.innerHTML = '';
    if (text.length > 2300 || !window.qrcode) { box.innerHTML = '<p class="hint" style="color:#333">Too much for one QR code. Send the join link instead.</p>'; return; }
    const q = window.qrcode(0, 'L'); q.addData(text); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true }); // 4 modules of white around it, as QR readers expect
    box.dataset.size = q.getModuleCount();
  }
  let lastQrText = ''; // the text of the QR code on screen (read by the tests)
  async function showQr(title, note, text) {
    const making = qrMaking && !$('qrShow').hidden; qrMaking = false; // v2.43 beta 2.1: the screen opened at the tap, while the code was made
    qrInv = null; $('qrInvInfo').hidden = true; $('qrStop').hidden = true; $('qrStop').textContent = 'Stop this invite'; $('qrAgain').hidden = true; $('qrImg').classList.remove('qrstop'); // ((beta 7.59, invites) set again by an invite)
    lastQrText = text;
    $('qrTitle').textContent = TEST ? `TEST DATA \u00b7 ${title}` : title; $('qrText').textContent = TEST ? `For G-eSAA Beta with \u201cTest with separate data\u201d on.${note ? ` ${note}` : ''}` : note || '';
    $('qrLinkBtn').hidden = !(qrLink && (text === qrLink || (qrAlt && text === qrAlt.short))); $('qrLinkBtn').textContent = /[#&](c[ki]|co|cos|iv|i)=/.test(text) ? 'Send the invite link' : 'Send the join link';
    $('qrFull').hidden = true; $('qrFull').textContent = 'Show the full code (joins without internet)'; // v2.41: not shown (the short code and the link are enough)
    $('qrMore').hidden = $('qrLinkBtn').hidden; $('qrShow').classList.remove('big'); $('qrBigBtn').setAttribute('aria-pressed', 'false'); // (beta 7.26, team and QR) the link copied, the QR code bigger
    drawQr(text);
    $('qrImg').classList.remove('drawin'); void $('qrImg').offsetWidth; $('qrImg').classList.add('drawin'); // the code draws in
    $('qrState').hidden = false; $('qrState').className = 'qrstate ok'; $('qrState').textContent = `Ready: scan it with the other phone${$('qrLinkBtn').hidden ? '' : ', or send the link'}.`;
    if (!making) openSheet('qrShow');
  }
  let qrMaking = false;
  /** v2.43 beta 2.1: the QR screen opens at the tap with what it waits for (the online sheet), before the code is ready. */
  function qrBegin(title) {
    if (!$('qrShow').hidden) return;
    qrMaking = true; $('qrTitle').textContent = title; $('qrText').textContent = '';
    $('qrImg').classList.remove('drawin'); $('qrImg').innerHTML = '<div class="qrmaking"><span class="mbxspin"></span><span>Making the QR code…</span></div>';
    $('qrLinkBtn').hidden = true; $('qrFull').hidden = true; $('qrMore').hidden = true;
    $('qrState').hidden = false; $('qrState').className = 'qrstate'; $('qrState').textContent = navigator.onLine === false ? `Making the code on this ${DEV}…` : 'Asking the online sheet for a code…';
    openSheet('qrShow');
  }
  /** After the button's work: a QR screen opened for nothing (an error, a question instead) closes again. */
  function qrEnd() { if (qrMaking) { qrMaking = false; if (stack[stack.length - 1] === 'qrShow') closeSheet(); } }
  $('qrFull').addEventListener('click', () => {
    if (!qrAlt) return;
    const full = $('qrFull').textContent.startsWith('Show the full');
    drawQr(full ? qrAlt.full : qrAlt.short); lastQrText = full ? qrAlt.full : qrAlt.short;
    $('qrFull').textContent = full ? 'Show the short code (needs internet once)' : 'Show the full code (joins without internet)';
    $('qrText').textContent = full ? qrAlt.fullNote : qrAlt.shortNote;
  });
  /** Short join code (v2.15): where the list is kept in the online sheet, the QR code only names the sheet and the list's
      key, so it stays small and easy to scan. The new phone downloads the list from the sheet and takes it only when it is
      that list, signed with that key. */
  const keyPrint = async (pub) => b64u.enc(new Uint8Array(await crypto.subtle.digest('SHA-256', enc8(String(pub || ''))))).slice(0, 16);
  /** v2.42.6: the online sheet's deployment ID (https://script.google.com/macros/s/<ID>/exec), '' for another address. */
  const depOf = (url) => (/^https:\/\/script\.google\.com\/macros\/s\/([A-Za-z0-9_-]{20,120})\/exec$/.exec(String(url || '')) || [])[1] || '';
  async function shortJoin() {
    const t = S.team, src = t && t.src, base = webBase();
    if (!t || !t.key || !src || !src.url || !base || !(window.crypto && crypto.subtle)) return '';
    if (!S.sheetListAt || S.sheetListAt.url !== src.url || S.sheetListAt.id !== t.id || S.sheetListAt.rev !== t.rev) return ''; // the sheet must hold this very version
    const dep = depOf(src.url); // v2.42.6: …#j=<sheet>.<read key>.<12 characters of the list key's print> (about half the jq= code)
    if (dep && /^[A-Za-z0-9_-]{0,64}$/.test(src.key || '')) return `${base}#j=${dep}.${src.key || ''}.${(await keyPrint(t.key)).slice(0, 12)}`;
    const m = /^https:\/\/script\.google\.com\/macros\/s\/([A-Za-z0-9_-]+)\/exec$/.exec(src.url);
    const o = { ...(m ? { s: m[1] } : { u: src.url }), r: src.key || '', i: t.id, f: await keyPrint(t.key) };
    return `${base}#jq=${b64u.enc(enc8(JSON.stringify(o)))}`;
  }
  /** v2.42.6: a short invite (i=) or move (m=) link for a code the online sheet keeps: …#i=<sheet>.<code>.<list key print>. */
  async function shortCodeLink(code, kind) {
    const j = await shortJoin(), m = /#j=([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]*\.([A-Za-z0-9_-]{12,24})$/.exec(j || '');
    return m && /^[A-Za-z0-9]{8,24}$/.test(String(code || '')) ? `${webBase()}#${kind || 'i'}=${m[1]}.${code}.${m[2]}` : '';
  }
  async function showTeamQr(note, co, code, why, anyOf, inv, role, mine) { // ((beta 7.24, team setup) role: a Coordinator (coord) or Field partner (fp) link; mine: a coordinator's own)
    if (!S.team) { toast(`No company list on this ${DEV} yet`); return; }
    const cos = Array.isArray(co) ? co : co ? [co] : [];
    let iLink = code && inv ? await shortCodeLink(code) : ''; // v2.42.6: the sheet keeps the invite: the link names only its code
    // the admin company's staff get the encrypted admin key from the sheet with their company's key, where the sheet marks the company
    // ADMIN (Companies tab); otherwise it still goes in the link
    if (iLink && cos.length && cos[0] !== '*' && !cos.every((c) => ((S.cloud && S.cloud.admins) || []).some((a) => normCo(a) === normCo(c)))) iLink += keTail(cos);
    // v2.42: cos ['*'] = any vendor on the list (anyOf: those vendors): the link says cos=* (a short QR code); the phone offers the vendors
    // v2.28: the invite names the company. v2.41: or several (cos=A|B: the user chooses one), and the sheet's invite code (iv=)
    const tail = keTail(cos) + (cos[0] === '*' ? '&cos=*' : cos.length === 1 ? `&co=${encodeURIComponent(cos[0])}` : cos.length ? `&cos=${encodeURIComponent(cos.join('|'))}` : '') + (code ? `&iv=${code}` : '');
    const text = await packShare('PCT', { b: S.team.b, s: S.team.s, k: S.team.k }), link = joinLink(text) && joinLink(text) + tail, short = iLink || ((await shortJoin()) && (await shortJoin()) + tail);
    const fullNote = note || `Version ${S.team.rev} · ${teamCos().length} companies. Scan it in G-eSAA (Settings → the QR icon at the top) or with the phone's camera, or send the join link.`; // ((beta 7.26, team and QR) the Scan QR icon)
    const shortNote = `Version ${S.team.rev}. Scan it in G-eSAA (Settings → the QR icon at the top) or with the phone's camera, or send the link. The new phone needs internet once to download the list.`;
    qrLink = short || link; qrAlt = short && link ? { short, full: link, shortNote, fullNote } : null; // v2.42.6: the link sent is the short one too (it was the whole list)
    const coNote = cos[0] === '*' ? ` The new user chooses their company from the ${anyOf ? anyOf.length + ' ' : ''}vendors on the list (not the admin company); it cannot be changed afterwards.` : cos.length > 1 ? ` The new user chooses one of: ${cos.join(', ')} (it cannot be changed afterwards).` : '';
    const keyNote = cos.length ? (code ? ' The phone then gets that company\u2019s key from the online sheet by itself (this invite works for 14 days; the sheet\u2019s Invites tab lists it, set Active to No to stop it, and Invite log shows who joined).' : why ? ` (No company key comes with this invite: ${why}.)` : '') : '';
    const roleT = role === 'coord' ? `Coordinator link · ${cos[0]}` : role === 'fp' ? `Field partner link · ${cos[0]}` : ''; // (beta 7.24, team setup)
    const roleNote = role === 'coord' ? ' Who joins with it chooses Coordinator (approved at once) or Field partner.' : role === 'fp' ? (mine ? ' Who joins with it is a field partner in your team at once.' : ' Who joins with it is a field partner.') : '';
    await showQr(roleT || (cos[0] === '*' ? `Invite a vendor (any) · ${S.team.name}` : cos.length === 1 ? `Invite to ${cos[0]} · ${S.team.name}` : cos.length ? `Invite to ${cos.length} companies · ${S.team.name}` : `Join ${S.team.name}`), (qrAlt ? shortNote : fullNote) + roleNote + coNote + keyNote, qrAlt ? short : link || text + tail); // no website: the list text, with the company
  }
  $('qrClose').addEventListener('click', () => closeSheet());

  /* ---- v2.28: on-site approval. The inspector's phone shows a QR code signed with the list's admin key (it holds the
     inspector's name, company ID no., mobile and email; valid 10 minutes, renewed every minute). The vendor scans it on the
     completed task; the task keeps who approved, when and where (GPS), and the completion report prints it, so the PDF
     stands without a written signature (the signature lines stay). ---- */
  const APPR_TAG = 'G-eSAA approval:', APPR_MS = 10 * 60 * 1000;
  function taskJob(name) { const p = pmeta(name).purpose || 'As-plan'; return taskCat(name) === 'Survey' ? (p === 'CEF-plan' ? 'As-plan' : p) : 'acc'; } // (v2.44: a CEF-Plan is approved by the As-Plan approver)
  /** The jobs of an admin user on this list; null when the list sets no jobs (then every admin user approves). */
  function jobsOf(email) { const me = sheetMe(email); if (me) return me.jobs || []; const J = pol().adminJobs; return J ? J[String(email || '').trim().toLowerCase()] || [] : null; } // v2.42.18: a verified user's jobs from the sheet's row
  function mayApprove(email, job) { const L = jobsOf(email); return L == null || L.includes(job); }
  function canShowAppr() { return !!(S.team && S.user && isAdmin() && (sheetV13() || S.adminKey)); } // ((beta 7.85, settings 4.6) an admin's phone signs with its own key: no PIN)
  async function apprText() {
    const u = S.user, J = jobsOf(u.email);
    const o = { v: 1, l: S.team.id, n: u.name, i: u.idno || '', m: u.mobile, e: u.email, c: u.company, ...(J ? { j: J } : {}), ...(sheetMe(u.email) ? { sv: 1 } : {}), ...(sheetV13() ? { p: myPhone13() } : {}), t: Date.now() }; // v2.42.18: sv: an admin user of the sheet's tab (not in the list the vendor has)
    const body = JSON.stringify(o);
    return `${APPR_TAG}${b64u.enc(enc8(body))}.${sheetV13() ? await signAppr13(body) : await signText(body)}`;
  }
  let apprTimer = 0;
  async function showApprQr() {
    if (!canShowAppr()) { toast('Only an admin user of the company list (with the admin PIN) shows an approval QR code.', 5000); return; }
    if (!cryptoOk()) return;
    if (!S.user.idno) { toast('Enter your company ID no. in Your details first: it is printed on the approved report.', 5000); openProfile(false); setTimeout(() => $('pfIdNo').focus(), 300); return; }
    const J = jobsOf(S.user.email);
    if (J && !J.length) { toast('Your admin user has no job on this list, so you approve nothing. Ask your admin to set it in the Admin users tab.', 6000); return; }
    const draw = async () => {
      const text = await apprText(), until = new Date(Date.now() + APPR_MS);
      const jobs = J ? J.map((k) => JOB_NAME[k]).join(', ') : 'any completed task';
      const note = `${S.user.name} · ID ${S.user.idno} · ${S.user.mobile}. The vendor opens the completed task and taps “Scan the inspector’s approval QR”. Approves: ${jobs}. Valid until ${until.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}; it renews every minute while open.`;
      if ($('qrShow').hidden) { qrLink = ''; qrAlt = null; await showQr('On-site approval', note, text); }
      else { lastQrText = text; drawQr(text); $('qrText').textContent = note; }
    };
    clearInterval(apprTimer);
    await draw(); LOG.info('approval.show', { jobs: J ? J.length : 'all' });
    apprTimer = setInterval(() => { if ($('qrShow').hidden || !lastQrText.startsWith(APPR_TAG)) { clearInterval(apprTimer); apprTimer = 0; return; } draw().catch(() => {}); }, 60000);
  }
  $('apprShowBtn').addEventListener('click', () => guard(showApprQr, 'No approval QR'));
  /** A fresh GPS fix (the last one if under a minute old, else waits up to 8 s). */
  async function freshFix() {
    if (fix && gpsAgeMs() < 60000) return fix; // (beta 5.9: by when the fix arrived)
    if (!('geolocation' in navigator)) return null;
    return new Promise((res) => navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: p.timestamp }), () => res(fix || null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }));
  }
  const apprCode = async (sig) => { const h = b64u.enc(new Uint8Array(await crypto.subtle.digest('SHA-256', enc8(sig)))).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8); return `${h.slice(0, 4)}-${h.slice(4)}`; };
  /** Checks an approval QR code for the open task: signed by the list's admin key, this list, at most 10 minutes old, an
      admin user whose job covers the task. Returns the approver, else throws the reason. */
  async function readApproval(text, name) {
    const m = new RegExp(`^${APPR_TAG}([A-Za-z0-9_-]+)\\.([A-Za-z0-9_-]+)$`).exec(String(text || '').trim());
    if (!m) throw new Error('This is not an approval QR code. The inspector opens Settings → On-site approval QR.');
    let body = '', o = null;
    try { body = new TextDecoder().decode(b64u.dec(m[1])); o = JSON.parse(body); } catch (e) { throw new Error('The approval QR code could not be read. Ask for a fresh one.'); }
    if (!o || o.v !== 1 || typeof o.n !== 'string' || typeof o.e !== 'string' || !Number.isFinite(o.t)) throw new Error('The approval QR code could not be read. Ask for a fresh one.');
    if (!S.team || o.l !== S.team.id) throw new Error('This approval QR code is for another company list.');
    const keys = [S.team.key, S.team.prevKey, ...(S.team.admins || []).map((a) => a.k)].filter(Boolean);
    let ok = false; if (o.p) { const k = await apprPub13(String(o.p).slice(0, 12)); if (!k) throw new Error('This phone doesn\u2019t know the inspector\u2019s phone yet. Tap Sync once, then scan again, or ask for a code.'); ok = await verifyText(body, m[2], k); } // (beta 7.85, settings 4.6) an admin phone's own key (the sheet's list of them)
    else for (const k of keys) { if (await verifyText(body, m[2], k)) { ok = true; break; } }
    if (!ok) throw new Error('Not signed by the admin company of this list. Update the list (Sync, or Settings → Your company → More → Use a new join link) and scan again; if it still fails, do not accept it.');
    const age = Date.now() - o.t;
    if (age > APPR_MS) throw new Error(`This approval QR code expired ${Math.round(age / 60000)} minutes ago. Ask the inspector to show it again.`);
    if (age < -2 * 60000) throw new Error('The two phones’ clocks differ by more than 2 minutes. Set both to automatic time, then scan again.');
    const email = o.e.trim().toLowerCase();
    if (!adminUserOk(email) && !o.sv) throw new Error(`${o.n} (${email}) is not an admin user of this company list.`);
    const job = taskJob(name);
    if (!(o.sv && Array.isArray(o.j) ? o.j.includes(job) : mayApprove(email, job))) throw new Error(`${o.n} is not an approver for this task (${job === 'acc' ? 'PAT, defect cleanup and FAT need a PAT/FAT inspector' : `${PURPOSE_LABEL[job] || job} needs the ${JOB_NAME[job] || job}`}).`);
    if (!String(o.i || '').trim()) throw new Error(`${o.n} has no company ID no. in their details: they enter it, then show the QR code again.`);
    return { n: o.n.slice(0, 80), i: String(o.i).slice(0, 40), m: String(o.m || '').slice(0, 30), e: email.slice(0, 120), c: String(o.c || '').slice(0, 100), job, qrAt: new Date(o.t).toISOString(), code: await apprCode(m[2]) };
  }
  /** v2.42.5: any change to a task after its on-site approval (a record saved, added or deleted, the route) cancels the approval; a
      FAT is then no longer complete either: it is completed again with the inspector's approval QR. */
  function changedAfterApproval(name, what) {
    const m = name && S.meta && S.meta[name]; if (!m || !m.approval) return;
    const fat = m.mode === 'acceptance' && (m.stage || 'PAT') === 'FAT', nm = { ...m }; delete nm.approval;
    if (fat) { delete nm.completedAt; delete nm.completedHow; }
    S.meta[name] = nm; persist(); LOG.info('approval.void', { what, fat });
    if (fat) queueProgress(name, ['fat']); // its FAT date is cleared in the online sheet
    setTimeout(() => toast(fat ? 'The FAT changed after its on-site approval: the approval is cancelled and the FAT is no longer complete. Complete it again with the inspector\u2019s approval QR.'
      : 'The task changed after its on-site approval: the approval is cancelled. The inspector approves it again (approval QR).', 7500), 2700);
    try { renderProjects(); } catch (e) { /* not ready */ }
  }
  /** v2.42.5: the inspector's approval that completes a FAT: their approval QR scanned on this phone or, on an inspector's own
      phone, their own approval. [approval, how], or null when not given. */
  async function fatApproval() {
    if (!S.team || !S.team.key) { await ask('The inspector approves the FAT', `A FAT is completed with the inspector\u2019s on-site approval QR, which needs the company list on this ${DEV}: join it first (Settings).`, [{ label: 'OK', value: true, primary: true }]); return null; }
    if (!cryptoOk()) return null;
    const name = S.project;
    if (canShowAppr() && mayApprove(S.user.email, taskJob(name))) {
      if (!S.user.idno) { toast('Enter your company ID no. in Your details first: it is printed on the approved report.', 5000); openProfile(false); return null; }
      const a = await readApproval(await apprText(), name);
      if (!(await ask('Complete and approve the FAT?', `${a.n} \u00b7 ID ${a.i} \u00b7 ${a.m}\n${a.c}\nYour approval is recorded with the time and GPS position and printed on the completion report.`, [{ label: 'Cancel', value: false }, { label: 'Complete and approve', value: true, primary: true }]))) return null;
      return [a, 'self'];
    }
    if (!(await ask('The inspector approves the FAT', 'A FAT is completed with the inspector\u2019s on-site approval: the inspector shows the approval QR code (Settings \u2192 On-site approval QR) and you scan it now. The completion report can be made after that.', [{ label: 'Cancel', value: false }, { label: 'Scan the approval QR', value: true, primary: true }]))) return null;
    const t = await scanQr('Point the camera at the approval QR code on the inspector\u2019s phone'); if (!t) return null;
    return [await readApproval(t, name), 'qr'];
  }
  /** v2.42.5: completes the FAT with the inspector's approval (true when done). */
  async function completeFat(how) {
    const r = await fatApproval(); if (!r) return false;
    markComplete(true, how); await recordApproval(r[0], r[1]); renderProjects(); renderPoles();
    return true;
  }
  async function recordApproval(a, how, nm) { // ((beta 7.26, team and QR) nm: the task the Scan QR icon picked)
    const f = await freshFix(), name = nm || S.project;
    const rec = { ...a, at: new Date().toISOString(), how, by: byLine(), ...(f ? { gps: { lat: +f.lat.toFixed(7), lon: +f.lon.toFixed(7), acc: Math.round(f.acc) } } : {}) };
    S.meta[name] = { ...pmeta(name), approval: rec, ...(pmeta(name).globeRep ? {} : { globeRep: a.n }) }; persist();
    LOG.info('approval.record', { how, job: a.job, gps: !!f });
    renderProjects();
    toast(`Approved on site by ${a.n} (ID ${a.i}). The completion report prints it.${f ? '' : ' No GPS fix: the place is not recorded.'}`, 5000);
  }
  $('apprScan').addEventListener('click', () => guard(async () => {
    if (!pmeta().completedAt) { toast('Complete the task first: the approval is for a completed task.', 4000); return; }
    if (!cryptoOk()) return;
    const name = S.project, t = await scanQr('Point the camera at the approval QR code on the inspector’s phone');
    if (!t) return;
    await recordApproval(await readApproval(t, name), 'qr');
  }, 'Not approved'));
  $('apprSelf').addEventListener('click', () => guard(async () => { // the inspector approves on their own phone
    if (!canShowAppr() || !pmeta().completedAt || !cryptoOk()) return;
    if (!S.user.idno) { toast('Enter your company ID no. in Your details first: it is printed on the approved report.', 5000); openProfile(false); return; }
    const name = S.project, a = await readApproval(await apprText(), name);
    if (!(await ask('Approve this task?', `${a.n} · ID ${a.i} · ${a.m}\n${a.c}\nRecorded with the time and the GPS position, and printed on the completion report.`, [{ label: 'Cancel', value: false }, { label: 'Approve', value: true, primary: true }]))) return;
    await recordApproval(a, 'self');
  }, 'Not approved'));
  /* (beta 7.26, team and QR) Settings → the Scan QR icon at the top, for everyone (the owner: "can you add a QR reader on the app as well? this
     QR will be use for approval or for Coworker share or team share... Put an icon that can be easily accessible by anyone.. may be we can put
     it on the upper right side under settings tab"). It reads every QR code G-eSAA makes and does what it is for: an invite, a join link or
     the company list, a Coordinator or Field partner link, Move to another phone (as opening the link does: handleInvite); the inspector's
     on-site approval (recorded on a completed task: the one open, or the one picked when there are several); anything else: its text, with
     Copy (and Open for a web address). */
  const qrKind = (t) => (String(t).startsWith(APPR_TAG) ? 'approval' : /[#&?](join|j|jq|i|m|mv|ck|ci)=|^PC[TA][01]:/.test(String(t)) ? 'team' : /^https?:\/\/\S+$/i.test(String(t)) ? 'web' : 'text');
  async function scanAny() {
    const t = await scanQr(`Point the camera at a G-eSAA QR code: an invite or a team link, the company list, Move to another ${DEVO}, or the inspector\u2019s approval`);
    if (!t) return;
    const s = String(t).trim(), kind = qrKind(s); LOG.info('qr.any', { kind });
    if (kind === 'team') { closeSheet(); await handleInvite(s, !!S.team); return; }
    if (kind === 'approval') { await scanApproval(s); return; }
    const v = await ask(kind === 'web' ? 'A web address' : 'QR code', s.slice(0, 800), [{ label: 'Close', value: false }, ...(kind === 'web' ? [{ label: 'Open', value: 'open' }] : []), { label: 'Copy', value: 'copy', primary: true }]);
    if (v === 'open') openExternal(s);
    else if (v === 'copy') { try { await navigator.clipboard.writeText(s); toast('Copied', 2000); } catch (e) { await promptText('QR code', 'Copy the text:', '', s); } }
  }
  /** The inspector's approval QR scanned from Settings: recorded on a completed task (the one open, or picked among them). */
  async function scanApproval(text) {
    if (!S.team || !S.team.key) { await ask('An inspector\u2019s approval', `The on-site approval needs the company list on this ${DEV}: join it first (Settings).`, [{ label: 'OK', value: true, primary: true }]); return; }
    if (!cryptoOk()) return;
    const done = allProjects().filter((n) => pmeta(n).completedAt);
    if (!done.length) { await ask('An inspector\u2019s approval', 'The approval is recorded on a completed task: complete the task first (its completion report), then scan the code again.', [{ label: 'OK', value: true, primary: true }]); return; }
    const name = done.length === 1 ? done[0] : await pickFrom('Which task is approved?', 'The inspector\u2019s approval QR code is recorded on one completed task and printed on its completion report.', (done.includes(S.project) ? [S.project] : []).concat(done.filter((n) => n !== S.project)).map((n) => [n, `${n}${pmeta(n).approval ? ' (approved: replaces it)' : ''}`]));
    if (!name) return;
    await recordApproval(await readApproval(text, name), 'qr', name);
    try { if (name === S.project) renderAppr(pmeta(name)); } catch (e) { /* not shown */ }
  }
  $('setScanQr').addEventListener('click', () => guard(scanAny, 'QR code not read'));
  /** v2.28: the lines of an on-site approval, as printed on the completion report. */
  function apprLines(a) {
    const jobN = a.job === 'acc' ? JOB_NAME.acc : JOB_NAME[a.job] || a.job;
    return [`${a.n} \u00b7 ${jobN}${a.c ? ` \u00b7 ${a.c}` : ''}`, `Company ID no. ${a.i} \u00b7 mobile ${a.m || '\u2014'} \u00b7 ${a.e}`,
      `Scanned ${shortTime(a.at)}${a.gps ? ` at ${a.gps.lat.toFixed(6)}, ${a.gps.lon.toFixed(6)} (\u00b1${a.gps.acc} m)` : ' (no GPS fix)'} \u00b7 QR code made ${shortTime(a.qrAt)}`,
      `${a.how === 'self' ? 'Approved on the inspector\u2019s own phone' : `QR code signed with the admin key of the company list and checked on this ${DEV}`} \u00b7 verification ${a.code}`];
  }
  function renderAppr(m) {
    const on = !!(S.project && m.completedAt && S.team && S.team.key);
    $('apprBox').hidden = !on; if (!on) return;
    const a = m.approval;
    $('apprInfo').hidden = !a;
    if (a) $('apprInfo').textContent = `✓ Approved on site by ${a.n} · ID ${a.i} · ${a.m} · ${fmtTime(a.at)}${a.gps ? ` · GPS ±${a.gps.acc} m` : ' · no GPS'}`;
    $('apprScan').textContent = a ? 'Scan again (replaces the approval)' : 'Scan the inspector’s approval QR';
    const self = canShowAppr() && mayApprove(S.user.email, taskJob(S.project)) && !a; $('apprSelf').hidden = !self;
    $('apprHint').textContent = a ? '' : 'The inspector shows the approval QR code (Settings → On-site approval QR); it records their name, company ID no. and contact, with the time and place. A signature on the printed report is still possible.';
  }
  $('qrLinkBtn').addEventListener('click', () => guard(async () => { if (qrLink && qrInv && qrInv.say) await shareText(`${qrInv.say()}\n${qrLink}`, `Join ${S.team ? S.team.name : 'G-eSAA'}`); else if (qrLink) await shareText(qrLink, `Join ${S.team ? S.team.name : 'G-eSAA'}`); }, 'Not sent'));
  /* (beta 7.26, team and QR) the owner: QR codes for the team links: the QR screen of an invite, a Coordinator link or a Field partner link
     (Administration → Team coordinators, a coordinator's own link in Settings → Team) also copies the link, and shows the code bigger for
     another phone's camera or G-eSAA's own scanner (Settings → the QR icon at the top). A project itself is far too big for a QR code: it
     travels by the team mailbox or as a file. */
  $('qrCopyBtn').addEventListener('click', () => guard(async () => {
    if (!qrLink) return;
    try { await navigator.clipboard.writeText(qrLink); toast('Link copied: paste it in Viber, Messenger or email', 3500); } catch (e) { await promptText('The link', 'Copy this link and send it:', '', qrLink); }
  }, 'Not copied'));
  $('qrBigBtn').addEventListener('click', () => { const big = !$('qrShow').classList.contains('big'); $('qrShow').classList.toggle('big', big); $('qrBigBtn').setAttribute('aria-pressed', String(big)); $('qrBigBtn').textContent = big ? 'Smaller QR code' : 'Bigger QR code'; });
  /** Send a short text (a join link): the share sheet, else copy it. */
  async function shareText(text, title) {
    if (TEST && /https?:\/\//.test(text)) { title = `TEST DATA \u00b7 ${title}`; text = `TEST DATA: for G-eSAA Beta with \u201cTest with separate data\u201d on.\n${text}`; } // (beta 7.85)
    if (NATIVE) { try { await nativeCall('Share', 'share', { title, text, dialogTitle: title }); return; } catch (e) { if (/cancel/i.test(String(e && e.message))) return; } }
    else if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Join link copied: paste it in Viber, Messenger or email', 4000); }
    catch (e) { await promptText(title, 'Copy this link and send it:', '', text); }
  }

  /* ---- scanning a QR code ---- */
  /* v2.15: a sharper camera (1920 px), the phone's own QR reader when it has one (or ML Kit in the Android app), else jsQR on
     the whole frame and on its centre at full resolution in turn (a dense code needs its full detail); and a QR code received
     as a picture (e.g. a screenshot sent in a chat) can be read from the gallery. */
  let qrStream = null, qrResolve = null, qrTimer = 0, qrDet;
  const scripts = {};
  // ((beta 7.19, riser detail) the plan builder draws the riser detail with the CEF's isometric model: modules/cef/20_isokit.js before dxftpl.js (not there: the detail as beta 7.18 drew it))
  const loadScript = (src) => scripts[src] || (scripts[src] = (src === 'dxftpl.js' && !window.GeCefIso ? loadScript('modules/cef/20_isokit.js').catch(() => {}) : src === 'dxfpdf.js' && !window.GeFonts ? loadScript('modules/fonts/fontdata.js').then(() => loadScript('modules/fonts/gefonts.js')).catch((e) => { delete scripts[src]; throw e; }) /* ((beta 7.57, the template's fonts) the one font map and the fonts' measures first: dxfpdf.js and the Drawing read them; not loaded: asked again at the next try) */ : Promise.resolve()).then(() => new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => { delete scripts[src]; rej(new Error('Could not load ' + src)); }; document.head.appendChild(el); })));
  async function qrDetector() {
    if (qrDet !== undefined) return qrDet;
    qrDet = null;
    if ('BarcodeDetector' in window) { try { if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) qrDet = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { qrDet = null; } }
    return qrDet;
  }
  /** pass: 0 = whole picture, 1 = its centre at full resolution, 'all' = both (pictures). */
  async function decodeQr(src, w, h, pass) {
    const det = await qrDetector();
    if (det) { try { const r = await det.detect(src); if (r.length && r[0].rawValue) return r[0].rawValue; } catch (e) { /* the other readers below */ } }
    if (nativeReader() && (pass === 'all' || pass === 1)) { // ML Kit in the Android app
      try { const r = await nativeCall('TextReader', 'qr', { image: await jpegB64(src, w, h, 1600) }); if (r && r.value) return r.value; } catch (e) { /* jsQR below */ }
    }
    if (!window.jsQR) await loadScript('vendor/qr/jsQR.min.js');
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    const side = Math.min(w, h), c = Math.round(side * 0.75);
    const tries = { 0: [[0, 0, w, h, Math.min(1, 1000 / Math.max(w, h))]], 1: [[(w - c) / 2, (h - c) / 2, c, c, Math.min(1, 1300 / c)]] };
    const list = pass === 'all' ? [[0, 0, w, h, Math.min(1, 2000 / Math.max(w, h))], ...tries[1], ...tries[0]] : tries[pass];
    for (const [x, y, cw, ch, sc] of list) {
      cv.width = Math.max(1, Math.round(cw * sc)); cv.height = Math.max(1, Math.round(ch * sc)); g.drawImage(src, x, y, cw, ch, 0, 0, cv.width, cv.height);
      const r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' });
      if (r && r.data) return r.data;
    }
    return null;
  }
  async function jpegB64(src, w, h, max) {
    const sc = Math.min(1, max / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
  }
  async function scanQr(text) {
    $('qrScanText').textContent = text || 'Point the camera at the QR code';
    $('qrScanTip').textContent = 'Hold the phone 20–30 cm from the code, then move closer until it reads';
    openSheet('qrScan');
    const v = $('qrVideo');
    const result = new Promise((res) => { qrResolve = res; });
    try {
      qrStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      try { await qrStream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { /* not every camera */ }
    } catch (e) { qrStream = null; $('qrScanTip').textContent = 'The camera is not available here. Tap “From a picture” to read a QR code you received as a picture.'; }
    if ($('qrScan').hidden) { if (qrStream) qrStream.getTracks().forEach((t) => t.stop()); qrStream = null; return result; } // ((beta 7.78) closed before the camera answered: by a picture picked meanwhile (its code), or by the user (null))
    if (qrStream) {
      v.srcObject = qrStream; await v.play().catch(() => {});
      let n = 0;
      const tick = async () => {
        if (!qrResolve) return;
        let txt = null;
        if (v.videoWidth) { try { txt = await decodeQr(v, v.videoWidth, v.videoHeight, n++ % 2); } catch (e) { /* keep looking */ } }
        if (txt && qrResolve) { const done = qrResolve; qrResolve = null; await closeSheet(); done(txt); return; }
        qrTimer = setTimeout(tick, 120);
      };
      tick();
    }
    return result;
  }
  $('qrPick').addEventListener('click', () => { $('qrPickInput').value = ''; $('qrPickInput').click(); });
  $('qrPickInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f || !qrResolve) return;
    $('qrScanTip').textContent = 'Reading the picture…';
    let txt = null;
    try { const im = await loadImage(f); const { w, h } = dims(im); txt = await decodeQr(im, w, h, 'all'); if (im.close) im.close(); } catch (err) { txt = null; }
    if (txt && qrResolve) { const done = qrResolve; qrResolve = null; await closeSheet(); done(txt); }
    else $('qrScanTip').textContent = 'No QR code found in that picture. Use a sharp screenshot of the whole code, or scan it with the camera.';
  });
  function stopQrScan() {
    clearTimeout(qrTimer);
    if (qrStream) { qrStream.getTracks().forEach((t) => t.stop()); qrStream = null; }
    $('qrVideo').srcObject = null;
    if (qrResolve) { const r = qrResolve; qrResolve = null; r(null); }
  }
  $('qrScanClose').addEventListener('click', () => closeSheet());

  /* ---- online Google Sheet (Apps Script web app): companies, assigned tasks and map pack links ---- */
  /* The sheet's address and read key travel inside the signed company list, so phones that take the admin's list also
     know where to read. Only those three lists come from the sheet; photos and survey data stay on the phones. */
  const TASK_CATS = ['Survey', 'PAT', 'Cleanup', 'FAT'];
  const s100 = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 100);
  /** (beta 7.59, lists) The online sheet's Lists tab as the phone keeps it: known lists only, strings only, blanks and repeats dropped, at most
      100 choices of 60 characters (lists: {} when every column is empty); its hash, or listsSame when it did not change; to the admin phone,
      the names of the columns that are no list's and the sheet's address. */
  function cleanLists(j) {
    const out = {};
    if (j.lists && typeof j.lists === 'object' && !Array.isArray(j.lists)) {
      const L = {};
      const clean = (v, max, len) => { const seen = new Set(), a = []; if (!Array.isArray(v)) return a;
        v.slice(0, 1000).forEach((x) => { if (typeof x !== 'string' || a.length >= max) return; const t = x.replace(/\s+/g, ' ').trim().slice(0, len).trim(), lk = t.toLowerCase(); if (t && !seen.has(lk)) { seen.add(lk); a.push(t); } });
        return a; };
      Object.keys(LIST_NAMES).forEach((k) => { const [max, len] = LIST_CAP[k] || [100, 60], a = clean(j.lists[k], max, len); if (a.length) L[k] = a; });
      const D = j.lists.defects, dd = {}, seenC = new Set(); // the deficiency checklist: { category: [defects] }
      if (D && typeof D === 'object' && !Array.isArray(D)) Object.keys(D).slice(0, 200).forEach((c) => {
        const n = String(c).replace(/\s+/g, ' ').trim().slice(0, DEF_CAP[1]).trim(), a = clean(D[c], DEF_CAP[2], DEF_CAP[3]);
        if (!n || /^(__proto__|constructor|prototype)$/.test(n) || seenC.has(catNorm(n)) || seenC.size >= DEF_CAP[0] || !a.length) return; seenC.add(catNorm(n)); dd[n] = a; });
      if (seenC.size) L.defects = dd;
      out.lists = L; if (j.listsH) out.listsH = s100(j.listsH, 40);
    }
    if (j.listsSame) out.listsSame = s100(j.listsSame, 40);
    if (Array.isArray(j.listsBad)) out.listsBad = j.listsBad.filter((x) => typeof x === 'string').map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 20);
    if (/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{10,100}\/edit$/.test(String(j.sheetLink || ''))) out.sheetLink = String(j.sheetLink);
    return out;
  }
  function cleanCloud(j, opts) {
    const companies = [...new Set((Array.isArray(j.companies) ? j.companies : []).map((c) => s100(c)).filter(Boolean))].slice(0, 500);
    let tasks = (Array.isArray(j.tasks) ? j.tasks : []).filter((t) => t && typeof t === 'object').map((t) => {
      const raw = s100(t.category).toLowerCase(), cat = !raw ? '' : /clean|rectif/.test(raw) ? 'Cleanup' : TASK_CATS.find((c) => c.toLowerCase() === raw) || 'Survey'; // blank: a site, the user picks the category
      const link = s100(t.link, 300), extra = (Array.isArray(t.extra) ? t.extra : []).filter((x) => Array.isArray(x) && x[1]).slice(0, 8).map((x) => [s100(x[0], 40), s100(x[1])]);
      const cols = (Array.isArray(t.cols) ? t.cols : []).filter((x) => Array.isArray(x) && x[0]).slice(0, 12).map((x) => [s100(x[0], 40), s100(x[1])]); // v2.41: the columns between Territory and OSP VENDOR
      return { id: s100(t.id, 40), project: s100(t.project), category: cat, site: s100(t.site), contractor: s100(t.contractor), globeRep: s100(t.globeRep),
        company: s100(t.company, 200), status: s100(t.status, 40) || 'Active', notes: s100(t.notes, 300), link: /^https:\/\//.test(link) ? link : '', extra, ...(cols.length ? { cols } : {}),
        region: s100(t.region, 60), territory: s100(t.territory, 60),
        dates: t.dates && typeof t.dates === 'object' ? { surveyStart: s100(t.dates.surveyStart, 20), surveyDone: s100(t.dates.surveyDone, 20), pat: s100(t.dates.pat, 20), fat: s100(t.dates.fat, 20) } : null };
    }).filter((t) => t.id && t.project);
    if (opts && opts.area) { const mine = tasks.filter((t) => areaOk(t)); tasks = mine.concat(tasks.filter((t) => !areaOk(t))); } // v2.25: the user's regions first, then the cap
    const packs = (Array.isArray(j.packs) ? j.packs : []).filter((p) => p && typeof p === 'object').map((p) => ({ name: s100(p.name), link: s100(p.link, 300), sizeMB: +p.sizeMB || 0, notes: s100(p.notes, 200), ...(p.region ? { region: s100(p.region, 80) } : {}) })) // (beta 3.8: + its region)
      .filter((p) => p.link).slice(0, 50);
    const admins = (Array.isArray(j.admins) ? j.admins : []).map((c) => s100(c)).filter(Boolean).slice(0, 20);
    const adminUsers = Array.isArray(j.adminUsers) ? j.adminUsers.filter((u) => u && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(u.e || ''))).slice(0, 100)
      .map((u) => ({ e: s100(u.e, 120).toLowerCase(), n: s100(u.n, 80), i: s100(u.i, 40), m: s100(u.m, 30), j: s100(u.j, 120) })) : null; // v2.28: admin phones only
    const cseLeads = Array.isArray(j.cseLeads) ? j.cseLeads.filter((x) => x && typeof x === 'object').map((x) => ({ t: s100(x.t, 60), n: s100(x.n, 80) })).filter((x) => x.t && x.n).slice(0, 200) : null; // v2.42.12: the CSE LEAD tab
    const coops = Array.isArray(j.coops) ? j.coops.filter((x) => x && typeof x === 'object').map((x) => { // v2.43.1 (beta 3.6): the sheet's Coops tab (beta 3.8: each town's province p and region g, sheet v2.43.4)
      const t = (Array.isArray(x.t) ? x.t : []).slice(0, 600).map((v) => s100(v, 60).trim()), keep = t.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), al = (a, n) => (Array.isArray(a) ? keep.map((i) => s100(a[i], n).trim()) : null);
      const p = al(x.p, 60), g = al(x.g, 40);
      return { n: s100(x.n, 40).trim().replace(/\s+/g, ' ').toUpperCase(), r: s100(x.r, 40).trim(), t: keep.map((i) => t[i]), ...(p && p.some(Boolean) ? { p } : {}), ...(g && g.some(Boolean) ? { g } : {}) }; }).filter((x) => x.n).slice(0, 400) : null;
    return { name: s100(j.name), companies, admins, tasks: tasks.slice(0, 500), packs, ...(cseLeads ? { cseLeads } : {}), ...(coops && coops.length ? { coops, ...(j.coopsH ? { coopsH: s100(j.coopsH, 40) } : {}) } : {}),
      ...(j.coopsSame ? { coopsSame: s100(j.coopsSame, 40) } : {}), ...(j.sv ? { sv: s100(j.sv, 20) } : {}), scope: j.scope === 'company' ? 'company' : j.scope === 'all' ? 'all' : '', strict: !!j.strict, you: s100(j.you),
      ...(j.kmzPass ? { kmzPass: s100(j.kmzPass, 100) } : {}), ...(adminUsers ? { adminUsers } : {}), ...(/^[A-Za-z0-9_-]{20,80}$/.test(String(j.dxfSeed || '')) ? { dxfSeed: String(j.dxfSeed) } : {}), // v2.32: the plan template's id
      ...(/^[A-Za-z0-9_-]{20,80}$/.test(String(j.cefSeed || '')) ? { cefSeed: String(j.cefSeed) } : {}), // ((templates, company CEF template) the CEF template's id, sheet script v2.43.6)
      ...(typeof j.siteRequired === 'boolean' ? { siteRequired: j.siteRequired } : {}), // v2.42.18: the sheet's Settings → Site required
      ...(typeof j.teamOn === 'boolean' ? { teamOn: j.teamOn } : {}), // v2.43 beta 3.2 (QA-17): Team for this company (sheet → CompanyKeys → Team)
      ...(j.perm && typeof j.perm === 'object' && (typeof j.perm.on === 'boolean' || j.perm.on === null) ? { perm: { on: j.perm.on, row: permRowClean(j.perm.row), ...(j.perm.at ? { at: s100(j.perm.at, 30) } : {}) } } : {}), // (beta 7.16, Permissions) this user's row of User permissions (sheet v2.43.5; on null: its switch blank)
      ...(Array.isArray(j.perms) ? { perms: j.perms.filter((r) => r && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(r.e || '')) && String(r.e).length <= 120).slice(0, 2000) // (beta 7.16, Permissions) the whole tab, to the admin phone
        .map((r) => ({ e: String(r.e).trim().toLowerCase(), c: s100(r.c), f: permRowClean(r.f) || {}, at: s100(r.at, 30), n: s100(r.n, 120), ...(r.b ? { b: s100(r.b, 120) } : {}) })) } : {}), // ((beta 7.24, team setup) b: who set it, admin or a coordinator)
      ...(typeof j.permsOn === 'boolean' || (j.permsOn === null && Array.isArray(j.perms)) ? { permsOn: j.permsOn } : {}), // (beta 7.16, Permissions) the sheet's Settings → User permissions (null: blank), to the admin phone
      ...(j.tt && typeof j.tt === 'object' ? { tt: ttClean(j.tt) } : {}), // (beta 7.60, satellite close-ups) the sheet's TomTom settings (sheet v2.43.12), never the key
      ...cleanLists(j) }; // (beta 7.59, lists) the Lists tab (sheet script v2.43.10)
  }
  /** (beta 7.60) The sheet's TomTom settings as kept in S.cloud: no key (that is kept apart: ttKeySet). */
  function ttClean(t) { const c = SAT ? SAT.cfgFrom(t) : {}; return { ...c, month: /^\d{4}-\d\d$/.test(String(t.month || '')) ? String(t.month) : '' }; }
  /** (beta 7.60) The key of a read's answer: kept apart from S; none (TomTom off, an older script): taken away. */
  function ttFromRead(j) { const t = j && j.tt; ttKeySet(t && typeof t === 'object' && t.on === true && typeof t.key === 'string' ? t.key : ''); ttRefresh(); renderTT(); }
  /** (beta 7.60) This phone's TomTom counts not yet sent, to the sheet's Map use tab, as the credits are: one batch (S.ttSend, its id) sent until
      the sheet confirms it (sent again with the same id: never counted twice), then taken off the counts to send. */
  let mapUseBusy = null;
  function flushMapUse() {
    if (mapUseBusy || !SAT || !sheetUrl() || !S.team || !S.team.src || navigator.onLine === false || !S.user || !S.user.email) return mapUseBusy;
    if (!S.ttSend) { const rows = SAT.useUnsent(S.ttUse); if (!rows.length) return null; S.ttSend = { id: `mu${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, rows }; persist(); }
    mapUseBusy = (async () => {
      const src = S.team.src, b = S.ttSend; let j = null;
      try { j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'mapuse', email: S.user.email, company: S.user.company || '', ckey: S.companyKey || '', key: (src && src.key) || '', id: b.id, rows: b.rows, v: APP_VER }) }); }
      catch (e) { j = null; }
      if (j && j.ok && j.id === b.id) {
        S.ttUse = SAT.useSent(S.ttUse, b.rows, Date.now()); S.ttSend = null;
        if (S.cloud && S.cloud.tt && j.month === SAT.utcMonth(Date.now())) { S.cloud.tt.monthSat = Math.max(0, +j.monthSat || 0); S.cloud.tt.monthVec = Math.max(0, +j.monthVec || 0); S.cloud.tt.month = j.month; }
        persist(); LOG.info('sat.mapuse.sent', { rows: b.rows.length });
      } else if (j && j.error === 'action') { S.ttSend = null; S.ttUse = SAT.useSent(S.ttUse, b.rows, Date.now()); persist(); } // (a script older than v2.43.12: nothing to send to)
      renderTTUse();
    })().finally(() => { mapUseBusy = null; });
    return mapUseBusy;
  }
  let cloudBusy = null, cloudErr = '';
  /** v2.42.18: "a new Survey or PAT must use a site of the online sheet": the sheet's Settings → Site required (Yes / No), which every
      phone follows at its next refresh; with a sheet script older than v2.42.18, the company list's setting. */
  const sheetSiteReq = () => (S.cloud && S.team && S.team.src && S.cloud.src === S.team.src.url && typeof S.cloud.siteRequired === 'boolean' ? S.cloud.siteRequired : null);
  const siteReq = () => { const v = sheetSiteReq(); return v != null ? v : !!pol().siteRequired; };
  /** When the phone talks to the online sheet (v2.15): on every change (default), every hour, or only when Sync is tapped. */
  const syncMode = () => (['change', 'hour', 'manual'].includes(S.syncMode) ? S.syncMode : 'change');
  async function cloudRequest(src, init, q, ms) { // (v2.43 beta 2: ms, a longer wait for the mailbox's 2 MB pieces)
    const u = new URL(src.url);
    if (q && q.probe) { u.searchParams.set('probe', '1'); u.searchParams.set('v', APP_VER); } // only asks whether the sheet uses company keys
    else if (q && (q.inv || q.mvc)) { u.searchParams.set(q.inv ? 'inv' : 'mvc', q.inv || q.mvc); u.searchParams.set('v', APP_VER); if (q.inv) { u.searchParams.set('ix', '1'); u.searchParams.set('s13', '1'); } } // ((beta 7.59) ix: its maker's name, its end, how many joined) // v2.42.6: a short invite or move link (its code only)
    else if (q && q.credits) { u.searchParams.set('key', src.key || ''); u.searchParams.set('v', APP_VER); u.searchParams.set('company', ''); u.searchParams.set('akey', S.onlineAdminKey || ''); u.searchParams.set('credits', '1'); } // v2.42.7: User credits (Admin key)
    else if (q && q.join) { u.searchParams.set('key', src.key || ''); u.searchParams.set('v', APP_VER); u.searchParams.set('company', ''); } // a short join code: the list only
    else if (q) { u.searchParams.set('key', src.key || ''); u.searchParams.set('v', APP_VER); u.searchParams.set('company', ''); u.searchParams.set('ckey', q.ckey); }
    else if (!init) {
      u.searchParams.set('key', src.key || ''); u.searchParams.set('v', APP_VER);
      // the sheet sends only this company's tasks (v2.6 script); a company key makes that split strict
      u.searchParams.set('company', (S.user && S.user.company) || ''); // blank: the sheet sends the company list but no tasks
      if (S.companyKey) u.searchParams.set('ckey', S.companyKey);
      if (!sheetV13() && isAdmin() && S.onlineAdminKey) u.searchParams.set('akey', S.onlineAdminKey);
      if (S.user && S.user.email) u.searchParams.set('email', S.user.email); // v2.42.6: the user's credits (the sheet's Credits tab)
      u.searchParams.set('pv', '1'); // (beta 7.16, Permissions) this G-eSAA knows User permissions: the sheet (v2.43.5) sends this user's row (the admin phone: the whole tab)
      if (S.adminMe && S.adminMe.tok && S.adminMe.src === src.url) { u.searchParams.set('aem', S.adminMe.e); u.searchParams.set('atok', S.adminMe.tok); } // v2.42.18: the verified admin user: its row only
      if (S.cloud && S.cloud.src === src.url && S.cloud.coopsH && S.cloud.coops) u.searchParams.set('ch', S.cloud.coopsH); // beta 3.8: the coops list this phone has (sent again only when it changed)
      u.searchParams.set('ls', '1'); if (S.cloud && S.cloud.src === src.url && S.cloud.listsH && S.cloud.lists) u.searchParams.set('lh', S.cloud.listsH); // (beta 7.59, lists) the Lists tab (sheet v2.43.10; sent again only when it changed)
      u.searchParams.set('tt', '1'); // (beta 7.60, satellite close-ups) the sheet (v2.43.12) sends its TomTom settings (the key only when TomTom is on)
      u.searchParams.set('s13', '1'); if (S.rules13 && S.rules13.src === src.url && S.rules13.h) u.searchParams.set('rh', S.rules13.h); if (S.coStyle && S.coStyle.src === src.url) u.searchParams.set('styleat', S.coStyle.at || ''); // (beta 7.85) the sheet (v2.43.13) sends the approval keys, and the rules and the company's style when they changed
      u.searchParams.set('area', '1'); // v2.27: with no region or territory ticked, the sheet (v2.27 script) sends no site
      u.searchParams.set('logoat', (S.logoInfo && S.logoInfo.at) || ''); // v2.34: the company logo comes only when it changed
      if (myRegions().length) u.searchParams.set('region', myRegions().join(',')); // v2.25: the sheet (v2.25 script) sends only these regions
      if (myTerrs().length) u.searchParams.set('terr', myTerrs().join(','));
    }
    if (!init && !q && admPass() && sheetV13()) { const p = Object.fromEntries(u.searchParams), P = admPass(); delete p.akey; delete p.atok; delete p.aem; u.search = ''; init = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'read', aem: P.e, pass: P.pass, p }) }; } // (beta 7.85) an admin phone reads with its pass: in the body, never in the address
    try {
      const r = await withTimeout(fetch(u.href, { cache: 'no-store', redirect: 'follow', ...(init || {}) }), ms || 25000, 'The online sheet did not answer');
      return await r.json();
    } catch (e) {
      if (!NATIVE) throw e; // the APK can also ask through Android's own HTTP stack
      const r = await withTimeout(nativeCall('CapacitorHttp', 'request', { url: u.href, method: init ? 'POST' : 'GET', responseType: 'json',
        headers: { 'User-Agent': APP_UA(), ...(init ? { 'Content-Type': 'text/plain;charset=utf-8' } : {}) }, ...(init ? { data: init.body } : {}) }), ms || 25000, 'The online sheet did not answer');
      return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    }
  }
  /** Reads the online sheet (at most every 10 minutes unless forced). Returns true when this phone has a fresh copy. */
  /** (beta 7.27, team roles) This phone's user is in their company's team setup (Team on, their email confirmed): what their coordinator sets
      (features, role) should reach the phone soon, so its reads of the online sheet are kept 1 minute instead of 10. */
  function tmUserNow() { try { return tmOn() && tmVerified(); } catch (e) { return false; } }
  function cloudSync(force) {
    const src = S.team && S.team.src;
    if (!src || !src.url || !navigator.onLine) return Promise.resolve(false);
    const fresh = S.cloud && S.cloud.src === src.url;
    if (!force && syncMode() === 'manual') return Promise.resolve(!!fresh); // only the Sync button reads the sheet
    if (!force && fresh && Date.now() - Date.parse(S.cloud.at) < (syncMode() === 'hour' ? 60 : tmUserNow() ? 1 : 10) * 60000) return Promise.resolve(true); // ((beta 7.27, team roles) a team user: what their coordinator set arrives within a minute)
    if (cloudBusy) return cloudBusy;
    cloudBusy = (async () => {
      try {
        if (S.inviteCode && !keyMode() && S.user && S.user.company) await redeemInvite(false, true).catch(() => false); // v2.41: a key invite not redeemed yet (the read below then uses the key)
        let j = await cloudRequest(src); if (j && j.error === 'pass') { admOut(j.why); j = await cloudRequest(src); } // (beta 7.85) signed out as an admin: read as a user
        if (j && j.error === 'company key' && keyMode() && sheetV13()) { S.cloud = { ...S.cloud, tasks: [] }; persist(); } // (beta 7.85) the company has a new key: none of its sites here until this phone joins again
        if (j && j.error === 'company key') strictAt = sheetUrl(); // v2.42.4: the sheet uses company keys (the message below no longer says “company key”)
        if (!j || !j.ok) throw new Error(j && j.error === 'key' ? 'the sheet refused the read key' : j && j.code13 === 'admin phone' ? 'confirm your email on this phone first: Settings \u203a Admin' : j && j.error === 'company key' ? (keyMode() ? sheetV13() ? `${S.keyCompany} has a new company key: ask your coordinator or your admin for a new link, and open it on this phone` : 'your company key no longer works: ask your admin for a new invite (Settings → Reset user, then open the invite)' : 'join with your company invite (QR code or link from your admin or a coworker)') : `unexpected answer${j && j.error ? ` (${j.error})` : ''}`);
        const teamWas = tmHooks.on ? tmHooks.on() : false;
        const prevC = S.cloud && S.cloud.src === src.url ? S.cloud : null; // beta 3.8: the sheet sends the coops only when they changed
        S.cloud = { src: src.url, at: new Date().toISOString(), ...cleanCloud(j, { area: true }) }; cloudErr = '';
        if (S.cloud.coopsSame && prevC && prevC.coops && prevC.coopsH === S.cloud.coopsSame) { S.cloud.coops = prevC.coops; S.cloud.coopsH = prevC.coopsH; }
        if (S.cloud.listsSame && prevC && prevC.lists && prevC.listsH === S.cloud.listsSame) { S.cloud.lists = prevC.lists; S.cloud.listsH = prevC.listsH; } delete S.cloud.listsSame; // (beta 7.59, lists) the same lists: the ones kept
        try { read13(j, src.url); } catch (e) { LOG.warn('read13', errInfo(e)); } if (!sheetV13() && S.rules13) delete S.rules13; // (beta 7.85)
        refreshTypes(); // (beta 7.59, lists) the extra pole prefixes of the Lists tab
        try { ttFromRead(j); flushMapUse(); } catch (e) { LOG.warn('sat.sync', errInfo(e)); } // (beta 7.60, satellite close-ups) the key apart; the counts to the sheet
        delete S.cloud.coopsSame; permNote(src.url, S.cloud.perm); folderLinks(); persist(); setTimeout(() => { try { packPopSoon(); } catch (e) { /* after start */ } }, 0); // ((beta 7.16, Permissions) permNote: this user's row, kept)
        if (S.permPend && S.permPend.url === src.url && isAdmin() && admKeyed()) pushPermsToSheet(src.url, S.permPend, true).catch(() => {}); // (beta 7.16, Permissions) not written at the save: again
        permAfter(); // (beta 7.16, Permissions) what this user may do, shown anew when it changed
        if (tmHooks.switched && (tmHooks.on ? tmHooks.on() : false) !== teamWas) { try { tmHooks.switched(); } catch (e) { LOG.warn('team.switch', errInfo(e)); } } // v2.43 beta 3.2 (QA-17)
        if (S.adminMe && S.adminMe.src === src.url && j.adminMe && typeof j.adminMe === 'object') { // v2.42.18: the verified admin user's row (its jobs), or its row deleted
          if (j.adminMe.gone || j.adminMe.bad) { if (!S.adminMe.gone) LOG.info('admin.email.gone', { bad: !!j.adminMe.bad }); S.adminMe = { ...S.adminMe, gone: true }; }
          else if (String(j.adminMe.e || '').trim().toLowerCase() === S.adminMe.e) S.adminMe = { ...S.adminMe, ...adminRow(j.adminMe), at: new Date().toISOString() };
          persist();
        }
        try { renderSig(); } catch (e) { /* v2.42.12: the CSE Lead of the project's territory */ }
        try { // v2.34: the company's logo from the sheet (newer than the one on this phone)
          const lg = j.logo, co = (S.user && S.user.company) || '';
          if (lg && co && typeof lg.data === 'string' && lg.data.length <= 60000 && /^image\/(png|jpeg)$/.test(lg.type || '') && /^[A-Za-z0-9+/=]+$/.test(lg.data) && String(lg.at || '') > String((S.logoInfo && S.logoInfo.at) || '')) {
            const im = await loadImage(new Blob([b64ToBytes(lg.data)], { type: lg.type })), { w, h } = dims(im); if (im.close) im.close();
            await logoStore({ co, at: String(lg.at).slice(0, 40), type: lg.type, data: lg.data, px: w, py: h });
          }
        } catch (e) { LOG.warn('logo.sync', errInfo(e)); }
        await noteSheetList(src.url, j.list);
        const moved = typeof j.list === 'string' && j.list.length <= 120000 ? await applySheetList(j.list) : false;
        if (j.ke && S.team && keApart(S.team) && Number(j.listRev) === S.team.rev) keepListKe(j.ke, S.team, true); // v2.42.5: the encrypted admin key (the sheet sends it to the admin phone and the admin company's key)
        if (j.credit && typeof j.credit === 'object') noteCredit(j.credit); else if (S.user && S.user.email) noteCredit({ off: true, old: true }); // v2.42.6: credits (none: a script older than v2.42.6)
        renderCredit(); // v2.42.7: the balance in Settings
        if ((S.creditQ || []).length) flushCredits();
        afterTeamChange(); if (!$('newProj').hidden) renderSites();
        if (moved === 'moved') setTimeout(() => cloudSync(true), 0); // the new list version points to another sheet
        if ((S.syncQ || []).length && (force || syncMode() === 'change')) flushProgress(true);
        try { seedInBackground(); } catch (e) { /* not ready */ } // v2.32: a new plan template from the admin comes by itself
        try { cefSeedInBackground(); } catch (e) { /* not ready */ } // ((templates, company CEF template) and a new CEF template)
        set13Show(); return true;
      } catch (e) { cloudErr = e.message || String(e); renderCloudInfo(); set13Show(); return false; } finally { cloudBusy = null; }
    })();
    return cloudBusy;
  }
  function renderCloudInfo() {
    const src = S.team && S.team.src, el = $('cloudInfo');
    el.hidden = !src; $('cloudSyncBtn').hidden = !src; $('companyKeyBox').hidden = true;
    if (!src) return;
    const c = S.cloud && S.cloud.src === src.url ? S.cloud : null;
    let crTxt = ''; try { const cr = creditOf(); if (cr && cr.on && !creditFree()) crTxt = ` · credits: ${cr.unl ? 'unlimited' : cr.err ? 'see Export' : `${fmtM((cr.bal || 0) - creditOwed())} left`}`; } catch (e) { crTxt = ''; } // v2.42.6
    el.textContent = `Online sheet${c && c.name ? ` “${c.name}”` : ''}: ${c ? `last read ${fmtTime(c.at)} · ${isAdmin() ? `${c.companies.length} companies · ` : ''}${c.tasks.length} task${c.tasks.length === 1 ? '' : 's'}${c.scope === 'company' ? ` for ${S.user && S.user.company}` : c.scope === 'all' ? ' (all companies)' : ''} · ${c.packs.length} map packs${crTxt}` : 'not read yet'}${cloudErr ? ` · last try failed: ${cloudErr}` : ''}`;
    $('companyKeyBox').hidden = keyMode() || !(/company key/.test(cloudErr) || (strictAt && strictAt === sheetUrl())); // only where the sheet asks for it (v2.42.4: strictAt)
    const ci = $('coopInfo'); ci.hidden = !c; if (c) ci.textContent = coopInfoText(c); // beta 3.8
    renderCoCard(); // (beta 7.59) synced …
    if (!$('admin').hidden) renderAdmLists(); // (beta 7.59, lists) Admin settings › Dropdown lists
  }
  const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; } return 0; };
  /** beta 3.8: the coops list this phone has from the online sheet, or why it has none. */
  function coopInfoText(c) {
    const L = Array.isArray(c.coops) ? c.coops : [], towns = L.reduce((t, x) => t + (x.t || []).length, 0), sv = String(c.sv || ''), new4 = sv && cmpVer(sv, '2.43.4') >= 0;
    if (L.length) return `Coops list: ${L.length} coop${L.length === 1 ? '' : 's'} · ${towns} town${towns === 1 ? '' : 's'}, from the online sheet (read ${fmtTime(c.at)})${new4 ? '' : '. The sheet\'s script is older than v2.43.4: ask your admin to update its deployment (New version) so each town is matched with its province.'}`;
    if (new4) return 'Coops list: none. The online sheet\'s Coops tab is empty: the built-in coops and the ones you type are offered.';
    return 'Coops list: none. The online sheet\'s script is older than v2.43.4: ask your admin to update its deployment (New version).';
  }
  // v2.24: the sheet asks for a company key: the user joins with an invite (QR code or link); the profile's Save signs in with it
  $('companyKeyScan').addEventListener('click', () => scanTeamQr(false));
  $('companyKeyPaste').addEventListener('click', () => pasteJoin(false));
  $('cloudSyncBtn').addEventListener('click', async () => {
    $('cloudInfo').textContent = 'Reading the online sheet…';
    const ok = await cloudSync(true); renderCloudInfo();
    syncToast(ok);
  });
  /** What Sync ends with (Your company, Admin › Dropdown lists): (beta 7.59, lists) with lists from the online sheet, whether they are up to date. */
  function syncToast(ok) {
    const sl = sheetListsOn();
    toast(ok ? (sl ? 'Synced: lists up to date' : 'Online sheet read') : navigator.onLine ? `Could not read the online sheet: ${cloudErr}` : sl ? `Offline: keeping the lists from ${dayAt(S.cloud.at)}` : 'No internet', 5000);
  }
  window.addEventListener('online', () => { cloudSync(false); flushProgress(false); flushCredits(); try { renderCoCard(); } catch (e) { /* at start */ } });
  window.addEventListener('offline', () => { try { renderCoCard(); } catch (e) { /* at start */ } }); // (beta 7.59, lists) " · offline now"
  $('setSync').addEventListener('change', () => { S.syncMode = $('setSync').value; persist(); toast(syncMode() === 'change' ? 'Syncs on every change' : syncMode() === 'hour' ? 'Syncs every hour while G-eSAA is open' : 'Syncs only when you tap Sync', 3000); });
  setInterval(() => { // hourly sync (v2.15), while the app is open
    if (syncMode() !== 'hour' || !(S.team && S.team.src) || !navigator.onLine || document.hidden) return;
    if (S.cloud && Date.now() - Date.parse(S.cloud.at) < 60 * 60000) return;
    cloudSync(true).then(() => renderSyncBtn());
  }, 60000);

