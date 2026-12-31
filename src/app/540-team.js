  /* ================= v2.43: Team (Coordinator / Field Partner) and the company mailbox =================
     The online sheet (sheet script v2.43) keeps each person's role, who is in whose team, and the company's mailbox address and
     key. The mailbox itself is a small script in the contractor's own Google Drive (mailbox/README.txt): files are sent straight
     to Google with an upload address the script opens, and read back through the script. This beta sets up the teams and the
     mailbox and checks it end to end; beta 2 (below) sends projects through it. */
  const TM_ST = { asked: 'Asked', in: 'In the team', declined: 'Declined', left: 'Left', removed: 'Removed' };
  const MBX_ACT = 'action'; // the field the mailbox script reads the action from
  const tmEmail = () => String((S.user && S.user.email) || '').trim().toLowerCase();
  /** v2.43 beta 3.2 (QA-17): Team is on only when the online sheet says so for this company (CompanyKeys → Team: Yes; sheet script
      v2.43.1), as of the last sync with this sheet. Off: Team's parts hide; nothing on the phone is deleted. G-eSAA and G-eSAA Beta alike. */
  const tmSwitch = () => !!(S.cloud && S.cloud.src === sheetUrl() && S.cloud.teamOn === true);
  const tmOn = () => !!(keyMode() && sheetUrl() && tmSwitch()); // a team needs the company key (who is in which company), the online sheet, and Team on
  const tmVerified = () => !!(S.teamMe && S.teamMe.tok && S.teamMe.e === tmEmail() && S.teamMe.src === sheetUrl());
  const tmSnap = () => (S.teamSnap && S.teamSnap.src === sheetUrl() && S.teamSnap.e === tmEmail() ? S.teamSnap : null);
  const tmRole = () => { const t = tmSnap(); return (t && t.me && t.me.role) || 'On my own'; };
  const tmEsc = (x) => C.xmlEsc(String(x == null ? '' : x));
  const tmWhen = (iso) => { const d = new Date(iso); return Number.isFinite(d.getTime()) ? d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''; };
  let tmCodeSent = false;
  const TM_WHY = { off: 'Team is not switched on for your company in the online sheet (ask your admin)',
    codes: 'your company has used today’s email codes for teams: try again tomorrow, or ask your admin', mailday: 'today’s emails of the online sheet are kept for the admin codes: try again tomorrow',
    key: 'the online sheet did not accept this: it needs the v2.43 sheet script (in G-eSAA Beta, set the beta address in Settings)', tok: 'confirm your email again (Settings → Team)', role: 'only a coordinator can do this', action: 'the online sheet has an older script (it needs v2.43)', email: 'that email is not valid', wait: 'too many codes: wait 10 minutes, then send a new one', mail: 'the online sheet could not send email today', expired: 'the code expired: send a new one', code: 'wrong code', coordinator: 'that person is not a coordinator of your company', url: 'that is not a mailbox web app address', member: 'that person is not in your team', link: 'that request is no longer open (ask to join again)', self: 'you cannot join your own team', busy: 'the online sheet is busy: try again', server: 'the online sheet had a problem: try again', mailbox: 'set up the mailbox first', 'team key': 'the mailbox key was not accepted' };
  const TM_V9 = 'your company\u2019s online sheet has an older script: making a teammate a coordinator needs its v2.43.9 (ask your admin to install it)'; // (beta 7.27, team roles)
  const TM_WHY_ACT = { teamApprove: { self: 'that is you', link: 'that person is not asking to be a coordinator (or is not in your company)' }, // (beta 4.4) the same answer means another thing for an approval
    teamPermSet: { self: 'your own features are set by your admin', link: 'that person is not a user of your company', locked: 'your admin set this person\u2019s features: ask your admin to change them', cap: 'your admin does not allow your company that feature', action: 'the online sheet has an older script (it needs v2.43.8)' }, // (beta 7.24, team setup)
    teamPromote: { key: TM_V9, action: TM_V9, member: 'that person is no longer in your team', self: 'that is you', link: 'that person is not in your team' } }; // (beta 7.27, team roles)
  async function tmPost(action, body) {
    if (!sheetUrl()) throw new Error('no online sheet: join your company first');
    const j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ckey: S.companyKey || '', email: tmEmail(), tok: tmVerified() ? S.teamMe.tok : '', tv: 3, ...(body || {}) }) }); // (beta 3.3: tv 2: coordinator approval; (beta 7.24, team setup) tv 3: the links, the first user, the coordinator's features)
    if (!j || !j.ok) {
      const code = j && j.error;
      if (code === 'tok') { S.teamMe = null; persist(); }
      if (code === 'off' && S.cloud && S.cloud.src === sheetUrl() && S.cloud.teamOn !== false) { S.cloud = { ...S.cloud, teamOn: false }; persist(); setTimeout(() => { try { tmSwitched(); } catch (x) { /* shown at the next render */ } }, 0); } // v2.43 beta 3.2 (QA-17)
      const e = new Error((TM_WHY_ACT[action] || {})[code] || TM_WHY[code] || code || 'no answer from the online sheet'); e.code = code; e.left = j && j.left; throw e;
    }
    return j;
  }
  /* ================= (beta 7.24, team setup) the links' roles, the coordinator's features =================
     The owner: "can you make team mailbox setup more simple?": "the app can generate a link for field partner different from the coordinator
     ... First company user will be the company Coordinator", and "allow coordinator to act as the admin of their team, giving them
     access/permission to features as deem needed". The online sheet (script v2.43.8) does the checks. The email is confirmed with the emailed
     code, as before (stage 18: Sign in with Google taken out again; the owner: "revert back to use code.. the googlesheet owner does not allow
     console.cloud.google.com option"). */
  /** What the confirmation sends: the name and regions (the first user's row), and the link's role when this phone joined with one. */
  const joinBody = () => { const J = S.joinRole, b = { name: (S.user && S.user.name) || '', regions: myRegions().join(',') }; return J && J.code ? { ...b, inv: J.code, role: J.role === 'fp' ? 'Field Partner' : J.pick || 'Coordinator' } : b; };
  const joinRoleNote = () => { const J = S.joinRole; return !J ? '' : J.role === 'fp' ? ` You join as a field partner${J.tc ? ` in ${J.tcName || J.tc}’s team` : ''}.` : ` You join as ${J.pick === 'Field Partner' ? 'a field partner' : 'a coordinator'} (your coordinator link).`; };
  /** After the confirmation: the role the sheet set (the link's, or the first user's Coordinator) is said; the link's role is used once. */
  function joinDone(j) {
    const me = j && j.me;
    if (S.joinRole) { LOG.info('team.join.role', { role: S.joinRole.role, pick: S.joinRole.pick || '', got: (me && me.role) || '' }); S.joinRole = null; }
    if (me && me.role === 'Coordinator' && !me.ask) setTimeout(() => toast('You are a coordinator of your company.', 4500), 700);
    else if (me && me.role === 'Field Partner') setTimeout(() => toast('You are a field partner.', 3500), 700);
  }
  /** Settings → Team, a coordinator: their company's users, a chip per feature (dark green: allowed), within what the admin allows the
      company (Administration → Team coordinators); a row the admin set is shown, not changed. Written to the online sheet at once (its User
      permissions tab, Set by: this coordinator); each phone follows at its next sync. (beta 7.26, team and QR) the owner: "can you make the
      App feature as an icon inside the field partner details along side the REMOVE button": a field partner in the team has a features icon
      in their row (My field partners) that opens their chips under it; My team's features lists the company's other users (none: hidden).
      With the admin's switch off, the chips show what each person really has (a feature nobody set: allowed) and what is set applies. */
  const tmFeatOpen = new Set(); // (the field partners whose chips are open under their row)
  const tmPermsNow = () => { const t = tmSnap(), P = t && t.perms; return P && tmVerified() && tmRole() === 'Coordinator' ? P : null; };
  const tmPermOn = (P) => (P.on != null ? P.on : !!(listPerms() && listPerms().on)); // (the admin's switch: the sheet's, else the list's)
  /** What the coordinator reads above the chips. */
  function tmPermInfo(P) {
    const capNo = PERM_SET.filter((x) => permShown(x) && P.cap[x.k] === false).map((x) => x.n);
    return `${tmPermOn(P) ? 'Each phone follows what you set here at its next sync (Sync, or opening the app).' : 'Each phone of your team follows what you set here at its next sync (Sync, or opening the app). A feature nobody set stays allowed; people of your company who are not in Team keep every feature until your admin turns User permissions on.'}`
      + `${capNo.length ? ` Your admin does not allow your company: ${capNo.join(', ')}.` : ''} Survey is always allowed.`;
  }
  /** A user's chips (u: an entry of the team answer's perms.users). A feature not set shows what the user has now. */
  function tmPermChips(u, P) {
    const e = tmEsc, on = tmPermOn(P), who = u.n || u.e, st = (x) => (typeof u.f[x.k] === 'boolean' ? u.f[x.k] : on ? !!x.on : true);
    return `<div class="permf" role="group" aria-label="${e(`What ${who} may do`)}">${PERM_SET.filter(permShown).map((x) => { const v = st(x), no = P.cap[x.k] === false && !v;
      return `<button type="button" class="chip small" data-tpf="${x.k}" aria-pressed="${v}"${u.locked || no ? ' disabled' : ''} title="${e(no ? `${x.n}: your admin does not allow your company` : u.locked ? `${x.n}: set by your admin` : `${x.n}: ${x.d}`)}">${e(x.n)}</button>`; }).join('')}</div>`;
  }
  const tmPermUser = (email) => { const P = tmPermsNow(); return P ? P.users.find((x) => x.e === String(email || '').toLowerCase()) || null : null; };
  /** A field partner's row (in the team): the features icon beside Remove ('' without the sheet's perms, v2.43.8). */
  function tmFeatBtn(m) {
    const u = tmPermUser(m.email); if (!u) return '';
    const open = tmFeatOpen.has(u.e), who = m.name || m.email;
    return `<button class="iconbtn tmfeat" type="button" data-feat="${tmEsc(u.e)}" aria-expanded="${open}" aria-label="${tmEsc(`Features of ${who}`)}" title="${tmEsc(`Features of ${who}`)}"><svg aria-hidden="true"><use href="#i-feat"/></svg></button>`;
  }
  /** Their chips under the row, when opened. */
  function tmFeatPanel(m) {
    const P = tmPermsNow(), u = tmPermUser(m.email); if (!P || !u || !tmFeatOpen.has(u.e)) return '';
    return `<div class="tmfeatbox" data-e="${tmEsc(u.e)}">${tmPermChips(u, P)}<p class="hint">${tmEsc(u.locked ? 'Set by your admin: ask your admin to change it.' : tmPermInfo(P))}</p></div>`;
  }
  function renderTmPerms() {
    const t = tmSnap(), P = tmPermsNow(), box = $('tmPermBox');
    const me = tmEmail(), inTeam = new Set(((t && t.members) || []).filter((m) => m.status === 'in').map((m) => String(m.email).toLowerCase()));
    const L = P ? P.users.filter((u) => u.e !== me && !inTeam.has(u.e)) : [];
    box.hidden = !L.length; if (!L.length) return;
    const e = tmEsc;
    $('tmPermInfo').textContent = tmPermInfo(P);
    $('tmPermList').innerHTML = L.map((u) => `<div class="permu" role="listitem" data-e="${e(u.e)}"><div class="permh"><b>${e(u.n || u.e)}</b><small>${e([u.role, u.n ? u.e : '', u.locked ? 'set by your admin' : u.by && u.by !== me ? `set by ${u.by}` : ''].filter(Boolean).join(' · '))}</small></div>${tmPermChips(u, P)}</div>`).join('');
  }
  /** A chip tapped (My team's features, or a field partner's panel): the user's whole row written (what the chips show), this one turned. */
  function tmPermTap(ev) {
    const b = ev.target.closest('[data-tpf]'); if (!b || b.disabled) return false;
    const card = b.closest('[data-e]'), P = tmPermsNow(), u = card && tmPermUser(card.dataset.e); if (!u || !P) return true;
    const on = tmPermOn(P), f = {}; PERM_SET.filter(permShown).forEach((x) => { f[x.k] = typeof u.f[x.k] === 'boolean' ? u.f[x.k] : on ? !!x.on : true; });
    f[b.dataset.tpf] = !f[b.dataset.tpf];
    tmDo('Saving…', async () => { await tmPost('teamPermSet', { who: u.e, f }); LOG.info('team.perm.set', { k: b.dataset.tpf, on: f[b.dataset.tpf], switch: on }); });
    return true;
  }
  $('tmPermList').addEventListener('click', tmPermTap);
  $('tmMemList').addEventListener('click', (ev) => { // (beta 7.26, team and QR) a field partner's features: the icon opens or closes their chips
    if (tmPermTap(ev)) return;
    const b = ev.target.closest('[data-feat]'); if (!b) return;
    const k = b.dataset.feat; if (tmFeatOpen.has(k)) tmFeatOpen.delete(k); else tmFeatOpen.add(k);
    renderTeam();
    const nb = $('tmMemList').querySelector(`[data-feat="${CSS.escape(k)}"]`); if (nb) nb.focus({ preventScroll: true });
  });
  /* ================= (beta 7.27, team roles) =================
     The owner (2 Dec, two phones on beta 7.26): "It works but the field operator can change its role. it should not be.. Allow the
     coordinator to be the only one to change its teammates role from field to coordinator. allow refresh under team or a refresh on the
     upper right button to do this as well. Issue: Updating the field partner to access drawing as well does not work.. under field partner
     role: add if what it can access on the features."
     - A field partner in a coordinator's team: My role shown, not changed (their coordinator sets it).
     - My field partners: Make coordinator (asked first): the teammate a coordinator of the company at once, with their own team (sheet script
       v2.43.9, teamPromote; with an older script: said, nothing done).
     - The Team screen's header: an icon (the same as Sync at its foot; not shown since beta 7.80: the sheet read, the team, roles and features).
     - Drawing editing turned on that did not reach the partner: the phone kept its last read of the sheet for 10 minutes (opening the app,
       Settings, Projects) and only Settings → Team → Refresh read it again; and an export whose task never ended could keep the features of
       its start. Now a team user's phone reads again after a minute (and when it comes back to the front), the Team screen reads when opened,
       and an export's hold ends after 3 minutes. No feature needs another (the Drawing opens with any; its Edit needs Drawing editing, its
       Export plan Plan drawing), and Your features says so.
     - A field partner's Settings → Team: Your features (each feature allowed or not, and who set it). */
  /** Whether version a ("2.43.8") is older than b. */
  const verLess = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const p = x[i] || 0, q = y[i] || 0; if (p !== q) return p < q; } return false; };
  /** The team this field partner is in (an approved coordinator's, status in), or null (not a field partner, or not in a team). */
  function tmFpIn() {
    if (!tmVerified() || tmRole() !== 'Field Partner') return null;
    const t = tmSnap(); return ((t && t.myTeams) || []).find((x) => x.status === 'in' && x.approved) || null;
  }
  /** A field partner's Settings → Team → Your features: each feature, allowed or not, and where it is set. */
  function renderMyFeat() {
    const box = $('tmMyFeat'); if (!box) return;
    const show = tmVerified() && tmRole() === 'Field Partner'; box.hidden = !show; if (!show) return;
    const st = permState(), row = (st && st.row) || {}, e = tmEsc;
    const who = st.why === 'team' ? 'your coordinator' : st.why === 'sheet' ? 'your coordinator or your admin (the online sheet)' : st.why === 'list' ? 'your admin' : '';
    const noTpl = !(S.dxfSeed || tplTestFor('geo'));
    $('tmMyFeatInfo').textContent = !st.on ? 'Every feature is allowed: nobody has limited yours.' : `Set by ${who}. A change reaches this ${DEV} at its next sync (Sync, opening the app, or Refresh here).`;
    $('tmMyFeatList').innerHTML = PERM_F.filter((f) => !f.gone).map((f) => {
      const ok = permOk(f.k), set = typeof row[f.k] === 'boolean';
      const note = f.always ? 'always' : !st.on ? 'allowed' : set ? (ok ? 'allowed' : 'not allowed') : ok ? 'allowed (not set)' : 'not allowed (not set)';
      const extra = f.k === 'edit' && ok && noTpl ? ` · the Drawing’s Edit needs the company plan template on this ${DEV} (it comes by itself once your admin publishes it; Sync)` : f.k === 'edit' && ok ? ' · Edit on the Drawing' : f.k === 'plan' && ok ? ' · the plan’s files (Export plan on the Drawing)' : '';
      return `<div class="tmrow myfeat${ok ? '' : ' no'}" role="listitem"><span class="t"><b>${ok ? '✓' : '🔒'} ${e(f.n)}</b><small>${e(note + extra)}</small></span></div>`;
    }).join('');
  }
  /** Settings → Team → My field partners → Make coordinator (an approved coordinator): asked first; sheet script v2.43.9. */
  $('tmMemList').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-promote]'); if (!b) return;
    const m = (((tmSnap() || {}).members) || []).find((x) => x.email === b.dataset.promote), who = (m && m.name) || b.dataset.promote;
    guard(async () => {
      const sv = (S.cloud && S.cloud.src === sheetUrl() && S.cloud.sv) || '', old = /^\d+(\.\d+)*$/.test(sv) && verLess(sv, '2.43.9'); // (the script's version, as the sheet says it at each read)
      if (old) { await ask('The online sheet needs an update', `Your company’s online sheet runs script v${sv}. Making a teammate a coordinator needs v2.43.9: ask your admin to install it (README: Team roles). Nothing was changed.`, [{ label: 'OK', value: true, primary: true }]); LOG.info('team.promote.old', { sv }); return; }
      if (!(await ask(`Make ${who} a coordinator?`, `${who} becomes a coordinator of ${S.keyCompany || 'your company'} at once, with their own team, and leaves yours. Their phone follows at its next sync. Your admin can change it back.`, [{ label: 'Cancel', value: false }, { label: 'Make coordinator', value: true, primary: true }]))) return;
      await tmDo('Saving…', async () => { await tmPost('teamPromote', { who: b.dataset.promote }); LOG.info('team.promote', {}); toast(`${who} is a coordinator now.`, 4000); });
    }, 'Not changed');
  });
  /** The Team screen's header: its icon does what its Sync button does ((beta 7.80) not shown any more). */
  $('tmRefreshTop').addEventListener('click', () => $('tmRefresh').click());
  /** A team user's phone coming back to the front: the sheet read again when it is more than a minute old (its features, its role). */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine !== false && tmUserNow()) Promise.resolve(cloudSync(false)).catch(() => {}); });
  /** A coordinator's own Field partner link: who joins with it is a field partner in this coordinator's team at once (sheet v2.43.8). */
  $('tmInviteFp').addEventListener('click', () => guard(async () => {
    if (!tmVerified() || tmRole() !== 'Coordinator' || !sheetUrl()) return;
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return; }
    qrBegin(`Field partner link · ${S.keyCompany || ''}`);
    let j = null;
    try { j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'makeInvite', ckey: S.companyKey || '', by: tmEmail(), role: 'fp', email: tmEmail(), tok: S.teamMe.tok }) }); } catch (e) { j = { error: e.message || String(e) }; }
    if (!j || !j.ok || !/^[A-Za-z0-9]{8,24}$/.test(String(j.code || ''))) { qrEnd(); throw new Error(j && j.error === 'role' ? 'only an approved coordinator can make it' : (j && j.error) || 'no answer from the online sheet'); }
    LOG.info('team.link.fp', { role: j.role || '' });
    await showTeamQr(undefined, [S.keyCompany], j.code, '', null, j.inv === 1, j.role === 'fp' ? 'fp' : '', true);
  }, 'No link made'));
  /** The team as the online sheet has it for this phone, and the company's mailbox when this phone may use it. */
  async function tmLoad() {
    if (!tmOn() || navigator.onLine === false) return null;
    const j = await tmPost('team', {});
    S.teamSnap = { me: j.me || null, coordinators: j.coordinators || [], myTeams: j.myTeams || [], members: j.members || [], asking: j.asking || [], mailboxSet: !!j.mailboxSet, scriptLink: j.scriptLink || '', src: sheetUrl(), e: tmEmail(), at: new Date().toISOString(),
      ...(j.main ? { main: s100(j.main, 120) } : {}), ...(j.perms && Array.isArray(j.perms.users) ? { perms: { on: typeof j.perms.on === 'boolean' ? j.perms.on : null, cap: permRowClean(j.perms.cap) || {}, users: j.perms.users.slice(0, 300).map((u) => ({ e: s100(u.e, 120).toLowerCase(), n: s100(u.n, 80), role: s100(u.role, 20), f: permRowClean(u.f) || {}, by: s100(u.by, 120), locked: !!u.locked })).filter((u) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(u.e)) } } : {}) }; // (beta 7.24, team setup) the main coordinator; a coordinator's company users and their features
    if (j.verified === false && S.teamMe) S.teamMe = null; // the sheet no longer knows this phone's confirmation
    const m = j.mailbox;
    if (m && m.url && m.key) S.mbx = { url: m.url, key: m.key, account: m.account || '', setBy: m.setBy || '', checked: (S.mbx && S.mbx.url === m.url && S.mbx.checked) || m.checked || '', src: sheetUrl() };
    else if (S.mbx && S.mbx.src === sheetUrl()) S.mbx = null; // out of the team, or the mailbox was removed: no address or key kept
    persist(); LOG.info('team.load', { role: (j.me && j.me.role) || '', mbx: !!S.mbx, verified: !!j.verified });
    permAfter(); // ((beta 7.26, team and QR) a team user follows their coordinator with the admin's switch off: the locks shown anew)
    return S.teamSnap;
  }
  function renderTeamRow() { // Settings → Team (and beta 3.4: Settings → Field work → Team Mailbox)
    $('goTeam').hidden = !tmOn(); $('goMbx').hidden = !tmOn();
    if (!tmOn()) return;
    $('mbxRowSub').textContent = mbxStateLine();
    const t = tmSnap(), role = tmRole();
    let sub = 'Coordinator or field partner, and your teams';
    if (t && t.me) {
      if (role === 'Coordinator') {
        const n = (t.members || []).filter((m) => m.status === 'in').length, ask = (t.members || []).filter((m) => m.status === 'asked').length;
        sub = `Coordinator · ${n} field partner${n === 1 ? '' : 's'}${ask ? ` · ${ask} asking to join` : ''} · ${S.mbx ? 'mailbox ready' : 'no mailbox yet'}`;
      } else if (role === 'Field Partner') {
        const ins = (t.myTeams || []).filter((x) => x.status === 'in');
        sub = `Field Partner · ${ins.length ? ins.map((x) => `${x.name || x.coordinator}’s team`).join(', ') : 'not in a team yet'}`;
      } else sub = 'Work on my own';
    }
    if (!tmVerified() && S.joinRole) sub = `Confirm your email to join as ${S.joinRole.role === 'fp' || S.joinRole.pick === 'Field Partner' ? 'a field partner' : 'a coordinator'}`; // (beta 7.24, team setup) the link's role, set at the confirmation
    $('teamSub').textContent = sub;
  }
  function renderTeam() {
    renderTeamRow();
    const t = tmSnap(), em = tmEmail(), ver = tmVerified(), role = tmRole();
    $('tmMailState').textContent = !em ? 'No email in Your details yet' : ver ? `Confirmed: ${em}` : em;
    $('tmCodeRow').hidden = ver || !em; $('tmVerifyRow').hidden = ver || !em || !tmCodeSent;
    $('tmSend').textContent = tmCodeSent ? 'Send a new code' : 'Send me a code';
    $('tmMailInfo').textContent = ver ? 'Projects for you are sent to this email.' : !em ? 'Add your email in Your details first (Settings → your name).' : tmCodeSent ? `Type the 6-digit code emailed to ${em}. It works for 10 minutes.${joinRoleNote()}` : `Projects are sent to this email, so it is confirmed once with a code.${joinRoleNote()}`; // ((beta 7.24, team setup) + the link's role)
    const ask = (t && t.me && t.me.ask) || ''; // beta 3.3 (QA-08): Coordinator asked for (waiting for approval) or declined
    const fpIn = tmFpIn(); // (beta 7.27, team roles) a field partner in a coordinator's team: their coordinator sets the role
    $('tmRole').querySelectorAll('.chip').forEach((b) => { b.setAttribute('aria-pressed', String(!!t && !!t.me && b.dataset.v === (ask ? 'Coordinator' : role))); b.classList.toggle('wait', !!ask && b.dataset.v === 'Coordinator'); b.disabled = !ver; if (fpIn) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }); // ((beta 7.27) shown, not changed: a tap says who sets it)
    $('tmRole').classList.toggle('locked', !!fpIn);
    $('tmRoleInfo').textContent = !ver ? 'Confirm your email first.' : fpIn ? `Your coordinator sets your role: you are a field partner in ${fpIn.name || fpIn.coordinator}\u2019s team. Only your coordinator can make you a coordinator.` : ask === 'asked' ? 'Coordinator: asked for. Your admin, or an approved coordinator of your company, approves it. Until then you work on your own: no team and no mailbox.'
      : ask === 'declined' ? 'Your request to be a coordinator was declined. Ask your admin, or pick another role.' : role === 'Coordinator' ? 'You make projects and send them to your field partners, and accept their surveys.' : role === 'Field Partner' ? 'You get projects from your coordinators and send your surveys back to them.' : 'You make and share your own projects, as before.';
    renderMyFeat(); // (beta 7.27, team roles) a field partner: Your features
    $('tmFp').hidden = !(ver && role === 'Field Partner');
    if (!$('tmFp').hidden) {
      const mine = {}; ((t && t.myTeams) || []).forEach((x) => { mine[x.coordinator] = x.status; });
      const list = ((t && t.coordinators) || []).filter((c) => c.email !== em);
      $('tmCoList').innerHTML = list.length ? list.map((c) => { const st = mine[c.email] || ''; return `<div class="tmrow"><span class="t"><b>${tmEsc(c.name || c.email)}</b><small>${tmEsc([c.regions, c.email].filter(Boolean).join(' · '))}</small></span><span class="b">${st ? `<span class="tmst">${TM_ST[st] || tmEsc(st)}</span>` : ''}${st === 'in' || st === 'asked' ? `<button class="btn sm" type="button" data-leave="${tmEsc(c.email)}">${st === 'asked' ? 'Cancel' : 'Leave'}</button>` : `<button class="btn sm primary" type="button" data-join="${tmEsc(c.email)}">Ask to join</button>`}</span></div>`; }).join('') : '<p class="hint" style="padding:8px 10px">No coordinator in your company yet.</p>';
    }
    $('tmCo').hidden = !(ver && role === 'Coordinator');
    renderTmPerms(); // (beta 7.24, team setup) the coordinator's features of their company's users
    { const A = (ver && role === 'Coordinator' && t && t.asking) || []; $('tmAskBox').hidden = !A.length; // beta 3.3 (QA-08): who asks to be a coordinator
      $('tmAskList').innerHTML = A.map((m) => `<div class="tmrow"><span class="t"><b>${tmEsc(m.name || m.email)}</b><small>${tmEsc([m.regions, m.email].filter(Boolean).join(' · '))}</small></span><span class="b"><button class="btn sm primary" type="button" data-appr="${tmEsc(m.email)}">Approve</button><button class="btn sm" type="button" data-decl="${tmEsc(m.email)}">Decline</button></span></div>`).join(''); }
    if (!$('tmCo').hidden) {
      const ms = ((t && t.members) || []).filter((m) => m.status === 'asked' || m.status === 'in');
      $('tmMemList').innerHTML = ms.length ? ms.map((m) => `<div class="tmrow${m.status === 'in' ? ' in' : ''}"><span class="t"><b>${tmEsc(m.name || m.email)}</b><small>${tmEsc([m.regions, m.email].filter(Boolean).join(' · '))}</small>${m.status === 'in' ? '<span class="tmst">In your team</span>' : ''}</span><span class="b">${m.status === 'asked' ? `<button class="btn sm" type="button" data-decline="${tmEsc(m.email)}">Decline</button><button class="btn sm primary" type="button" data-accept="${tmEsc(m.email)}">Accept</button>` : `${tmFeatBtn(m)}<button class="btn sm" type="button" data-promote="${tmEsc(m.email)}">Make coordinator</button><button class="btn sm" type="button" data-remove="${tmEsc(m.email)}">Remove</button>`}</span></div>${m.status === 'in' ? tmFeatPanel(m) : ''}`).join('') : '<p class="hint" style="padding:8px 10px">No field partner yet. They ask to join from their phones (Settings → Team → Field Partner).</p>';
    }
    renderMbxSet();
    $('tmErr').hidden = true;
  }
  /** beta 3.4: the company mailbox has its own page (Settings → Field work → Team Mailbox); Team keeps a line pointing there. */
  function mbxStateLine() {
    const t = tmSnap(), setBy = S.mbx && S.mbx.setBy ? ((((t && t.coordinators) || []).find((c) => c.email === String(S.mbx.setBy).toLowerCase()) || {}).name || S.mbx.setBy) : ''; // the sheet keeps the email
    return S.mbx ? `Ready${setBy ? ` · set up by ${setBy}` : ''}` : t && t.mailboxSet ? 'Set up for your company' : 'Not set up yet';
  }
  function renderMbxSet() {
    const t = tmSnap(), ver = tmVerified(), co = ver && tmRole() === 'Coordinator';
    $('tmMbxPtrState').textContent = `${mbxStateLine()}.`;
    $('tmMbxState').textContent = mbxStateLine();
    $('tmMbxInfo').textContent = S.mbx ? `${S.mbx.checked ? `Last checked ${tmWhen(S.mbx.checked)}. ` : ''}Sending goes straight to Google; downloads come through the mailbox.`
      : co ? 'One coordinator sets it up once for the whole company, on a computer (about 10 minutes).'
        : t && t.mailboxSet ? `Your ${DEV} gets it once a coordinator accepts you into a team.` : `A coordinator of your company sets it up once. Nothing to do on your ${DEV}.`;
    $('tmMbxSetup').hidden = !co; $('tmMbxSetup').textContent = S.mbx ? 'Set up again' : 'Set up the mailbox';
    $('tmMbxCheck').hidden = !(S.mbx && ver); $('tmMbxRekey').hidden = !(S.mbx && co);
    $('mbxSetErr').hidden = true;
    if (tmOn()) $('mbxRowSub').textContent = mbxStateLine();
  }
  function tmFail(e) { const el = $('mbxSetSheet').hidden ? $('tmErr') : $('mbxSetErr'); el.textContent = `Not done: ${e.message || e}.`; el.hidden = false; LOG.warn('team.fail', { code: e.code || '', msg: String(e.message || e).slice(0, 120) }); }
  async function tmDo(label, fn) {
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return; }
    busy(label);
    try { await fn(); await tmLoad(); renderTeam(); } catch (e) { tmFail(e); } finally { busy(false); }
  }
  $('goTeam').addEventListener('click', () => {
    openSheet('teamSheet'); renderTeam();
    if (navigator.onLine !== false) Promise.resolve(cloudSync(false)).catch(() => {}).then(() => tmLoad()).then(renderTeam, (e) => { tmFail(e); }); // ((beta 7.27, team roles) this phone's features read too)
  });
  const openMbxSet = () => { // beta 3.4: Settings → Field work → Team Mailbox
    openSheet('mbxSetSheet'); renderTeam();
    if (navigator.onLine !== false && tmOn()) tmLoad().then(renderTeam, (e) => { tmFail(e); });
  };
  $('goMbx').addEventListener('click', openMbxSet);
  $('tmGoMbx').addEventListener('click', openMbxSet);
  $('mbxSetRefresh').addEventListener('click', () => tmDo('Reading the mailbox…', async () => {}));
  $('settingsBtn').addEventListener('click', () => {
    renderTeamRow();
    const t = tmSnap();
    if (tmOn() && navigator.onLine !== false && (!t || Date.now() - Date.parse(t.at) > 10 * 60000)) tmLoad().then(renderTeamRow, () => {});
  });
  $('tmRefresh').addEventListener('click', () => tmDo('Reading your team…', async () => { await Promise.resolve(cloudSync(true)).catch(() => {}); })); // ((beta 7.26, team and QR) and this phone's features: what a coordinator set reaches it now)
  $('tmSend').addEventListener('click', () => tmDo('Sending the code…', async () => {
    const j = await tmPost('teamCode', {});
    tmCodeSent = true; toast(j.sent === false ? 'The sheet did not send a code: check your email in Your details.' : `Code sent to ${tmEmail()}. Check your email (and spam).`, 5000);
  }));
  $('tmVerify').addEventListener('click', () => tmDo('Checking the code…', async () => {
    const code = /** @type {HTMLInputElement} */ ($('tmCode')).value.replace(/\D/g, '');
    if (code.length !== 6) throw new Error('type the 6 digits from the email');
    try { const j = await tmPost('teamVerify', { code, ...joinBody() }); S.teamMe = { e: tmEmail(), tok: j.tok, src: sheetUrl(), at: new Date().toISOString() }; tmCodeSent = false; joinDone(j); persist(); toast('Email confirmed.'); } // ((beta 7.24, team setup) + the link's role)
    catch (e) { if (e.code === 'code' && e.left != null) e.message = `wrong code (${e.left} tr${e.left === 1 ? 'y' : 'ies'} left)`; throw e; }
    finally { /** @type {HTMLInputElement} */ ($('tmCode')).value = ''; }
  }));
  $('tmRole').addEventListener('click', (ev) => {
    const b0 = ev.target.closest('.chip'); if (b0 && tmFpIn()) { toast('Your coordinator sets your role.', 3500); return; } // (beta 7.27, team roles)
    const b = ev.target.closest('.chip'); if (!b || b.disabled) return;
    const want = b.dataset.v, t = tmSnap();
    if (t && t.me && (t.me.ask ? 'Coordinator' : t.me.role) === want) return; // (beta 3.3: a coordinator asked for may go back to another role)
    guard(async () => {
      if (t && t.me && t.me.role === 'Coordinator' && (t.members || []).some((m) => m.status === 'in')
        && !(await ask('Stop being a coordinator?', 'Your field partners stay listed in your team, but you no longer send or accept their work. Another coordinator of your company can take it over.', [{ label: 'Cancel', value: false }, { label: 'Change my role', value: true, primary: true }]))) return;
      await tmDo('Saving your role…', () => tmPost('teamRole', { name: (S.user && S.user.name) || '', role: want, regions: myRegions().join(','), ...(S.joinRole && S.joinRole.role === 'coord' ? { inv: S.joinRole.code } : {}) })); // ((beta 7.24, team setup) a Coordinator link: approved at once)
    }, 'Role not saved');
  });
  $('tmAskList').addEventListener('click', (ev) => { // beta 3.3 (QA-08): an approved coordinator approves or declines
    const a = ev.target.closest('[data-appr]'), d = ev.target.closest('[data-decl]');
    if (a) tmDo('Approving…', async () => { await tmPost('teamApprove', { who: a.dataset.appr, approve: true }); toast(`${tmNameOf(a.dataset.appr)} is a coordinator now.`, 4000); });
    else if (d) guard(async () => { if (await ask('Decline?', `${tmNameOf(d.dataset.decl)} will not be a coordinator; your admin can still approve it in the online sheet.`, [{ label: 'Cancel', value: false }, { label: 'Decline', value: true, primary: true }])) await tmDo('Declining…', () => tmPost('teamApprove', { who: d.dataset.decl, approve: false })); }, 'Not declined');
  });
  /* ================= (beta 7.85, settings parts 3 and 4) the vendors run their own company; an admin confirms once on each phone =================
     The owner, 29 Dec 2026 ("i want all changes from the new settings prompt be done"). All of it only with the online sheet's script v2.43.13 or later (sheetV13): with an older one every page works as before, and admins read one line that says to update it.
     Two kinds of user: the ADMINS (the network owner's; the sheet's tab Admin users) and the VENDORS, each apart. A vendor's first person is its coordinator, with an admin's rights for that vendor only. Every link works 30 minutes, by the sheet's clock.
     - admPass: this phone's own pass (S.admPass: the 6 digits by email, once on each phone); sent only in the body of a request (post13), never in a web address, a backup, a share, a move or the log.
     - pgInvite: one Invite page, what it offers by who you are; Just joined with Undo (admins); the open links.
     - joining: join13 (as what, whom, until when), the details, then the 6 digits: the company key and the role together (joinStart, joinDone). S.join13: a join under way.
     - pgTeam: a coordinator's one page. pgCo: the company's logo and plan style. set13: the shorter Settings. */
  const svNum = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v || '')); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +m[3] : 0; };
  function svAt() { return svNum(S.cloud && S.cloud.src === sheetUrl() && S.cloud.sv); }
  /** The one place that decides which way the app works: the online sheet's script knows roles, passes and rules (v2.43.13). */
  function sheetV13() { return svAt() >= 2043013; }
  let clk13 = 0; // the sheet's clock less this phone's (ms), from its last answer
  const clkNote = (j) => { const t = j && Date.parse(j.now); if (t) clk13 = t - Date.now(); }, now13 = () => Date.now() + clk13;
  function admPass() { const P = S.admPass; return P && P.pass && !P.out && P.src === sheetUrl() && P.e === String((S.user && S.user.email) || '').trim().toLowerCase() ? P : null; }
  /** This phone's user may be an admin: the admins' own company (they confirm their email the first time). */
  const admMaybe = () => sheetV13() && !!S.user && (!!admPass() || staffPhone());
  const coord13 = () => sheetV13() && tmVerified() && tmRole() === 'Coordinator';
  const role13 = () => (admMaybe() ? 'admin' : coord13() ? 'coord' : 'user');
  /** A request to the sheet as who this phone is: an admin's pass, a coordinator's key and confirmed email. o.as: 'admin' | 'coord' | '' (neither). */
  async function post13(body, o) {
    const as = o && 'as' in o ? o.as : admPass() ? 'admin' : 'coord', P = admPass(), who = as === 'admin' && P ? { aem: P.e, pass: P.pass } : as === 'coord' ? { ckey: S.companyKey || '', email: tmEmail(), tok: tmVerified() ? S.teamMe.tok : '', tv: 4 } : {};
    const j = await cloudRequest({ url: (o && o.url) || sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...who, ...body }) }); clkNote(j);
    if (j && j.error === 'pass') { admOut(j.why); const e = new Error(admOutSay(j.why)); e.code = 'pass'; throw e; } return j || { ok: false, error: 'no answer' };
  }
  const ownerName = () => pol().owner || (S.cloud && S.cloud.admins && S.cloud.admins[0]) || 'your company';
  const admOutSay = (why) => (why === 'gone' ? `You\u2019re no longer an admin of ${ownerName()}.` : 'This phone was signed out as an admin. Confirm your email again to go on.');
  /** The sheet no longer takes this phone's pass: Admin closes. The projects stay. */
  function admOut(why) {
    if (!S.admPass || S.admPass.out) return; S.admPass = { src: S.admPass.src, e: S.admPass.e, out: why === 'gone' ? 'gone' : 'out', at: new Date().toISOString() }; if (why === 'gone' && S.adminMe) S.adminMe = { ...S.adminMe, gone: true }; persist(); LOG.info('admin.pass.out', { why });
    try { if (typeof admClose13 === 'function') admClose13(); } catch (e) { /* not open */ } keysGone13(); persist(); /* (gap 3) */ toast(admOutSay(why), 7000); set13Show(); permAfter();
  }
  const devName = () => (NATIVE ? 'Android app' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android phone' : 'Computer');
  /** The 6 digits typed (later: a Later button): the digits, 'later', or null. */
  const digits13 = (email, later) => askPin('The 6 digits we sent to your email', `${email}. Look in Spam too. They work for 10 minutes.`, { placeholder: '6 digits', plain: true, later });
  const digitsSay = (r) => `Wrong digits${r && Number.isFinite(r.left) ? `: ${r.left} ${r.left === 1 ? 'try' : 'tries'} left` : ''}`;
  /** 3.0: an admin confirms their email once on this phone: true when this phone has its pass. */
  async function admEnsure(made) { // (made: the phone that has just made the list)
    if (admPass()) return true; const e = tmEmail(), src = S.team && S.team.src; if (!e) { toast('Enter your email first: Settings \u203a Me', 4000); return false; } if (!navigator.onLine) { toast('Connect to the internet first: your email is confirmed once on this phone.', 5000); return false; }
    const post = (b) => post13({ ...b, key: (src && src.key) || '', ckey: S.companyKey || '', email: e, v: APP_VER }, { as: '' }), say = (t) => ask('Not confirmed', t, [{ label: 'OK', value: true, primary: true }]).then(() => false); let j; busy('Sending a code to your email\u2026');
    try { j = await post({ action: 'adminCode' }); } catch (x) { return say(`Your company\u2019s online sheet isn\u2019t answering right now. Try again later.`); } finally { busy(false); }
    if (!j.ok) return say(j.error === 'wait' ? 'Several codes were asked for in the last minutes. Wait 10 minutes, then try again.' : j.error === 'mail' ? 'The code can\u2019t be emailed today: the online sheet\u2019s emails for today are used up.' : `The online sheet refused: ${s100(j.error, 200)}.`);
    if (!j.sent) return say(`${e} isn\u2019t in the Admin users tab of the online sheet. ${made ? 'Add your row there, then tap Save again.' : `Ask an admin of ${ownerName()} to add your row there.`}`);
    for (;;) {
      const d = await digits13(e); if (d == null) return false; let r; busy('Checking\u2026'); try { r = await post({ action: 'adminPass', code: String(d).replace(/\D/g, ''), device: devName(), ...(await admPub13()) }); } catch (x) { toast('The online sheet isn\u2019t answering right now. Try again.', 5000); continue; } finally { busy(false); }
      if (r.ok && r.pass) { admIn(e, r); toast(`Confirmed: ${r.user && r.user.n ? r.user.n : e}, admin of ${ownerName()}`, 4000); return true; } if (r.error === 'expired' || r.left === 0) return say('That code has expired or was tried too often. Tap again for a new one.'); toast(digitsSay(r), 3500);
    }
  }
  /** This phone's pass kept (r: the sheet's answer: pass, phone, user). */
  function admIn(e, r) { delete S.made13; if (!keyMode() && r.ckey && normKey(r.ckey).length >= 8 && r.company) { const k = normKey(r.ckey); S.companyKey = k.length === 12 ? k.match(/.{4}/g).join('-') : k; S.keyCompany = s100(r.company); if (S.user) S.user = { ...S.user, company: S.keyCompany }; } S.admPass = { src: sheetUrl(), e, pass: String(r.pass).slice(0, 120), phone: s100(r.phone, 60), n: s100(r.user && r.user.n, 80), at: new Date().toISOString() }; if (r.user) S.adminMe = { e, tok: '', src: sheetUrl(), at: new Date().toISOString(), ...adminRow(r.user) }; persist(); LOG.info('admin.pass.ok', {}); set13Show(); permAfter(); cloudSync(true); }
  /** (4.6) this phone's approval key: its public half, sent with the pass. */
  async function admPub13() { try { return { pub: await apprKeyPub() }; } catch (e) { return {}; } }

  /* ---- 3.1 Invite ---- */
  const KIND13 = { vendor: ['One vendor', 'coordinator'], vendors: ['All vendors', 'coordinator'], admin: ['An admin', 'admin'], fp: ['A field partner', 'field partner'], coord: ['Another coordinator', 'coordinator'] };
  let i13 = { kind: '', co: '', adm: '' }, i13D = { cos: null, admins: null, phones: null, joined: null, invites: null }, qr13T = 0;
  /** A time by the sheet's clock: "2:44 PM", with the date when it is not today. */
  const time13 = (iso) => { const t = new Date(Date.parse(iso) - clk13), d = new Date(); return `${t.toDateString() === d.toDateString() ? '' : `${t.toLocaleDateString([], { day: 'numeric', month: 'short' })}, `}${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; };
  const left13 = (iso) => Math.max(0, Date.parse(iso) - now13()), mins13 = (iso) => { const m = Math.ceil(left13(iso) / 60000); return m <= 1 ? 'Less than a minute left' : `${m} minutes left`; };
  const chip13 = (box, v, label, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = v; b.textContent = label; b.setAttribute('aria-pressed', String(!!on)); box.appendChild(b); return b; };
  async function openInvite13(kind) { if (role13() === 'admin' && !(await admEnsure())) return; if (role13() === 'user') return; i13 = { kind: kind || '', co: '', adm: '' }; i13Render(); openSheet('pgInvite'); await i13Load(); }
  async function i13Load() {
    if (!navigator.onLine) { i13Render(); return; } const adm = !!admPass(), get = (b) => post13(b).catch((e) => (e.code === 'pass' ? Promise.reject(e) : null));
    try { const [iv, co, ph, jj] = await Promise.all([get({ action: 'listInvites' }), adm ? get({ action: 'teamCoords', tv: 4 }) : null, adm ? get({ action: 'adminPhones' }) : null, adm ? get({ action: 'justJoined' }) : null]);
      if (iv && iv.ok) i13D.invites = (iv.invites || []).slice(0, 200); if (co && co.ok) i13D.cos = (co.cos || []).slice(0, 300); if (ph && ph.ok) { i13D.admins = ph.admins || []; i13D.phones = ph.phones || []; } if (jj && jj.ok) i13D.joined = (jj.joined || []).slice(0, 50); }
    catch (e) { return; } i13Render(); set13Rows();
  }
  /** The vendors that can be invited, with their coordinator's name ('': none). */
  const vendors13 = () => { const L = i13D.cos ? i13D.cos.map((c) => { const u = (c.users || []).filter((x) => x.role === 'Coordinator'), m = u.find((x) => x.email === c.coord) || u[0]; return { n: s100(c.company), coord: m ? s100(m.name || m.email, 80) : '' }; }) : vendorCos().map((n) => ({ n, coord: '' })); const A = adminCoSet(); return L.filter((x) => x.n && !A.has(normCo(x.n))).sort((a, b) => a.n.localeCompare(b.n)); };
  /** The admins of the sheet's tab who are not on a phone yet. */
  const admins13 = () => { const on = new Set((i13D.phones || []).filter((p) => p.active).map((p) => p.email)); return (i13D.admins || []).filter((u) => u.e && !on.has(u.e)).map((u) => ({ e: s100(u.e, 120), n: s100(u.n, 80) || s100(u.e, 120) })); };
  function i13Render() {
    const adm = role13() === 'admin', kinds = adm ? ['vendor', 'vendors', 'admin'] : ['fp', 'coord'], K = $('i13Kind'); K.textContent = ''; kinds.forEach((k) => chip13(K, k, KIND13[k][0], i13.kind === k));
    $('i13CoBox').hidden = i13.kind !== 'vendor'; $('i13AdmBox').hidden = i13.kind !== 'admin'; const C1 = $('i13Cos'); C1.textContent = ''; if (i13.kind === 'vendor') { vendors13().forEach((v) => chip13(C1, `v:${v.n}`, v.n, i13.co === v.n)); chip13(C1, '+', '+ New vendor'); }
    const A = $('i13Adms'); A.textContent = ''; if (i13.kind === 'admin') { const L = admins13(); L.forEach((u) => chip13(A, u.e, u.n, i13.adm === u.e)); if (!L.length) { const p = document.createElement('span'); p.className = 'hint'; p.textContent = 'Everyone in the tab is on a phone already.'; A.appendChild(p); } }
    const v = i13.kind === 'vendor' && vendors13().find((x) => x.n === i13.co), co = keyMode() ? S.keyCompany : (S.user && S.user.company) || '', me = (S.user && S.user.name) || '';
    $('i13Say').textContent = !i13.kind ? 'Every link works 30 minutes.' : i13.kind === 'vendor' ? (!v ? 'Choose the vendor. The first person who joins is its coordinator.' : v.coord ? `${v.n} has a coordinator, ${v.coord}. This adds another.` : `Who joins is ${v.n}\u2019s coordinator. The link is for one person.`)
      : i13.kind === 'vendors' ? 'Send one link to all of them. Each types their company\u2019s name and becomes its coordinator. A vendor that has a coordinator is told whom to ask.' : i13.kind === 'admin' ? 'The link works only for that person\u2019s email.' : i13.kind === 'fp' ? `Who joins is a field partner of ${co}, in your team. The link can be used by several people.` : `Who joins is a coordinator of ${co}, like you. The link is for one person.`; void me;
    $('i13Make').disabled = !i13.kind || (i13.kind === 'vendor' && !i13.co) || (i13.kind === 'admin' && !i13.adm);
    const J = $('i13Joined'); J.textContent = ''; $('i13JoinBox').hidden = !adm; if (adm) { const L = i13D.joined || []; L.forEach((x) => { const d = document.createElement('div'), t = document.createElement('span'); d.className = `invrow${x.undone ? ' done' : ''}`; t.textContent = `${s100(x.name, 80) || s100(x.email, 120)} \u00b7 ${s100(x.company)} \u00b7 ${agoText(x.at)}${x.undone ? ' \u00b7 undone' : ''}`; d.appendChild(t); if (!x.undone) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.undo = s100(x.id, 40); b.textContent = 'Undo'; d.appendChild(b); } J.appendChild(d); }); if (!L.length) invNone(J, 'No vendor joined in the last 30 days.'); }
    links13($('i13Open'), $('i13OpenBox'));
  }
  /** The open links, and the ones that ended today with nobody joined (Make it again). */
  function links13(box, wrap) {
    const L = (i13D.invites || []).filter((x) => x && x.kind), open = L.filter((x) => x.state === 'open'), done = L.filter((x) => x.state === 'ended' && !x.joined && x.end && now13() - Date.parse(x.end) < 86400000).slice(0, 5); box.textContent = ''; wrap.hidden = !(open.length || done.length);
    open.concat(done).forEach((x) => { const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'), on = x.state === 'open', whom = x.kind === 'vendors' ? 'All vendors' : x.kind === 'admin' ? s100(x.for, 120) || 'An admin' : (x.cos || []).map((c) => s100(c)).join(', '); d.className = `invrow${on ? '' : ' done'}`;
      t.textContent = `${whom} \u00b7 ${KIND13[x.kind] ? KIND13[x.kind][1] : ''}${x.by && !x.mine ? ` \u00b7 by ${s100(x.by, 80)}` : ''} \u00b7 ${on ? `works until ${time13(x.end)}` : `ended ${time13(x.end)}, nobody joined`}${x.joined ? ` \u00b7 ${x.joined | 0} joined` : ''}`; b.type = 'button'; b.className = on ? 'btn sm danger' : 'btn sm'; b.textContent = on ? 'Stop' : 'Make it again'; b.dataset[on ? 'stop' : 'again'] = s100(x.code, 24); d.append(t, b); box.appendChild(d); });
  }
  async function links13Tap(ev, after) {
    const s = ev.target.closest('[data-stop]'), a = ev.target.closest('[data-again]'); if (s) { let j; busy('Stopping\u2026'); try { j = await post13({ action: 'stopInvite', code: s.dataset.stop }); } finally { busy(false); } toast(j.ok ? 'Stopped. The link no longer works.' : `Not stopped: ${inv13Why(j)}`, 4000); await after(); }
    else if (a) { const x = (i13D.invites || []).find((y) => y.code === a.dataset.again); if (x) await make13({ kind: x.kind, co: (x.cos || [])[0] || '', adm: x.for || '' }); }
  }
  const inv13Why = (j) => { const e = String((j && j.error) || ''); return e === 'run makeCompanyKeys' ? 'the online sheet has no company keys yet: run makeCompanyKeys in its script' : e === 'role' ? 'only a coordinator who confirmed their email can do this' : e === 'admin' ? 'only an admin can do this' : e === 'company' ? 'that vendor has no company key in the online sheet' : e === 'not listed' ? 'that email isn\u2019t in the Admin users tab any more' : e === 'owner' ? 'that is the admins\u2019 own company: choose \u201cAn admin\u201d' : e === 'mine' ? 'only the people of that company, or an admin, can stop it' : e || 'the online sheet isn\u2019t answering'; };
  /** Makes a link and shows it: P { kind, co, adm }. */
  async function make13(P) {
    if (!navigator.onLine) { toast('Connect to the internet: the online sheet keeps the link', 4500); return; } let j; busy('Making the link\u2026'); try { j = await post13({ action: 'invite2', kind: P.kind, company: P.co || (P.kind === 'admin' ? S.keyCompany || pol().owner || '' : ''), for: P.adm || '' }); } catch (e) { if (e.code === 'pass') return; j = { ok: false, error: '' }; } finally { busy(false); }
    LOG.info('invite.make', { kind: P.kind, ok: !!j.ok }); if (!j.ok) { await ask('No link made', `The link was not made: ${inv13Why(j)}.`, [{ label: 'OK', value: true, primary: true }]); return; }
    let link = await shortCodeLink(j.code); if (!link) { await cloudSync(true); link = await shortCodeLink(j.code); } if (!link) { await ask('No link made', `This ${DEV} doesn\u2019t have the newest company list yet. Tap Sync, then make the link again.`, [{ label: 'OK', value: true, primary: true }]); return; }
    const to = P.kind === 'vendors' ? 'All vendors' : P.kind === 'admin' ? `Admin: ${(admins13().find((u) => u.e === P.adm) || { n: P.adm }).n}` : `${j.company}: ${KIND13[P.kind][1]}`, as = P.kind === 'vendors' ? 'Join G-eSAA as your company\u2019s coordinator.' : P.kind === 'admin' ? `Join G-eSAA as an admin of ${j.company}.` : `Join G-eSAA as ${P.kind === 'fp' ? 'a field partner' : 'a coordinator'} of ${j.company}.`;
    qrLink = link; qrAlt = null; await showQr(to, P.kind === 'vendors' ? 'Send it to the vendors, or let them scan it.' : 'Send it, or let them scan it.', link); qrInv = { code: String(j.code), end: j.end, P, say: () => `${as} Works until ${time13(j.end)}.` }; $('qrLinkBtn').textContent = 'Share'; $('qrStop').hidden = false; $('qrStop').textContent = 'Stop this link'; qr13Tick(); clearInterval(qr13T); qr13T = +setInterval(qr13Tick, 5000); i13Load();
  }
  /** The link's screen: until when, how long still; ended: Make it again. */
  function qr13Tick() {
    if ($('qrShow').hidden || !qrInv || !qrInv.end) { clearInterval(qr13T); return; } const on = left13(qrInv.end) > 0, b = document.createElement('b'); $('qrInvInfo').hidden = false; $('qrInvInfo').textContent = ''; b.textContent = on ? `Works until ${time13(qrInv.end)}.` : 'This link has ended.'; $('qrInvInfo').append(b, on ? ` ${mins13(qrInv.end)}.` : ' It worked for 30 minutes.');
    if (!on) { clearInterval(qr13T); $('qrStop').hidden = true; $('qrLinkBtn').hidden = true; $('qrMore').hidden = true; $('qrImg').classList.add('qrstop'); $('qrAgain').hidden = false; }
  }
  $('qrAgain').addEventListener('click', () => guard(async () => { const P = qrInv && qrInv.P; if (!P) return; await closeSheet(); await make13(P); }, 'No link'));
  $('i13Kind').addEventListener('click', (ev) => { const b = ev.target.closest('.chip'); if (b) { i13 = { kind: b.dataset.v, co: '', adm: '' }; i13Render(); } });
  $('i13Cos').addEventListener('click', (ev) => guard(async () => {
    const b = ev.target.closest('.chip'); if (!b) return; if (b.dataset.v !== '+') { i13.co = b.dataset.v.slice(2); i13Render(); return; }
    const n = await promptText('New vendor', 'The company\u2019s name, as it should show in G-eSAA. It is added to the online sheet with its own key.', 'Company name', '', { ok: 'Add', empty: 'Type the company\u2019s name', max: 100 }); if (!n) return; let j; busy('Adding the vendor\u2026'); try { j = await post13({ action: 'addVendor', name: n }); } finally { busy(false); }
    if (!j.ok) { toast(`Not added: ${inv13Why(j)}`, 5000); return; } if (i13D.cos && !i13D.cos.some((c) => normCo(c.company) === normCo(j.company))) i13D.cos.push({ company: j.company, users: [], coord: '' }); i13.co = (vendors13().find((x) => normCo(x.n) === normCo(j.company)) || { n: j.company }).n; i13Render(); toast(j.was ? `${j.company} is on the list already` : `${j.company} added`, 3500); cloudSync(true);
  }, 'Not added'));
  $('i13Adms').addEventListener('click', (ev) => { const b = ev.target.closest('.chip'); if (b) { i13.adm = b.dataset.v; i13Render(); } });
  $('i13Make').addEventListener('click', () => guard(() => make13({ ...i13 }), 'No link'));
  $('i13Open').addEventListener('click', (ev) => guard(() => links13Tap(ev, i13Load), 'Not done'));
  /* ---- 3.8 Just joined: Undo ---- */
  $('i13Joined').addEventListener('click', (ev) => guard(async () => {
    const b = ev.target.closest('[data-undo]'), x = b && (i13D.joined || []).find((y) => y.id === b.dataset.undo); if (!x) return; let j; busy('Asking the online sheet\u2026'); try { j = await post13({ action: 'undoJoin', id: x.id }); } finally { busy(false); } if (!j.ok) { toast(`Not undone: ${inv13Why(j)}`, 5000); return; }
    const n = j.others | 0, who = (j.names || []).map((y) => s100(y, 80)).join(', '), ok = await ask(`Undo: ${s100(j.name, 80)}`, `${s100(j.name, 80)} is no longer ${j.company}\u2019s coordinator, and ${j.company} gets a new company key.\n\n${n ? `${n} other ${n === 1 ? 'person' : 'people'} of ${j.company} must join again with a new link: ${who}${n > (j.names || []).length ? ' and others' : ''}.` : `Nobody else of ${j.company} has to join again.`} What is on their phones stays.`, [{ label: 'Cancel', value: false }, { label: 'Undo', value: true, danger: true }]); if (!ok) return;
    busy('Undoing\u2026'); try { j = await post13({ action: 'undoJoin', id: x.id, go: true }); } finally { busy(false); } LOG.info('invite.undo', { ok: !!j.ok, others: n }); toast(j.ok ? `Undone. ${x.company} can be invited again.` : `Not undone: ${inv13Why(j)}`, 5000); await i13Load();
  }, 'Not undone'));

  /* ---- 3.2 to 3.4 joining ---- */
  const as13 = (J) => (J.kind === 'fp' ? `a field partner in ${J.tc ? `${s100(J.tc, 80)}\u2019s` : 'the'} team` : J.kind === 'admin' ? 'an admin' : 'its coordinator'), by13 = (J) => s100(J && J.by, 80) || 'the person who sent it';
  /** What an invite that cannot be used says. J: { by, co (a company's name), coord }. */
  function inv13Say(e, J) {
    const by = by13(J), co = s100(J && J.co), coord = s100(J && J.coord, 80); return e === 'expired' ? `This link worked for 30 minutes. Ask ${by} for a new one.` : e === 'closed' ? `${by === 'the person who sent it' ? 'The person who sent it' : by} stopped this link. Ask them for a new one.` : e === 'used' ? `This link was for ${J && J.max > 1 ? `${J.max} people` : 'one person'} and has been used. Ask ${by} for a new one.` : e === 'has coordinator' ? `${co || 'That company'} has a coordinator. Ask ${coord || 'them'} for an invite.`
      : e === 'company' ? `That name isn\u2019t on the list. Check the spelling, or ask ${by}.` : e === 'email' ? 'This link is for another email.' : e === 'mailday' ? `The code can\u2019t be emailed today. Ask ${by}.` : e === 'wait' ? 'Several codes were asked for in the last minutes. Wait 10 minutes, then try again.' : e === 'invite' ? 'The online sheet doesn\u2019t know this link. Ask for a new one.' : e === 'bad email' ? 'Check your email address.' : e === 'busy' ? 'Many people are joining right now. Try again in a minute.' : 'Your invite is fine. Your company\u2019s online sheet isn\u2019t answering right now. Try again later.';
  }
  const no13 = (t) => ask('This invite', t, [{ label: 'OK', value: true, primary: true }]).then(() => false);
  /* (beta 7.86, the owner's settings gaps of 30 Dec 2026, 1) A person's details go to their own company's online sheet and to no other: the sheet that the company list names. Its deployment is compared, not the text of the address. */
  const mine13 = (url) => !!depOf(url) && depOf(url) === depOf(sheetUrl()), NOT_MINE13 = 'This link doesn\u2019t belong to your company\u2019s online sheet. Nothing was sent. Ask for a new link.';
  /** The join that waits on this phone names another sheet than its list: it ends, with the one box. */
  const notMine13 = () => { S.join13 = null; persist(); LOG.warn('invite.sheet', {}); pfStepShow(); return no13(NOT_MINE13); };
  /** A link of this kind opened (got: sheetShort's answer): whom it joins and as what, before any form; then the list, the details, the 6 digits. */
  async function join13(got, code, sw) {
    { let b = null; try { const p = await unpackShare(got.list); b = p && p.kind === 'PCT' ? JSON.parse(p.obj.b) : null; } catch (e) { b = null; } if (!depOf(got.url) || depOf(b && b.src && b.src.url) !== depOf(got.url)) { LOG.warn('invite.sheet', {}); return no13(NOT_MINE13); } } // (gap 1: before the welcome and before anything is sent)
    clkNote(got); const J = { code, kind: got.kind, url: got.url, by: got.by, end: got.end, tc: got.tcName || '', co: got.any ? '' : got.cos[0] || '', max: got.max }, here = keyMode() ? S.keyCompany : '', until = `${J.by ? `Invited by ${J.by}. ` : ''}The link works until ${time13(J.end)}.`;
    const same = !!here && !!J.co && normCo(here) === normCo(J.co); if (same && ((J.kind === 'admin' && admPass()) || (J.kind !== 'fp' && J.kind !== 'admin' && coord13()))) return no13(`You\u2019re already in ${here}, as ${J.kind === 'admin' ? 'an admin' : 'its coordinator'}.`);
    const go = same ? await ask(`You\u2019re already in ${here}`, `Join as ${as13(J)}?\n\n${until}`, [{ label: 'Not now', value: false }, { label: 'Join', value: true, primary: true }]) : await ask('Welcome to G-eSAA', `You\u2019re joining ${J.co || 'as your company\u2019s coordinator'}${J.co ? ` as ${as13(J)}` : ''}.\n\n${until}`, [{ label: J.co ? 'This isn\u2019t my company' : 'Not now', value: false }, { label: 'Continue', value: true, primary: true }]);
    LOG.info('invite.welcome', { kind: J.kind, go: !!go, same }); if (!go) return false;
    if (J.kind === 'vendors') { // typed, never a list
      for (let t = '', say = 'Type your company\u2019s name.'; ;) { const n = await promptText('Your company', say, 'Company name', t, { ok: 'Continue', empty: 'Type your company\u2019s name', max: 100 }); if (!n) return false; t = n; let r; busy('Checking\u2026'); try { r = await post13({ action: 'joinName', code, company: n }, { url: J.url, as: '' }); } catch (e) { r = { ok: false }; } finally { busy(false); } if (r.ok) { J.co = n; break; } if (r.error === 'company') { say = inv13Say('company', J); continue; } return no13(inv13Say(r.error, { ...J, co: n, coord: r.coord })); }
    }
    if (here && normCo(here) !== normCo(J.co)) { const ch = await ask('Change company?', `This ${DEV} is ${here}\u2019s. Change it to ${J.co}? Your projects stay.`, [{ label: `Keep ${here}`, value: false }, { label: 'Change', value: true, primary: true }]); if (!ch) return false; J.from = here; }
    let id = ''; try { const p = await unpackShare(got.list); id = p && p.kind === 'PCT' ? JSON.parse(p.obj.b).id : ''; } catch (e) { id = ''; }
    if (!(S.team && S.team.id === id)) { if (!(await takeSheetList(got.url, got.list, got.fp, '', sw, true))) return false; } else try { const p = await unpackShare(got.list); if (p && p.kind === 'PCT') await acceptTeam(p.obj, false, { quiet: true }); } catch (e) { /* the one it has */ }
    if (!mine13(J.url)) { LOG.warn('invite.sheet', {}); return no13(NOT_MINE13); } J.url = sheetUrl(); // (gap 1: the list this phone holds now)
    S.join13 = J; S.inviteCode = ''; S.inviteCo = ''; S.inviteCos = []; S.joinRole = null; persist(); const u = S.user; if (u && u.name && u.mobile && u.email) { const ok = await join13Go({ ...u }); if (!ok) { S.join13 = null; persist(); } return ok; } if ($('profile').hidden) openProfile(true); else renderProfileMode(); return true;
  }
  /** The details are there: a code by email, the 6 digits, and in. false: not joined (why: in the form when it is open, else a box). */
  async function join13Go(d) {
    const J = S.join13; if (!J) return false; if (!mine13(J.url)) return notMine13(); /* (gap 1: a join can wait here while the list changes) */ const err = (t) => { if (!$('profile').hidden) { $('pfErr').textContent = t; $('pfErr').hidden = false; $('pfErr').scrollIntoView({ block: 'nearest' }); return false; } return no13(t); }, d0 = { name: d.name, mobile: d.mobile, email: String(d.email).toLowerCase(), company: J.co }; S.join13 = { ...J, d: { ...d } }; persist();
    if (!navigator.onLine) return err(`No internet. What you typed is kept. Try again when you\u2019re online: the link must still be working then (until ${time13(J.end)}).`); const over = async (r) => { const t = inv13Say(r.error, { ...J, by: r.by || J.by, coord: r.coord, max: r.max }); if (/^(expired|closed|used|has coordinator|invite)$/.test(r.error || '')) { S.join13 = null; persist(); pfStepShow(); } LOG.info('invite.join.no', { e: s100(r.error, 40) }); return err(t); };
    if (J.from) { try { if ((S.syncQ || []).length) await flushProgress(true); } catch (e) { /* sent or not: never to the new company */ } } $('pfErr').hidden = true; let r; busy('Sending a code to your email\u2026'); try { r = await post13({ action: 'joinStart', code: J.code, ...d0 }, { url: J.url, as: '' }); } catch (e) { r = { ok: false, error: '' }; } finally { busy(false); } if (!r.ok) return over(r);
    for (;;) {
      const x = await digits13(d0.email, J.kind === 'fp'); if (x == null) return err('Not joined yet. Tap Save for a new code.'); if (x === 'later') return join13Later(d, J, err); if (!mine13(J.url)) return notMine13();
      busy('Joining\u2026'); try { r = await post13({ action: 'joinDone', code: J.code, email: d0.email, digits: String(x).replace(/\D/g, ''), device: devName(), ...(J.kind === 'admin' ? await admPub13() : {}) }, { url: J.url, as: '' }); } catch (e) { r = { ok: false, error: '' }; } finally { busy(false); }
      if (r.ok && r.key) { join13In(d, J, r); return true; } if (r.error === 'code' && r.left > 0) { toast(digitsSay(r), 3500); continue; } if (r.error === 'code' || r.error === 'code expired') return err('Those digits have expired or were tried too often. Tap Save for a new code.'); return over(r);
    }
  }
  /** (pick E) a field partner without the 6 digits yet: in, with no role until the email is confirmed (Me). */
  async function join13Later(d, J, err) { if (!mine13(J.url)) return notMine13(); let r; busy('Joining\u2026'); try { r = await post13({ action: 'redeemInvite', code: J.code, company: J.co, name: d.name, mobile: d.mobile, email: d.email }, { url: J.url, as: '' }); } catch (e) { r = { ok: false, error: '' }; } finally { busy(false); } if (!r.ok || !r.key) return err(inv13Say(r.error, J)); join13In(d, { ...J, later: true }, r); return true; }
  /** In: the company key, the role, an admin's pass. Another company before: the projects stay, what waited to be sent for it is not sent to the new one. */
  function join13In(d, J, r) {
    const you = s100(r.you), k = normKey(r.key), moved = !!S.keyCompany && normCo(S.keyCompany) !== normCo(you), e = String(d.email).toLowerCase(); if (moved) { LOG.info('invite.company.changed', { waited: (S.syncQ || []).length }); S.syncQ = []; S.creditQ = []; S.mbx = null; S.teamSnap = null; if (J.kind !== 'admin') S.admPass = null; }
    S.companyKey = k.length === 12 ? k.match(/.{4}/g).join('-') : k; S.keyCompany = you; S.user = { ...(S.user || {}), name: d.name, mobile: d.mobile, email: e, company: you, ...(d.idno ? { idno: d.idno } : {}), ...(d.regions ? { regions: d.regions } : {}), ...(d.terrs ? { terrs: d.terrs } : {}) }; S.join13 = null; S.inviteCode = ''; S.inviteCo = ''; S.inviteCos = []; S.joinRole = null; keyIn = ''; moveFill = null; inviteNoKey = '';
    if (r.tok) S.teamMe = { e, tok: String(r.tok).slice(0, 120), src: J.url, at: new Date().toISOString() }; else S.teamMe = null; if (r.me) S.teamSnap = { me: r.me, coordinators: [], myTeams: [], members: [], asking: [], mailboxSet: false, scriptLink: '', src: J.url, e, at: new Date(0).toISOString() }; else S.teamSnap = null; S.cloud = null; persist(); if (J.kind === 'admin' && r.pass) admIn(e, r);
    LOG.info('invite.join.ok', { kind: J.kind, later: !!J.later, moved }); renderWho(); permAfter(); toast(J.later ? `\u2713 Joined ${you}. Confirm your email in Settings \u203a Me when you have signal.` : `\u2713 You\u2019re ${J.kind === 'fp' ? 'a field partner of' : J.kind === 'admin' ? 'an admin of' : 'a coordinator of'} ${you}`, 5000); cloudSync(true).then(() => { set13Show(); if (tmOn()) return tmLoad(); return null; }).then(() => { set13Show(); }, () => {});
  }

  /* ---- 3.7 the shorter Settings: rows by who you are, each a page; what a page holds is moved there from its old place, and back with an older script ---- */
  const S13_MOVE = [['editMe', 'pgMeRows'], ['creditMe', 'pgMeBox'], ['permMe', 'pgMeBox'], ['apprShowBtn', 'pgMeBtns'], ['moveBtn', 'pgMeBtns'], ['resetUser', 'pgMeBtns'], ['setScreen', 'pgScreenBody'], ['goCamera', 's13Cam'], ['goExports', 's13Exp'], ['goMaps', 'pgMapsRows'], ['goStorage', 'pgMapsRows'], ['goAdmin', 's13Admin'], ['coCard', 'pgCoCard'], ['companyKeyBox', 'pgCoCard'], ['setLogoGroup', 'pgCoLogo'], ['goLog', 'pgHelpRows'], ['setUpdate', 'pgHelpUpd'], ['aboutBox', 'pgHelpBox'], ['betaBox', 's13Beta'], ['tmAskBox', 't13Ask'], ['goMbx', 't13MbxRow']], s13Home = new Map();
  let s13On = false;
  /** Which Settings: the new rows with the sheet's script v2.43.13, else the ones before. */
  function set13Show() {
    const on = sheetV13(); if (on !== s13On) { s13On = on; for (const [id, to] of S13_MOVE) { const el = $(id); if (!el) continue; if (on) { if (!s13Home.has(id)) { const m = document.createComment(id); el.before(m); s13Home.set(id, m); } $(to).appendChild(el); } else if (s13Home.has(id)) s13Home.get(id).after(el); }
      document.documentElement.classList.toggle('v13', on); $('set13').hidden = !on; $('set12').hidden = on; $('set12').style.display = on ? 'none' : 'contents'; $('resetUser').textContent = on ? 'Sign out\u2026' : 'Reset user\u2026'; $('goLog').querySelector('b').textContent = on ? 'Report a problem' : 'App log'; $('coMore').textContent = on ? 'Details' : 'More'; LOG.info('settings.layout', { v13: on }); }
    set13Rows();
  }
  function set13Rows() {
    const old = $('s13Old'); { const say = !sheetV13() && S.team && isAdmin() && !!(S.cloud && S.cloud.src === sheetUrl() && S.cloud.sv); $('adm13Upd').hidden = !say; } if (!sheetV13()) return; const r = role13(), u = S.user || {}, un = tmOn() && !tmVerified() && !admPass() /* (an admin's phone confirmed its email with its pass) */;
    $('s13Invite').hidden = r === 'user'; $('s13Team').hidden = r !== 'coord'; $('goAdmin').hidden = r !== 'admin'; $('adminRowTitle').textContent = 'Admin'; $('adminLock').hidden = true; $('teamInfo').textContent = admPass() ? 'People, rules, looks, Setup' : 'Confirm your email once on this phone'; old.hidden = true;
    $('s13MeSub').textContent = !u.name ? 'Enter your details' : un ? `${u.name} \u00b7 confirm your email` : `${u.name} \u00b7 ${r === 'admin' ? 'admin' : tmRole() === 'Coordinator' ? 'coordinator' : tmRole() === 'Field Partner' ? 'field partner' : 'no role yet'}`; { const t = tmSnap(), n = ((t && t.members) || []).filter((m) => m.status === 'in').length; $('s13TeamSub').textContent = n ? `${n} field partner${n === 1 ? '' : 's'}` : 'Your people, their role and tools'; }
    $('s13CoSub').textContent = cloudErr ? 'The online sheet isn\u2019t answering' : u.company ? `${u.company} \u00b7 up to date ${S.cloud ? agoText(S.cloud.at) : ''}` : 'Logo, plan style, Sync'; $('betaBox').hidden = !BETA || !(TEST || r === 'admin' || !S.team); /* (on test data for everyone: the way back is in it) */ $('inviteBtn').hidden = true; $('myInvites').hidden = true; ['teamShare', 'teamManage', 'teamCreate', 'teamMini'].forEach((id) => { $(id).hidden = true; });
    $('goMbx').hidden = !tmOn(); $('pgMeMail').hidden = !un; $('pgMeMailSay').textContent = `We send a 6-digit code to ${tmEmail()}. Until you type it, you work with no role.`; $('pgMeRole').textContent = !tmVerified() ? '' : tmRole() === 'Coordinator' ? `You\u2019re a coordinator of ${S.keyCompany}.` : tmRole() === 'Field Partner' ? (() => { const t = tmFpIn(); return t ? `You\u2019re a field partner in ${t.name || t.coordinator}\u2019s team.` : `You\u2019re a field partner of ${S.keyCompany}.`; })() : 'You have no role yet: your coordinator gives it.'; coStyShow();
  }
  $('settingsBtn').addEventListener('click', () => { set13Show(); }); [['s13Me', 'pgMe'], ['s13Screen', 'pgScreen'], ['s13Maps', 'pgMaps'], ['s13Help', 'pgHelp']].forEach(([b, p]) => $(b).addEventListener('click', () => { set13Rows(); openSheet(p); })); $('s13Co').addEventListener('click', () => { renderCoCard(); renderCloudInfo(); cefSetLogoRow(); set13Rows(); openSheet('pgCo'); });
  $('s13Invite').addEventListener('click', () => guard(() => openInvite13(), 'Invite')); $('s13Team').addEventListener('click', () => guard(() => openTeam13(), 'My team'));
  /** Me \u203a Confirm your email: the 6 digits; a field partner who tapped Later gets that role now. */
  $('pgMeConfirm').addEventListener('click', () => guard(async () => {
    if (!navigator.onLine) { toast('Connect to the internet: the code comes by email', 4000); return; } let j; busy('Sending a code to your email\u2026'); try { j = await tmPost('teamCode', { tv: 4 }); } finally { busy(false); } void j;
    for (;;) { const d = await digits13(tmEmail()); if (d == null) return; try { busy('Checking\u2026'); j = await tmPost('teamVerify', { tv: 4, code: String(d).replace(/\D/g, ''), name: (S.user && S.user.name) || '' }); } catch (e) { busy(false); if (e.code === 'code' && e.left > 0) { toast(digitsSay(e), 3500); continue; } toast(e.code === 'expired' || e.code === 'code' ? 'That code has expired or was tried too often. Tap again for a new one.' : `Not confirmed: ${e.message}`, 5000); return; } busy(false); break; }
    S.teamMe = { e: tmEmail(), tok: j.tok, src: sheetUrl(), at: new Date().toISOString() }; persist(); await tmLoad().catch(() => null); set13Show(); toast('Email confirmed', 3500);
  }, 'Not confirmed'));

  /* ---- 3.5 My team ---- */
  let t13 = { people: null, open: new Set() };
  async function openTeam13() { t13Render(); openSheet('pgTeam'); await t13Load(); }
  async function t13Load() { $('t13Err').hidden = true; if (!navigator.onLine) { t13Say('No internet: this is what was read last.'); return; } try { const [p, iv] = await Promise.all([post13({ action: 'teamPeople' }, { as: 'coord' }), post13({ action: 'listInvites' }, { as: 'coord' }), tmLoad().catch(() => null)]); if (p.ok) t13.people = p.people || []; else t13Say(p.error === 'role' ? 'Only a coordinator sees this page.' : 'The online sheet isn\u2019t answering right now.'); if (iv.ok) i13D.invites = (iv.invites || []).slice(0, 200); } catch (e) { t13Say('The online sheet isn\u2019t answering right now.'); } t13Render(); set13Rows(); }
  function t13Say(t) { $('t13Err').textContent = t; $('t13Err').hidden = false; }
  function t13Render() {
    const e = tmEsc, me = tmEmail(), P = t13.people || [], perms = tmPermsNow(), no = P.filter((x) => !x.role && x.e !== me), some = P.filter((x) => x.role || x.e === me).sort((a, b) => (a.role === b.role ? String(a.n || a.e).localeCompare(String(b.n || b.e)) : a.role === 'coord' ? -1 : 1)); links13($('t13Links'), $('t13LinkBox'));
    $('t13NoBox').hidden = !no.length; $('t13No').innerHTML = no.map((x) => `<div class="t13p"><div class="h"><span class="t"><b>${e(x.n || x.e)}</b><small>${e(x.e)}</small></span></div><div class="row"><button class="btn sm primary" type="button" data-fp="${e(x.e)}">Make field partner</button><button class="btn sm" type="button" data-rm="${e(x.e)}">Remove</button></div></div>`).join('');
    $('t13People').innerHTML = some.map((x) => { const mine = x.e === me, u = perms && !mine ? tmPermUser(x.e) : null, open = t13.open.has(x.e), lead = x.role === 'fp' && x.lead && x.lead !== me ? P.find((y) => y.e === x.lead) : null; return `<div class="t13p" data-e="${e(x.e)}"><div class="h"><span class="t"><b>${e(x.n || x.e)}${mine ? ' (you)' : ''}</b><small>${e([x.role === 'coord' ? 'Coordinator' : 'Field partner', lead ? `${lead.n || lead.e}\u2019s team` : '', x.e].filter(Boolean).join(' \u00b7 '))}</small></span>${mine || x.role === 'coord' ? '' : `<button class="btn sm" type="button" data-more="${e(x.e)}" aria-expanded="${open}">${open ? 'Less' : 'Tools and role'}</button>`}</div>${open && x.role === 'fp' && !mine ? `${u ? `${tmPermChips(u, perms)}<p class="hint" style="margin:0">${e(u.locked ? 'Set by your admin: ask your admin to change it.' : tmPermInfo(perms))}</p>` : ''}<div class="row"><button class="btn sm" type="button" data-coord="${e(x.e)}">Make coordinator</button><button class="btn sm danger" type="button" data-rm="${e(x.e)}">Remove</button></div>` : ''}</div>`; }).join('') || '<p class="hint" style="margin:0">Nobody yet. Settings \u203a Invite makes a link for your field partners.</p>';
  }
  const t13Role = async (who, role, done) => { let j; busy('Saving\u2026'); try { j = await post13({ action: 'teamSetRole', who, role }, { as: 'coord' }); } finally { busy(false); } if (!j.ok) { t13Say(j.error === 'coord' ? 'Only your admin can take a coordinator away.' : j.error === 'link' ? 'That person is no longer in your company\u2019s list.' : `Not saved: ${inv13Why(j)}`); return; } LOG.info('team.role13', { role: role || 'removed' }); t13.people = j.people || t13.people; toast(done, 4000); tmLoad().catch(() => null).then(() => { t13Render(); set13Rows(); }); t13Render(); };
  $('pgTeam').addEventListener('click', (ev) => guard(async () => {
    if (ev.target.closest('#t13Links')) { await links13Tap(ev, t13Load); return; } if (ev.target.closest('[data-tpf]')) { tmPermTap(ev); Promise.resolve().then(async () => { for (let i = 0; i < 40 && !$('busy').hidden; i++) await new Promise((r) => setTimeout(r, 150)); t13Render(); }); return; }
    const n = (x) => { const p = (t13.people || []).find((y) => y.e === x); return (p && p.n) || x; }, m = ev.target.closest('[data-more]'), f = ev.target.closest('[data-fp]'), c = ev.target.closest('[data-coord]'), r = ev.target.closest('[data-rm]');
    if (m) { if (t13.open.has(m.dataset.more)) t13.open.delete(m.dataset.more); else t13.open.add(m.dataset.more); t13Render(); } else if (f) await t13Role(f.dataset.fp, 'fp', `${n(f.dataset.fp)} is a field partner in your team`);
    else if (c) { if (await ask('Make coordinator?', `${n(c.dataset.coord)} can then invite people, set the logo and the plan style, and manage ${S.keyCompany}\u2019s field partners, as you do. Only your admin can take it back.`, [{ label: 'Cancel', value: false }, { label: 'Make coordinator', value: true, primary: true }])) await t13Role(c.dataset.coord, 'coord', `${n(c.dataset.coord)} is a coordinator now`); }
    else if (r) { if (await ask(`Remove ${n(r.dataset.rm)}?`, 'They leave the team. Their phone can still read your sites until your admin gives your company a new key.', [{ label: 'Cancel', value: false }, { label: 'Remove', value: true, primary: true }])) await t13Role(r.dataset.rm, '', `${n(r.dataset.rm)} left the team`); }
  }, 'Not done')); $('t13Refresh').addEventListener('click', () => guard(async () => { busy('Reading your team\u2026'); try { await Promise.resolve(cloudSync(true)).catch(() => {}); await t13Load(); } finally { busy(false); } }, 'My team'));

  /* ---- 3.6 the vendor's plan style: Plan style as it is now, without the names of the title block (sig) and the UTM zone ---- */
  const style13 = () => { const L = lookNow(); return { plStyle: L.plStyle, exp: L.exp }; }, coSty = () => { const s = S.coStyle; return s && s.src === sheetUrl() && s.j && normCo(s.co) === normCo((S.user && S.user.company) || '') ? s : null; };
  /** What a new project of this company starts with, or null: its own look (meta.look), from the vendor's style. */
  const newLook13 = () => { const s = coSty(); return sheetV13() && s ? { plStyle: JSON.parse(JSON.stringify(s.j.plStyle || {})), exp: JSON.parse(JSON.stringify(s.j.exp || {})), sig: S.sig || {}, zone: S.zone } : null; };
  function coStyShow() {
    const s = coSty(), c = coord13() || (admMaybe() && !!admPass()), m = S.project ? pmeta(S.project) : null, can = m && S.project && m.mode !== 'acceptance' && s && permOk('plan'), differs = can && JSON.stringify({ plStyle: (m.look || lookNow()).plStyle, exp: (m.look || lookNow()).exp }) !== JSON.stringify({ plStyle: s.j.plStyle || {}, exp: s.j.exp || {} });
    $('coStySay').textContent = s ? `Set by ${s.by || 'your coordinator'}, ${agoText(s.at)}. New projects start with it; the ones you have keep their own look.` : c ? 'Colours, sizes and sheets of your plans. Set them in Plan style, then share them: everyone of your company starts new projects with them.' : 'Your coordinator has not shared a plan style yet. Your plans use the one on this phone.'; $('coStyShare').hidden = !c; $('coStyOpen').hidden = !c || !S.project; $('coStyUse').hidden = !differs; if (differs) $('coStyUse').textContent = `Use our style in \u201c${S.project}\u201d`;
  }
  $('coStyShare').addEventListener('click', () => guard(async () => {
    if (!navigator.onLine) { toast('Connect to the internet first', 3500); return; } const co = (S.user && S.user.company) || ''; if (!(await ask('Share with everyone?', `Everyone of ${co} gets this plan style at their next Sync. New projects start with it; projects that are there keep their own look. The names in the title block and the UTM zone are not shared.`, [{ label: 'Cancel', value: false }, { label: 'Share', value: true, primary: true }]))) return;
    const j0 = style13(); let j; busy('Sharing the plan style\u2026'); try { j = await post13({ action: 'setStyle', company: co, style: JSON.stringify(j0) }); } finally { busy(false); } LOG.info('style.share', { ok: !!j.ok, n: JSON.stringify(j0).length }); if (!j.ok) { toast(j.error === 'coord' ? 'Only a coordinator can share it' : j.error === 'style' ? 'This plan style is too large to share' : `Not shared: ${inv13Why(j)}`, 5000); return; } S.coStyle = { src: sheetUrl(), co, at: s100(j.at, 40), by: (S.user && S.user.name) || '', j: j0 }; persist(); coStyShow(); toast(`Shared with everyone of ${co}`, 4000);
  }, 'Not shared'));
  $('coStyOpen').addEventListener('click', () => guard(async () => { await closeSheet(); await closeSheet(); openStyle(); }, 'Plan style'));
  $('coStyUse').addEventListener('click', () => guard(async () => { const L = newLook13(), n = S.project; if (!L || !n) return; if (!(await ask('Use our style?', `\u201c${n}\u201d gets your company\u2019s plan style. Its records, cables and edits stay.`, [{ label: 'Cancel', value: false }, { label: 'Use our style', value: true, primary: true }]))) return; const was = pmeta(n).look || lookNow(); lookSet13(n, { ...L, sig: was.sig || L.sig, zone: was.zone || L.zone }); toast('Your company\u2019s plan style is on', 3500); coStyShow(); }, 'Not changed'));
  /** What the sheet sends an app of this version with its read: the approval keys, the rules, the company's style. */
  function read13(j, src) {
    clkNote(j); if (Array.isArray(j.apk)) S.apk = { src, k: j.apk.filter((x) => x && /^P[A-Z0-9]{4,8}$/.test(x.i || '') && /^[A-Za-z0-9_-]{80,100}$/.test(x.k || '')).slice(0, 100).map((x) => ({ i: x.i, k: x.k })) };
    if (typeof j.styleAt === 'string' && !j.styleAt && S.coStyle && S.coStyle.src === src) delete S.coStyle; const st = j.style; if (st && typeof st.j === 'string' && st.j.length <= 45000) try { const o = JSON.parse(st.j); if (o && typeof o === 'object' && !Array.isArray(o)) S.coStyle = { src, co: (S.user && S.user.company) || '', at: s100(st.at, 40), by: s100(st.by, 80), j: style13Clean(o) }; } catch (e) { LOG.warn('style.read', errInfo(e)); }
    if (admPass() && Array.isArray(j.apk) && !j.apk.some((x) => x && x.i === myPhone13())) apprKeyPub().then((pub) => post13({ action: 'adminPub', pub })).catch(() => {}); // (4.6) once
    if (j.logo && j.logo.by) S.logoBy = s100(j.logo.by, 80); if (j.admin && j.admin.u && admPass()) { S.admPass.n = s100(j.admin.n, 80); S.adminMe = { e: S.admPass.e, tok: '', src, at: new Date().toISOString(), ...adminRow(j.admin.u) }; } if (typeof rulesRead13 === 'function') rulesRead13(j, src);
    try { if (rule13Left().length) { rule13Bad = ''; rule13Soon(true); } } catch (e) { /* at the start */ } // (beta 7.86, gap 5) the sheet answers again: what is typed in Admin is saved
  }
  /** A style from the sheet: Plan style's own parts only (never names or a zone). */
  const style13Clean = (o) => ({ plStyle: o.plStyle && typeof o.plStyle === 'object' && !Array.isArray(o.plStyle) ? C.takeIn({ points: [], v: o.plStyle }).v : {}, exp: Object.fromEntries(LOOK_EXP.filter((k) => o.exp && typeof o.exp === 'object' && o.exp[k] !== undefined).map((k) => [k, C.takeIn({ points: [], v: o.exp[k] }).v])) });
  /** A project's own Plan style set (the vendor's): used at once when it is the open one. */
  function lookSet13(n, L) { const m = { ...pmeta(n), look: L, lookSaid: 1 }; if (S.lookOn === n) lookPut(L); S.meta[n] = m; persist(); try { netAfter(); } catch (e) { /* drawn at its opening */ } }
  /** (4.6) This phone's own approval key: made once; its private half stays in this phone's storage and cannot be read out. */
  async function apprKey13() { const r = await dbGet('packs', '~apprkey').catch(() => null); if (r && r.priv && r.pub) return r; const kp = await crypto.subtle.generateKey(EC, false, ['sign', 'verify']), k = { k: '~apprkey', priv: kp.privateKey, pub: b64u.enc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))) }; await dbPut('packs', k); return k; }
  const apprKeyPub = async () => (await apprKey13()).pub;

  /* ================= (beta 7.85, settings part 4) admin without a PIN, except in Setup =================
     isAdmin: this phone's pass (admPass), and the sheet has not said that the row is gone. setupOn: the PIN was typed now: the list's key and the sheet's Admin key are in the app's memory only (hidden from what is saved: hide13) and are forgotten
     when Setup closes, after 5 minutes in the background, or at a restart. Rules and looks (RULE13) go to the sheet as they are changed (setRule), with who, when and Undo; the signed list keeps what Setup holds. */
  const RULE13 = ['form', 'logos', 'cefLogo', 'defects', 'maxSpan', 'angleDeg', 'autoGap', 'mloopLen', 'quality', 'inspTypes', 'poleTypes', 'vendorRecords', 'siteRequired', 'userTpl', 'boqLists', 'detailItems'];
  const RULE_AT = { maxSpan: ['setMaxSpan', 'Maximum span'], angleDeg: ['setAngle', 'Angle pole'], autoGap: ['setAutoGap', 'Capture order gap'], mloopLen: ['setMloopLen', 'MLoop length'], quality: ['admQuality', 'Photo sharpness'], poleTypes: ['admPoleTypes', 'Extra pole prefixes'], vendorRecords: ['admVendorRec', 'Who records PAT defects'], siteRequired: ['admSiteReq', 'Site required'], defects: ['setDefItems', 'Deficiency checklist'], form: ['pfmDateSub', 'Form text'], inspTypes: ['pfmTypes', 'Inspection types'], logos: ['admLogoRInfo', 'Logos of the forms'], cefLogo: ['admLogoCInfo', 'Client logo of the CEF plans'], boqLists: ['admBoqBox', 'Old size lists'], detailItems: ['admBoqBox', 'Pole details'] };
  let setup13 = null, rule13T = 0, adm13D = { cos: null, admins: null, phones: null, must: false, people: {}, open: new Set() };
  const setupOn = () => !!setup13;
  /** A value of the settings that is never saved: in the app's memory only. */
  function hide13(k, v) { delete S[k]; if (v !== undefined) Object.defineProperty(S, k, { value: v, enumerable: false, configurable: true, writable: true }); }
  /** With the new script the list's key does not stay on a phone (an older version kept it readable). */
  function keys13(ke) { if (!sheetV13() || setupOn()) return; if (S.admPass && S.admPass.out && (S.onlineAdminKey || S.setupAk || S.listKe)) { keysGone13(); persist(); return; } /* (beta 7.86: signed out before it) */ if (!S.setupHere && (S.adminKey || S.onlineAdminKey || S.setupAk)) { S.setupHere = true; persist(); } if (S.adminKey) { hide13('adminKey'); admPinCache = ''; persist(); LOG.info('setup.key.gone', {}); } if (ke && S.listKe && !S.setupHere) { S.listKe = null; persist(); } }
  /* (beta 7.86, the owner's settings gaps of 30 Dec 2026, 4) setupHere: a phone used for Setup: it was opened there, or it came from an older version with the list's key or the sheet's Admin key on it. It keeps the list's key locked with the PIN (S.listKe), so that Setup can be opened when the
     sheet's address does not answer or its script has lost its stored copy; every other admin's phone drops it, as before. The key itself is never readable in what is kept. */
  /** Setup is over: nothing here opens the list any more. */
  function setupShut() { if (!setup13) return; clearTimeout(setup13.t); setup13 = null; hide13('adminKey'); hide13('onlineAdminKey'); admPinCache = ''; if (admDraft) admDraft.newPin = ''; ['admPin', 'admPin2', 'admWriteKey', 'pinInput'].forEach((id) => { $(id).value = ''; }); persist(); LOG.info('setup.shut', {}); }
  const pinLong = (p) => /^(?=.{10,64}$)[A-Za-z0-9]+$/.test(p), PIN_SAY = 'At least 10 letters or digits';
  /** Admin \u203a Setup: the PIN, each time. true: open. */
  async function setupOpen() {
    if (setupOn()) return true; if (!navigator.onLine) { toast('Connect to the internet first: Setup asks the online sheet', 4500); return false; } let j = null, dead = false; busy('Opening Setup\u2026'); try { j = await post13({ action: 'setupKey' }); } catch (e) { if (e.code === 'pass') return false; dead = true; LOG.warn('setup.sheet', errInfo(e)); } finally { busy(false); } if (j && j.error === 'no answer') dead = true;
    const own = listKeyEnc(), KE = [j && j.ok && keOk(j.ke) ? j.ke : null, own].filter(Boolean); /* (gap 4: the sheet's copy, then this phone's own) */ if (!KE.length && dead) { await ask('Setup can\u2019t open now', 'Setup can\u2019t open now. Your company\u2019s online sheet isn\u2019t answering, and this phone keeps no locked copy of the list\u2019s key. Open Setup on the phone where you used it before.', [{ label: 'OK', value: true, primary: true }]); return false; } if (!KE.length) { await ask('Setup can\u2019t open here', 'The online sheet has no locked key of this company list yet. Send the list once from the phone that made it.', [{ label: 'OK', value: true, primary: true }]); return false; }
    for (;;) {
      const p = await askPin('Setup', 'Type the admin PIN. It is asked each time.', { placeholder: 'The admin PIN', max: 64, text: true }); if (p == null) return false; busy('Checking\u2026'); let jwk = null, ke = null; try { for (const x of KE) { const k = await decPriv(x, p); if (k && jwkIsKey(k, S.team.key)) { jwk = k; ke = x; break; } } } finally { busy(false); } if (!jwk) { toast('Wrong admin PIN', 3500); continue; }
      const plain = S.onlineAdminKey || '', kept = S.setupAk ? await decPriv(S.setupAk, p) : null, ak = plain || (kept && kept.k) || ''; hide13('adminKey', { pub: S.team.key, priv: jwk }); hide13('onlineAdminKey', ak); admPinCache = p; setup13 = { t: 0 }; S.setupHere = true; if (keApart(S.team)) keepListKe(ke, S.team, true); /* (gap 4: the copy that opened is the one kept) */ if (ak) S.setupAk = await encPriv({ k: ak }, p); persist(); LOG.info('setup.open', { ak: !!ak });
      if (!pinLong(p)) { const n = await newPin13('Your PIN is short. Choose a new one'); if (n && admDraft && setupOn()) admDraft.newPin = n; } return setupOn(); // (gap 2: closed meanwhile, away)
    }
  }
  /** A new PIN, typed twice; null: not now. */
  async function newPin13(title) { for (;;) { const a = await askPin(title || 'New admin PIN', `${PIN_SAY}. It is asked only in Setup.`, { placeholder: PIN_SAY, max: 64, text: true }); if (a == null) return null; if (!pinLong(a)) { toast(`${PIN_SAY}, without spaces`, 3500); continue; } const b = await askPin('Repeat the new PIN', '', { placeholder: PIN_SAY, max: 64, text: true }); if (b == null) return null; if (a !== b) { toast('The two PINs do not match', 3000); continue; } toast('The new PIN takes effect when you tap Send to all phones', 4500); return a; } }
  /* (beta 7.86, the owner's settings gaps of 30 Dec 2026, 2) A phone can freeze an app in the background, and its timers with it: the time it went away is kept, and looked at as it comes back, before anything can be tapped. A clock put back by as much counts too. The timer stays for a phone that runs on. */
  const AWAY13 = 300000;
  /** Away for 5 minutes: Setup closes and forgets its keys. A Send that still runs is let finish first (admSave). */
  function setupAway() { if (!setup13) return; if (setup13.busy) { setup13.late = true; return; } setupShut(); if (!$('admin').hidden && admPg === 'setup') { admLeaveOk = true; closeSheet(); } }
  document.addEventListener('visibilitychange', () => { if (!setup13) return; clearTimeout(setup13.t); if (document.visibilityState === 'hidden') { if (!setup13.away) setup13.away = Date.now(); setup13.t = +setTimeout(setupAway, AWAY13); } else { const t = setup13.away; setup13.away = 0; if (t && Math.abs(Date.now() - t) >= AWAY13) setupAway(); } });
  /* (beta 7.86, the owner's settings gaps of 30 Dec 2026, 3) The sheet's Admin key of before the script v2.43.13 can still be readable on a phone: Admin home says so, with two ways out; it is never taken off without a tap (with an older script the app needs it). */
  const keyOpen13 = () => sheetV13() && !setupOn() && !!S.onlineAdminKey && admMode === 'manage';
  function key13Show() { $('a13Key').hidden = !keyOpen13(); $('a13KeyDev').textContent = DEV; $('a13KeyDrop').textContent = `Remove it from this ${DEV}`; }
  $('a13KeyLock').addEventListener('click', () => admShow('setup')); // (setupOpen keeps it only locked with the PIN)
  $('a13KeyDrop').addEventListener('click', () => { delete S.onlineAdminKey; S.setupAk = null; $('admWriteKey').value = ''; persist(); LOG.info('setup.ak.drop', {}); key13Show(); toast('Removed. Setup asks for it when it\u2019s needed.', 3000); });
  /** This phone is no admin's any more, or was signed out: it forgets every key of the sheet and of the list, readable or locked. */
  function keysGone13() { delete S.onlineAdminKey; S.setupAk = null; S.listKe = null; S.setupHere = false; $('admWriteKey').value = ''; }
  function admClose13() { setupShut(); if (!$('admin').hidden) { admLeaveOk = true; closeAll(); } }

  /* ---- 4.2 the pages ---- */
  /** The page of a group with the new script ('': not shown): the invites and team boxes gave way to Invite and People; lists stand with the rules, map packs and TomTom with the looks, the KMZ lock and the companies in Setup. */
  function pg13(g) {
    const p = g.dataset.admpg || ''; if (p === 'p13') return sheetV13() ? 'people' : ''; if (p === 'k13') return sheetV13() ? 'setup' : ''; if (!sheetV13()) return p; const h = admKeyOf(g);
    return g.id === 'admPeopleBox' || g.id === 'admTeamBox' || g.id === 'admInvBox' ? '' : g.id === 'admMapsBox' || h === 'Offline map packs' ? 'look' : /^Shared KMZ lock/.test(h) || h === 'Companies and vendors' ? 'setup' : p === 'lists' ? 'rules' : g.id === 'admCreditsBox' ? '' : p;
  }
  const A13_NAME = { people: 'People', rules: 'Rules and lists', look: 'Look and maps', approve: 'Approve a request', setup: 'Setup' }, A13_OLD = { admGoPeople: ['People and invites', 'Who joined, open invites, Stop'], admGoRules: ['Field rules', 'Spans, checklist, KMZ lock, permissions, credits'], admGoLook: ['Company look', 'Logos, form text, plan templates'] }, A13_NEW = { admGoPeople: ['People', 'By vendor: roles, tools. Admins and their phones'], admGoRules: ['Rules and lists', 'Spans, checklist, tools, dropdown lists'], admGoLook: ['Look and maps', 'Logos, form text, plan templates, map packs'] };
  function adm13Dress() {
    const on = sheetV13(); for (const [id, w] of Object.entries(on ? A13_NEW : A13_OLD)) { const t = $(id).querySelector('.t'); t.querySelector('b').textContent = w[0]; t.querySelector('span').textContent = w[1]; } $('a13Invite').hidden = $('a13Joined').hidden = !on; if (on) $('admHome').querySelector('.admrows').prepend($('a13Invite'), $('a13Joined')); else $('a13Keep').append($('a13Invite'), $('a13Joined')); $('admGoLists').hidden = on; $('admNotice').hidden = on; if (on) $('admGoLook').before($('admGoRules')); else $('admGoLook').after($('admGoRules')); ['a13VenBox', 'a13AdmBox', 'admKeys13'].forEach((id) => { $(id).hidden = !on; });
    [['admDriveKey', 'admPacksInfo'], ['admAreaSrc', 'admPacksInfo'], ['admDxfSeed', ''], ['admCefSeed', '']].forEach(([id]) => { const l = $(id).closest('label'); if (on && !s13Home.has(id)) { const m = document.createComment(id); l.before(m); s13Home.set(id, m); } if (on) $('admKeys13').appendChild(l); else if (s13Home.has(id)) s13Home.get(id).after(l); });
    $('adminTitle').textContent = 'Admin'; $('admPg13').textContent = on ? 'Older apps keep the rules of the list you sent last: send it once in a while.' : '';
  }
  /** Admin opens with this phone's pass: no PIN. */
  async function openAdmin13(pg) { if (!(await admEnsure())) return; admMode = 'manage'; admLeaveOk = false; admSnap = null; rule13Bad = ''; rule13Pend = null; rule13Re = false; adm13Dress(); $('admLock').hidden = true; $('admMain').hidden = true; openSheet('admin'); await admStart(); if (pg) admShow(pg); }
  $('a13Invite').addEventListener('click', () => guard(() => openInvite13(), 'Invite')); $('a13Joined').addEventListener('click', () => guard(async () => { await openInvite13(); $('i13JoinBox').scrollIntoView({ block: 'start' }); }, 'Just joined'));

  /* ---- 4.3 rules and looks: to the sheet as they are changed ---- */
  /** The sheet's rules, after the same checks as the signed list's (a bad value is left out, never half used); from the sheet named in the list only. */
  function rulesRead13(j, src) {
    keys13(j.ke13); if (typeof j.rulesSame === 'string' || !j.rules || typeof j.rules !== 'object' || !j.rulesH) { rule13Show(); return; } const v = {}; for (const k of RULE13) { if (!Object.prototype.hasOwnProperty.call(j.rules, k)) continue; const x = j.rules[k]; let ok = false; try { ok = x != null && ruleKind13(k, x) && ((k === 'cefLogo' && x === '') || validPol({ [k]: x })); } catch (e) { ok = false; } if (ok) v[k] = x; else LOG.warn('rule.bad', { k }); }
    const who = {}; if (j.rulesWho && typeof j.rulesWho === 'object') for (const k of RULE13) { const w = j.rulesWho[k]; if (w && typeof w === 'object') who[k] = { v: +w.v || 0, by: s100(w.by, 80), at: s100(w.at, 40) }; } const was = JSON.stringify((S.rules13 || {}).v || {}); S.rules13 = { src, h: s100(j.rulesH, 40), v, ...(j.rulesWho ? { who } : {}) }; refreshTypes(); if (was !== JSON.stringify(v)) { try { renderPoles(); } catch (e) { /* drawn later */ } if (form13 && !$('admMain').hidden && (admPg === 'rules' || admPg === 'look') && !rule13Diff().length && !$('admMain').contains(document.activeElement)) { admStart13(); return; } /* (another admin's change, nothing typed here: the page shows it) */ } rule13Show(); // (another longest span: the map again)
  }
  const ruleKind13 = (k, x) => (/^(maxSpan|angleDeg|autoGap|mloopLen)$/.test(k) ? typeof x === 'number' : /^(vendorRecords|siteRequired|userTpl)$/.test(k) ? typeof x === 'boolean' : /^(quality|cefLogo)$/.test(k) ? typeof x === 'string' : /^(inspTypes|poleTypes|detailItems)$/.test(k) ? Array.isArray(x) : typeof x === 'object' && !Array.isArray(x));
  const rule13Form = () => { const P = readPolDraft(); return { form: P.form || {}, logos: P.logos || {}, cefLogo: P.cefLogo || '', defects: P.defects, maxSpan: P.maxSpan, angleDeg: P.angleDeg, autoGap: P.autoGap, mloopLen: P.mloopLen, quality: P.quality, inspTypes: P.inspTypes, poleTypes: P.poleTypes || [], vendorRecords: P.vendorRecords !== false, siteRequired: !!P.siteRequired, boqLists: P.boqLists || {}, detailItems: P.detailItems || [] }; };
  /** What the form showed when it was filled, and the version of each item then. */
  let form13 = null; const form13Snap = () => { form13 = null; if (!sheetV13() || !admDraft || admMode === 'create') return; const W = (S.rules13 && S.rules13.src === sheetUrl() && S.rules13.who) || {}, at = {}, ver = {}; for (const [k, x] of Object.entries(rule13Form())) { at[k] = JSON.stringify(x); ver[k] = W[k] ? W[k].v : 0; } form13 = { at, ver }; };
  /** What the admin changed since: [item, value]. (Never against the rules in use: the form writes some a little otherwise, and a Sync meanwhile brings another admin's.) */
  const rule13Diff = () => { if (!form13) return []; const b = rule13Form(); return RULE13.filter((k) => k in b && form13.at[k] !== JSON.stringify(b[k])).map((k) => [k, b[k]]); };
  /** After a change on Rules and lists, or Look and maps: saved to the sheet a moment later. */
  function rule13Soon(any) { if (!sheetV13() || !admDraft || $('admMain').hidden || (!any && !/^(rules|look|all)$/.test(admPg))) return; clearTimeout(rule13T); rule13T = +setTimeout(() => { const a = document.activeElement; if (a && a.closest && a.closest('#admMain') && /^(TEXTAREA|INPUT)$/.test(a.tagName) && !/^(checkbox|radio|file)$/.test(a.type) && Date.now() - rule13Key < 1200) { rule13Soon(any); return; } guard(rule13Save, 'Not saved'); }, 700); }
  let rule13Key = 0; $('admMain').addEventListener('input', () => { rule13Key = Date.now(); });
  /* (beta 7.86, the owner's settings gaps of 30 Dec 2026, 5) What is typed in Admin and is not saved for everyone yet, by name: the rules, the permissions, the map packs. It is saved by itself when the signal (or the sheet) is back while Admin is open, on any of its pages; leaving with some of it left asks. */
  let rule13P = null, rule13Bad = '', rule13Pend = null, rule13Lv = false, rule13Re = false, rule13Esc = 0;
  function rule13Left() {
    if (!sheetV13() || admMode !== 'manage' || !admDraft || !form13 || $('admMain').hidden || !stack.includes('admin') || !admPass()) return [];
    const n = rule13Diff().map(([k]) => RULE_AT[k][1]); if (admDraft.perm && admDraft.perm.touched && permPayload()) n.push('User permissions'); if (JSON.stringify(parsePackLines($('admPacks').value).packs) !== JSON.stringify(admDraft.packs13 || [])) n.push('Offline map packs'); return [...new Set(n)];
  }
  window.addEventListener('online', () => { if (rule13Left().length) rule13Soon(true); });
  /** Leaving Admin with something left: with a signal it is saved first and nothing is asked; not saved: asked, by name. */
  async function rule13Leave() {
    if (rule13Lv) return; rule13Lv = true; try {
      for (let again = false; ; ) {
        clearTimeout(rule13T); let tm = 0; const t0 = Date.now(); await Promise.race([(async () => { if (rule13P) await rule13P; if (rule13Left().length && navigator.onLine && (again || !rule13Bad)) await rule13Save(); })(), new Promise((r) => { tm = setInterval(() => { if (Date.now() - t0 > 8000 && $('askBox').hidden) r(); }, 500); })]).finally(() => clearInterval(tm)); /* (a sheet that hangs: asked after 8 s; never over a question that is open) */
        if (stack[stack.length - 1] !== 'admin' || admPg !== 'home') return; const L = rule13Left(); if (!L.length) break;
        let tap = false; const t = () => { tap = true; }; $('askBox').addEventListener('click', t, true); const v = await ask('Not saved yet', `${L.join(', ')}.\n\n${!navigator.onLine ? 'There is no signal. Stay, and it saves by itself when the signal is back.' : `Not saved: ${rule13Bad || 'the online sheet isn\u2019t answering'}.`}`, [{ label: 'Stay', value: 'stay', esc: true }, { label: 'Leave without saving', value: 'go' }, { label: 'Try again', value: 'again', primary: true }]); $('askBox').removeEventListener('click', t, true); LOG.info('rule.leave', { n: L.length, v: v || 'stay' }); rule13Esc = v === 'stay' && !tap ? Date.now() : 0;
        if (v === 'go') { rule13Drop(); break; } if (v !== 'again') return; again = true;
      }
      if (stack[stack.length - 1] === 'admin') { admLeaveOk = true; closeSheet(); }
    } finally { rule13Lv = false; }
  }
  /** The question closed with the phone's Back, and Back pressed again right after it: the person wants out. It leaves, and says what was not saved. */
  function rule13Out() { const on = rule13Esc && Date.now() - rule13Esc < 3000, L = on ? rule13Left() : []; rule13Esc = 0; if (!L.length) return false; rule13Drop(); toast(`Not saved: ${L.join(', ')}`, 6000); return true; }
  /** Leave without saving: the permissions that waited for the next sync are let go too. */
  function rule13Drop() { clearTimeout(rule13T); form13 = null; if (admDraft && admDraft.perm) { admDraft.perm.touched = false; admDraft.perm.chg.clear(); } if (admDraft) admDraft.packs13 = parsePackLines($('admPacks').value).packs; if (rule13Pend) { S.permPend = rule13Pend.was; rule13Pend = null; persist(); } rule13Bad = ''; rule13Say(''); }
  /** One save at a time; what is changed meanwhile comes after it. */
  function rule13Save() { if (rule13P) { rule13Soon(true); return rule13P; } rule13P = rule13Run().finally(() => { rule13P = null; }); return rule13P; }
  async function rule13Run() {
    if (!admDraft || !admPass()) return; const L = rule13Diff(), perm = !!(admDraft.perm && admDraft.perm.touched), packs = parsePackLines($('admPacks').value).packs, pk = JSON.stringify(packs) !== JSON.stringify(admDraft.packs13 || []); if (!L.length && !perm && !pk) return; if (!navigator.onLine) { rule13Say('Connect first: what you typed is kept here and not saved yet.'); return; }
    rule13Say('Saving\u2026'); let bad = '', done = perm || pk ? 1 : 0; try {
      for (const [k, val] of L) { let j = await post13({ action: 'setRule', item: k, value: val, was: form13 ? form13.ver[k] || 0 : 0 }); if (!j.ok && j.error === 'changed') { j = await rule13Clash(k, val, j); if (!j) continue; } if (j.ok) { done++; rule13Put(k, j.value === undefined ? val : j.value, j); if (form13) { form13.at[k] = JSON.stringify(val); form13.ver[k] = j.v; } } else bad = j.error === 'too long' ? `${RULE_AT[k][1]} is too long to keep` : inv13Why(j); }
      if (perm) { const was = S.permPend || null, pay = permPayload(); if (!pay || await pushPermsToSheet(sheetUrl(), pay, true)) { admDraft.perm.touched = false; admDraft.perm.chg.clear(); rule13Pend = null; } else { if (!rule13Pend) rule13Pend = { was }; bad = 'the permissions were not taken'; } } if (pk) { if (await pushPacksToSheet(sheetUrl(), packs, true)) admDraft.packs13 = packs; else bad = 'the map packs were not taken'; }
    } catch (e) { bad = e.code === 'pass' ? '' : 'the online sheet isn\u2019t answering'; if (e.code === 'pass') return; }
    rule13Bad = bad;
    rule13Say(bad ? `Not saved: ${bad}. What you typed is kept here.` : done ? `Saved for everyone \u00b7 ${time13(new Date(now13()).toISOString())}` : ''); LOG.info('rule.save', { n: L.length, perm, pk, bad: !!bad }); if (rule13Re && stack.includes('admin') && !rule13Left().length) { rule13Re = false; const t = $('admSaved13').textContent; await admStart13(); rule13Say(t); } rule13Show(); if (perm || pk) cloudSync(true);
  }
  /** This phone uses it at once. j: the sheet's answer (v, by, at). */
  function rule13Put(k, val, j) { const R = S.rules13 && S.rules13.src === sheetUrl() ? S.rules13 : { src: sheetUrl(), h: '', v: {}, who: {} }; R.v = { ...R.v }; if (val === null || val === undefined) delete R.v[k]; else R.v[k] = val; R.who = { ...(R.who || {}), [k]: { v: j.v, by: s100(j.by, 80), at: s100(j.at, 40) } }; R.h = ''; S.rules13 = R; persist(); refreshTypes(); }
  /** Another admin changed it meanwhile: both shown, the admin chooses. */
  async function rule13Clash(k, val, j) {
    const say = (x) => { const t = typeof x === 'object' ? JSON.stringify(x) : x === true ? 'Yes' : x === false ? 'No' : String(x); return t.length > 120 ? `${t.slice(0, 117)}\u2026` : t; }, name = RULE_AT[k][1], mine = await ask(`${name}: changed meanwhile`, `${s100(j.by, 80)} changed it, ${time13(j.at)}.\n\nTheirs: ${say(j.value)}\nYours: ${say(val)}`, [{ label: 'Keep theirs', value: false }, { label: 'Use mine', value: true, primary: true }]);
    if (mine) return post13({ action: 'setRule', item: k, value: val, was: j.v }); rule13Put(k, j.value, j); if (form13) { const b = rule13Form(); if (k in b) form13.at[k] = JSON.stringify(b[k]); form13.ver[k] = j.v; } rule13Re = true; /* (the form shows theirs once nothing else waits in it) */ return null;
  }
  const rule13Say = (t) => { $('admSaved13').textContent = t; $('admSaved13').hidden = !t; };
  /** Under each item: who changed it, when, Undo. */
  function rule13Show() {
    if ($('admMain').hidden) return; document.querySelectorAll('#admMain .a13who').forEach((e) => e.remove()); if (!sheetV13()) return; const W = (S.rules13 && S.rules13.src === sheetUrl() && S.rules13.who) || {};
    for (const [k, [id, name]] of Object.entries(RULE_AT)) { const w = W[k]; if (!w || !w.v) continue; const el = $(id), lab = el.closest('label') || el, two = lab.parentElement.matches('.row, .pair, .opt2') ? lab.parentElement : null, at = two || lab, p = document.createElement('p'), b = document.createElement('button'); p.className = 'a13who'; p.dataset.rule = k; p.append(`${id === 'admBoqBox' || two ? `${name}: c` : 'C'}hanged by ${w.by || 'an admin'}, ${time13(w.at)} `); b.type = 'button'; b.className = 'linkbtn'; b.textContent = 'Undo'; b.dataset.undorule = k; b.setAttribute('aria-label', `Undo: ${name}`); p.appendChild(b); at.after(p); }
  }
  $('admMain').addEventListener('click', (ev) => { const b = ev.target.closest('[data-undorule]'); if (!b) return; ev.stopPropagation(); guard(async () => {
    if (!navigator.onLine) { toast('Connect first', 3000); return; } const k = b.dataset.undorule, w = ((S.rules13 && S.rules13.who) || {})[k]; let j; busy('Undoing\u2026'); try { j = await post13({ action: 'undoRule', item: k, was: w ? w.v : 0 }); } finally { busy(false); }
    if (j.ok || j.error === 'changed') { rule13Put(k, j.value, j); admStart13(); toast(j.ok ? `${RULE_AT[k][1]}: the value before is back` : `${s100(j.by, 80)} changed it meanwhile: this is theirs`, 4000); } else toast(j.error === 'no undo' ? 'There is no earlier value to go back to' : `Not undone: ${inv13Why(j)}`, 4500);
  }, 'Not undone'); });
  /** The form again from the rules in use, the page kept. */
  function admStart13() { const pg = admPg, y = $('admin').querySelector('.body').scrollTop; return admStart().then(() => { admShow(pg); $('admin').querySelector('.body').scrollTop = y; }); }

  /* ---- 4.2, 4.5 People ---- */
  async function people13Load() { if (!navigator.onLine) { people13Show(); return; } try { const [c, p, cr] = await Promise.all([post13({ action: 'teamCoords', tv: 4 }), post13({ action: 'adminPhones' }), post13({ action: 'credits' })]); if (cr.ok && Array.isArray(cr.users)) { crOn = !!cr.on; if (crOn) crUsers = cr.users.filter((u) => u && typeof u.email === 'string').slice(0, 3000).map((u) => ({ email: s100(u.email, 120).toLowerCase(), company: s100(u.company), credits: +u.credits || 0, used: +u.used || 0, bal: +u.bal || 0, unl: !!u.unl, until: s100(u.until, 10) })); } if (c.ok) adm13D.cos = c.cos || []; if (p.ok) { adm13D.admins = p.admins || []; adm13D.phones = p.phones || []; adm13D.must = !!p.must; } for (const co of adm13D.open) await people13One(co); } catch (e) { return; } people13Show(); }
  async function people13One(co) { const r = await post13({ action: 'people', company: co }).catch(() => null); if (r && r.ok) adm13D.people[co] = r.people || []; }
  /** An admin's tools of a person: the sheet's row, else what a user not listed has. */
  const tools13 = (e) => { const L = (S.cloud && S.cloud.src === sheetUrl() && S.cloud.perms) || [], r = L.find((x) => x.e === e); return (r && r.f) || {}; };
  function people13Show() {
    if (!sheetV13() || $('a13VenBox').hidden) return; const e = tmEsc, lim = !!(S.cloud && S.cloud.permsOn === true) || (!!listPerms() && listPerms().on && !(S.cloud && S.cloud.permsOn === false)), A = adminCoSet(), cos = (adm13D.cos || []).filter((c) => !A.has(normCo(c.company)));
    $('a13Ven').innerHTML = cos.map((c) => { const u = (c.users || []).filter((x) => x.role === 'Coordinator'), m = u.find((x) => x.email === c.coord) || u[0], open = adm13D.open.has(c.company), P = adm13D.people[c.company] || []; return `<div class="t13p" data-co="${e(c.company)}"><div class="h"><span class="t"><b>${e(c.company)}</b><small>${e(m ? `Coordinator: ${m.name || m.email}` : 'No coordinator yet')}</small></span><button class="btn sm" type="button" data-open="1" aria-expanded="${open}">${open ? 'Less' : 'People'}</button></div>${!open ? '' : P.length ? P.map((x) => person13(x, c, lim)).join('') : '<p class="t13no">Nobody joined yet.</p>'}</div>`; }).join('') || '<p class="t13no">No vendor yet. Invite \u203a One vendor adds one.</p>';
    const on = new Map(); (adm13D.phones || []).forEach((p) => { const L = on.get(p.email) || []; L.push(p); on.set(p.email, L); }); const here = new Set((adm13D.admins || []).map((u) => u.e)), gone = [...on.keys()].filter((m) => !here.has(m));
    const phones = (L, act) => (L || []).filter((p) => p.active).map((p) => `<div class="h"><span class="t"><small>${e(`${p.phone}${p.me ? ' (this phone)' : ''} \u00b7 last seen ${agoText(p.seen)}`)}</small></span>${act ? `<button class="btn sm" type="button" data-out="${e(p.phone)}">Sign out</button>` : ''}</div>`).join('');
    $('a13Adm').innerHTML = (adm13D.admins || []).map((u) => `<div class="t13p"><div class="h"><span class="t"><b>${e(u.n || u.e)}</b><small>${e([u.e, jobKeys(u.j).map((k) => JOB_NAME[k]).join(', ')].filter(Boolean).join(' \u00b7 '))}</small></span></div>${phones(on.get(u.e), true) || '<p class="t13no">On no phone yet. Invite \u203a An admin.</p>'}</div>`).join('')
      + gone.map((m) => `<div class="t13p a13gone" data-gone="${e(m)}"><b>${e((on.get(m)[0] || {}).name || m)} is no longer an admin</b><p>Their phones are refused already. What is left to do:</p><ul>${adm13D.must ? '' : '<li>In the sheet\u2019s Settings tab, put <b>Yes</b> at \u201cAdmin phones must be confirmed\u201d, once every admin has confirmed.</li>'}<li>If they ever opened Setup: put a new Admin key in the sheet\u2019s Settings tab and type it in Setup, and change the admin PIN there.</li></ul></div>`).join('') || '<p class="t13no">The Admin users tab is empty.</p>';
    $('a13Stop').hidden = !(adm13D.admins || []).length; $('a13Sheet').hidden = !(S.cloud && S.cloud.sheetLink);
  }
  function person13(x, c, lim) {
    const e = tmEsc, f = tools13(x.e), cr = crOn && crUsers.find((y) => y.email === x.e), st = (k) => (typeof f[k.k] === 'boolean' ? f[k.k] : k.on);
    return `<div class="a13per" data-e="${e(x.e)}" data-n="${e(x.n || x.e)}"><span class="t"><b>${e(x.n || x.e)}</b><small>${e([x.role === 'coord' ? 'Coordinator' : x.role === 'fp' ? 'Field partner' : 'No role yet', x.e, cr ? crStatus(cr) : ''].filter(Boolean).join(' \u00b7 '))}</small></span>${x.role === 'coord' ? '' : `<div class="permf" role="group" aria-label="${e(`What ${x.n || x.e} may do`)}">${PERM_SET.filter(permShown).map((k) => `<button type="button" class="chip small" data-tool="${k.k}" aria-pressed="${st(k)}" title="${e(`${k.n}: ${k.d}`)}">${e(k.n)}</button>`).join('')}</div>${lim ? '' : '<small class="t13no">The tools count once \u201cLimit what users may do\u201d is on (Rules and lists).</small>'}`}<div class="row">${x.role === 'coord' ? '<button class="btn sm" type="button" data-to="fp">Make field partner</button>' : '<button class="btn sm" type="button" data-to="coord">Make coordinator</button>'}${x.role ? '' : '<button class="btn sm" type="button" data-to="fp">Make field partner</button>'}${cr ? '<button class="btn sm" type="button" data-cred="1">Credits</button>' : ''}<button class="btn sm danger" type="button" data-to="">Remove</button></div></div>`;
  }
  $('a13Ven').addEventListener('click', (ev) => guard(async () => {
    const card = ev.target.closest('[data-co]'), co = card && card.dataset.co, b = ev.target.closest('button'); if (!b) return; if (b.dataset.open) { if (adm13D.open.has(co)) adm13D.open.delete(co); else { adm13D.open.add(co); busy('Reading\u2026'); try { await people13One(co); } finally { busy(false); } } people13Show(); return; }
    if (!navigator.onLine) { toast('Connect first', 3000); return; } const P = b.closest('[data-e]'), who = P && P.dataset.e, n = P && P.dataset.n; if (!who) return;
    if (b.dataset.tool) { const k = b.dataset.tool, v = b.getAttribute('aria-pressed') !== 'true', cur = {}; PERM_SET.filter(permShown).forEach((x) => { const y = P.querySelector(`[data-tool="${x.k}"]`); cur[x.k] = x.k === k ? v : y.getAttribute('aria-pressed') === 'true'; }); let j; busy('Saving\u2026'); try { j = await post13({ action: 'setPerms', users: [{ e: who, c: co, f: cur }] }); } finally { busy(false); } if (j.ok) { const L = S.cloud.perms || (S.cloud.perms = []), r = L.find((x) => x.e === who); if (r) r.f = { ...r.f, ...cur }; else L.push({ e: who, c: co, f: cur, at: '', n: '' }); persist(); people13Show(); } else toast(`Not saved: ${inv13Why(j)}`, 4500); return; }
    if (b.dataset.cred) { const c = crUsers.find((y) => y.email === who); if (c) await creditsEdit(c); people13Show(); return; }
    if ('to' in b.dataset) { const to = b.dataset.to, c = (adm13D.cos || []).find((x) => x.company === co) || {}, main = c.coord === who; if (!(await ask(to === 'coord' ? 'Make coordinator?' : to === 'fp' ? 'Make field partner?' : `Remove ${n}?`, to === 'coord' ? `${n} can then invite people of ${co}, set its logo and plan style, and manage its field partners.` : to === 'fp' ? `${n} no longer invites or manages people of ${co}.${main ? ' Another coordinator becomes the main one, if there is one.' : ''}` : `They leave ${co}\u2019s team. Their phone can still read its sites until the company gets a new key (Just joined \u203a Undo gives one).`, [{ label: 'Cancel', value: false }, { label: to === 'coord' ? 'Make coordinator' : to === 'fp' ? 'Make field partner' : 'Remove', value: true, primary: true }]))) return;
      let j; busy('Saving\u2026'); try { j = await post13({ action: 'personRole', company: co, who, role: to }); } finally { busy(false); } if (!j.ok) { toast(`Not saved: ${inv13Why(j)}`, 4500); return; } adm13D.people[co] = j.people || []; toast('Saved', 2500); await people13Load(); }
  }, 'Not saved'));
  $('a13Adm').addEventListener('click', (ev) => guard(async () => { const b = ev.target.closest('[data-out]'); if (!b) return; const w = b.dataset.out, me = (adm13D.phones || []).some((p) => p.phone === w && p.me); if (!(await ask('Sign out this phone?', `${w} stops being an admin\u2019s phone at once${me ? '. It is this phone: confirm your email again to go on' : ''}. Its projects stay on it.`, [{ label: 'Cancel', value: false }, { label: 'Sign out', value: true, primary: true }]))) return; let j; busy('Signing out\u2026'); try { j = await post13({ action: 'phoneOut', phone: w }); } finally { busy(false); } toast(j.ok ? 'Signed out' : `Not done: ${inv13Why(j)}`, 3500); if (me && j.ok) { admOut('out'); return; } await people13Load(); }, 'Not signed out'));
  $('a13Sheet').addEventListener('click', () => { if (S.cloud && S.cloud.sheetLink) openExternal(S.cloud.sheetLink); });

  /* ---- 4.6 the approval QR of an admin's phone: signed with this phone's own key; a vendor's phone knows its public half from the sheet ---- */
  const myPhone13 = () => { const P = admPass(); return P ? String(P.phone || '').split(' ')[0] : ''; };
  async function signAppr13(body) { const k = await apprKey13(); return b64u.enc(new Uint8Array(await crypto.subtle.sign(SIG, k.priv, enc8(body)))); }
  /** The public key that must have signed an approval QR of phone p, or '' (not known here yet). */
  async function apprPub13(p) { const x = ((S.apk && S.apk.src === sheetUrl() && S.apk.k) || []).find((y) => y.i === p); return x ? x.k : p && p === myPhone13() ? apprKeyPub() : ''; }

  /* beta 3.3 (QA-08): the admin phone: every company's coordinators (the online sheet's Team tab), Approve or Decline */
  let admCoords = null, admCos = null; // ((beta 7.24, team setup) admCos: each company, sheet v2.43.8)
  async function admTeamCall(body) {
    if (!sheetUrl() || !admKeyed()) throw new Error('set the online sheet and its Admin key first (above)');
    let j; try { j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...admBody({}), ...body }) }); } catch (e) { throw new Error(`the online sheet did not answer (${e.message || e})`); }
    if (!j || !j.ok) throw new Error(j && j.error === 'key' ? 'the online sheet did not accept the Admin key' : j && j.error === 'action' ? `the online sheet’s script is older than ${/^(teamCoordReplace|teamCap)$/.test(body.action) ? 'v2.43.8' : 'v2.43.2'}: update it` : (j && j.error) || 'no answer');
    return j;
  }
  function renderAdmCoords() {
    const L = admCoords || [], st = (c) => (c.approved === 'yes' ? 'Approved' : c.approved === 'no' ? 'Declined' : 'Asking');
    $('admTeamList').innerHTML = !L.length ? '<p class="hint" style="margin:0">No coordinators in the Team tab yet.</p>' : L.slice().sort((a, b) => (a.approved === '' ? 0 : 1) - (b.approved === '' ? 0 : 1) || String(a.company).localeCompare(String(b.company))).map((c) => `<div class="tmrow"><span class="t"><b>${tmEsc(c.name || c.email)}</b><small>${tmEsc([c.company, c.email, c.teamOn ? '' : 'Team off for this company'].filter(Boolean).join(' · '))}</small></span><span class="b"><span class="tmst ${c.approved === 'yes' ? 'in' : c.approved === 'no' ? 'declined' : 'asked'}">${st(c)}</span>${c.approved !== 'yes' ? `<button class="btn sm primary" type="button" data-cset="1" data-co="${tmEsc(c.company)}" data-e="${tmEsc(c.email)}">Approve</button>` : ''}${c.approved !== 'no' ? `<button class="btn sm" type="button" data-cset="0" data-co="${tmEsc(c.company)}" data-e="${tmEsc(c.email)}">${c.approved === 'yes' ? 'Remove' : 'Decline'}</button>` : ''}</span></div>`).join('');
    renderAdmCos(); // (beta 7.24, team setup)
  }
  /* (beta 7.24, team setup) Administration → Team coordinators, each company (sheet v2.43.8): its Coordinator link and Field partner link
     (the owner: "a link from coordinator can select either coordinator or field partner while link for field partner only automatically
     select field partner"), Replace its coordinator ("Allow the Globe as supper admin, replacing the coordinator as necessary"), and what
     its coordinators may give their users (a chip per feature: dark green = they may give it). */
  async function admTeamRead() { const j = await admTeamCall({ action: 'teamCoords', tv: 3 }); admCoords = j.coords || []; admCos = Array.isArray(j.cos) ? j.cos : null; }
  function renderAdmCos() {
    const box = $('admTeamCos'); if (!box) return;
    const L = admCos || [], e = tmEsc;
    box.hidden = !admCos;
    box.innerHTML = !L.length ? '<p class="hint" style="margin:0">No vendor company in the CompanyKeys tab yet (run makeCompanyKeys in the sheet).</p>' : L.map((c) => {
      const coord = c.coord ? ((c.users || []).find((u) => u.email === c.coord) || {}).name || c.coord : '';
      return `<div class="permu" role="listitem" data-co="${e(c.company)}"><div class="permh"><b>${e(c.company)}</b><small>${e([c.teamOn ? 'Team on' : 'Team off (CompanyKeys → Team)', coord ? `coordinator: ${coord}` : 'no coordinator yet: the first user who confirms their email', `${(c.users || []).length} in the Team tab`].join(' · '))}</small></div>`
        + `<div class="row wrap"><button class="btn sm" type="button" data-lk="coord">Coordinator link</button><button class="btn sm" type="button" data-lk="fp">Field partner link</button><button class="btn sm" type="button" data-rep="1">${c.coord ? 'Replace the coordinator' : 'Name the coordinator'}</button></div>`
        + `<div class="permf" role="group" aria-label="${e(`What the coordinators of ${c.company} may give`)}"><small class="capl">Its coordinators may give:</small>${PERM_SET.filter(permShown).map((x) => `<button type="button" class="chip small" data-cap="${x.k}" aria-pressed="${(c.cap || {})[x.k] !== false}" title="${e(`${x.n}: ${x.d}`)}">${e(x.n)}</button>`).join('')}</div></div>`;
    }).join('');
  }
  $('admTeamCos').addEventListener('click', (ev) => {
    const b = ev.target.closest('button'), card = b && b.closest('[data-co]'), c = card && (admCos || []).find((x) => x.company === card.dataset.co); if (!c) return;
    if (b.dataset.lk) guard(async () => { // a Coordinator or Field partner link of this company (an invite the sheet keeps, 14 days)
      if (!c.teamOn && !(await ask('Team is off', `Team is not switched on for ${c.company} (the sheet's CompanyKeys → Team). Make the link anyway? The role is set once Team is on and the user confirms their email.`, [{ label: 'Cancel', value: false }, { label: 'Make the link', value: true, primary: true }]))) return;
      qrBegin(`${b.dataset.lk === 'coord' ? 'Coordinator' : 'Field partner'} link · ${c.company}`);
      const r = await sheetInvite([c.company], b.dataset.lk);
      if (!r.code) { qrEnd(); await ask('No link made', `The online sheet did not make the link: ${r.why}.`, [{ label: 'OK', value: true, primary: true }]); return; }
      LOG.info('team.admin.link', { role: b.dataset.lk, kept: r.role || '' });
      await showTeamQr(undefined, [c.company], r.code, '', null, r.inv, r.role === b.dataset.lk ? b.dataset.lk : '');
    }, 'No link made');
    else if (b.dataset.rep) guard(async () => { // the super admin names or replaces the company's coordinator
      const opts = (c.users || []).filter((u) => u.email !== c.coord).map((u) => [u.email, `${u.name || u.email} · ${u.role}${u.name ? ` · ${u.email}` : ''}`]).concat([['__type', 'Someone else (type their email)…']]);
      let to = await pickFrom(c.coord ? 'Replace the coordinator' : 'Name the coordinator', `${c.company}: who is its coordinator?${c.coord ? ` ${c.coord} becomes a field partner in the new one's team, and their field partners move to the new one.` : ''} The same as typing the email in the sheet's CompanyKeys → Coordinator.`, opts);
      if (to == null) return;
      if (to === '__type') { to = await askPin('The new coordinator', 'Their email, as in their Your details (they confirm it with Google or a code).', { placeholder: 'name@company.com', plain: true }); if (to == null) return; }
      to = String(to).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) { toast('That is not an email', 3000); return; }
      busy('Saving in the online sheet…'); try { await admTeamCall({ action: 'teamCoordReplace', company: c.company, from: c.coord || '', to }); await admTeamRead(); } finally { busy(false); }
      renderAdmCoords(); toast(`${to} is the coordinator of ${c.company}.`, 4000); LOG.info('team.admin.replace', { had: !!c.coord });
    }, 'Not saved');
    else if (b.dataset.cap) guard(async () => { // what its coordinators may give: off = No in the company's row of User permissions
      const k = b.dataset.cap, may = (c.cap || {})[k] !== false;
      busy('Saving in the online sheet…'); try { const j = await admTeamCall({ action: 'teamCap', company: c.company, f: { [k]: may ? false : null } }); c.cap = j.cap || {}; } finally { busy(false); }
      renderAdmCos(); LOG.info('team.admin.cap', { k, may: !may });
    }, 'Not saved');
  });
  $('admTeamLoad').addEventListener('click', () => guard(async () => {
    busy('Reading the coordinators…'); try { const j = await admTeamCall({ action: 'teamCoords', tv: 3 }); admCoords = j.coords || []; admCos = Array.isArray(j.cos) ? j.cos : null; } finally { busy(false); }
    renderAdmCoords(); LOG.info('team.admin.list', { n: admCoords.length, asking: admCoords.filter((c) => c.approved === '').length });
  }, 'Not read'));
  $('admTeamList').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-cset]'); if (!b) return;
    guard(async () => {
      const yes = b.dataset.cset === '1', who = b.dataset.e;
      if (!yes && !(await ask(b.textContent === 'Remove' ? 'Remove this coordinator?' : 'Decline?', `${who} (${b.dataset.co}) ${b.textContent === 'Remove' ? 'stops being a coordinator at the next sync of their phone: no team and no mailbox' : 'will not be a coordinator'}. You can approve again later.`, [{ label: 'Cancel', value: false }, { label: b.textContent, value: true, primary: true }]))) return;
      busy('Saving in the online sheet…'); try { await admTeamCall({ action: 'teamCoordSet', company: b.dataset.co, email: who, approve: yes }); await admTeamRead(); } finally { busy(false); }
      renderAdmCoords(); toast(yes ? `${who} is approved as coordinator.` : `${who} is not a coordinator.`, 4000); LOG.info('team.admin.set', { yes });
    }, 'Not saved');
  });
  $('tmCoList').addEventListener('click', (ev) => {
    const j = ev.target.closest('[data-join]'), l = ev.target.closest('[data-leave]');
    if (j) tmDo('Asking to join…', () => tmPost('teamJoin', { name: (S.user && S.user.name) || '', coordinator: j.dataset.join }));
    else if (l) guard(async () => {
      const t = tmSnap(), c = ((t && t.coordinators) || []).find((x) => x.email === l.dataset.leave), st = (((t && t.myTeams) || []).find((x) => x.coordinator === l.dataset.leave) || {}).status;
      if (st === 'in' && !(await ask(`Leave ${(c && c.name) || 'this'} team?`, `You stop getting projects from this coordinator. Projects already on this ${DEV} stay here; next, you can send the tasks you have not finished back to the coordinator.`, [{ label: 'Cancel', value: false }, { label: 'Leave the team', value: true, primary: true }]))) return;
      if (st === 'in' && !(await mbxLeaveSend(l.dataset.leave))) return; // v2.43 beta 2
      await tmDo('Leaving the team…', () => tmPost('teamLeave', { coordinator: l.dataset.leave }));
    }, 'Not left');
  });
  $('tmMemList').addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-accept]'), d = ev.target.closest('[data-decline]'), r = ev.target.closest('[data-remove]');
    if (a) tmDo('Accepting…', () => tmPost('teamAnswer', { member: a.dataset.accept, accept: true }));
    else if (d) tmDo('Declining…', () => tmPost('teamAnswer', { member: d.dataset.decline, accept: false }));
    else if (r) guard(async () => {
      if (!(await ask('Remove from your team?', 'He no longer gets projects from you. His phone stops getting the mailbox at its next sync; to shut it out at once, change the mailbox key after this.', [{ label: 'Cancel', value: false }, { label: 'Remove', value: true, primary: true }]))) return;
      await tmDo('Removing…', () => tmPost('teamRemove', { member: r.dataset.remove }));
      if (S.mbx && await ask('Change the mailbox key now?', 'Everyone still in a team of your company gets the new key at their next sync.', [{ label: 'Later', value: false }, { label: 'Change key', value: true, primary: true }])) await mbxRekeyRun();
    }, 'Not removed');
  });

  /* ---- the mailbox (the contractor's own script) ---- */
  const MBX_WHY = { key: 'the mailbox did not accept the key (tap Sync in Team; a coordinator may have changed it)', box: 'the mailbox did not accept this email', tid: 'bad transfer id', size: 'the file is too big for one call', parts: 'the file did not arrive complete', meta: 'the file details are too long', id: 'that file is not in the mailbox',
    // beta 3.3 (QA-10): Google's limits and the mailbox's own answers, in plain words (full: see mbxWhy)
    rate: 'Google is limiting how fast the mailbox can work right now. It was tried again several times; try again in a few minutes',
    nojson: 'Google is busy: try again in a minute',
    busy: `the mailbox is busy with another ${DEVO}: try again in a minute`,
    drive: 'Google Drive did not answer the mailbox: try again in a minute',
    server: 'the mailbox script ran into an error: try again; if it happens again, send the App log (Settings → App log)',
    gone: 'that file is no longer in the mailbox (it was taken back, picked up, or cleared after 7 days)',
    closed: 'that send is closed: it was taken back or already picked up',
    unclaimed: 'the mailbox is not set up to the end: the coordinator who set it up taps Check and save in Settings → Team',
    picked: 'that send was already picked up' };
  /** beta 3.3 (QA-10): the words for a mailbox answer. full: who frees the space, by name. */
  function mbxWhy(code) {
    if (code === 'full') {
      const by = S.mbx && S.mbx.setBy ? (tmNameOf(S.mbx.setBy) || S.mbx.setBy) : '';
      return `the mailbox's Google Drive is full: ${by ? `${by}, who set up the mailbox, frees` : 'the coordinator who set up the mailbox frees'} space in that Google account${S.mbx && S.mbx.account ? ` (${S.mbx.account})` : ''}: Drive, Gmail or Photos, then try again`;
    }
    return MBX_WHY[code] || code || 'the mailbox did not answer';
  }
  async function mbxPost(url, action, body, ms) {
    let j;
    try { j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ [MBX_ACT]: action, ...(body || {}) }) }, undefined, ms); }
    catch (x) { // beta 3.3 (QA-10): Google's own error pages (too many scripts at once…) are not JSON: never their raw text
      if (x instanceof SyntaxError || /JSON|Unexpected token|Unexpected end/i.test(String((x && x.message) || x))) { const e = new Error(MBX_WHY.nojson); e.code = 'nojson'; throw e; }
      throw x;
    }
    if (!j || typeof j !== 'object') { const e = new Error(MBX_WHY.nojson); e.code = 'nojson'; throw e; }
    if (!j.ok) { const code = j.error; const e = new Error(mbxWhy(code)); e.code = code; throw e; }
    return j;
  }
  const mbxRid = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  async function mbxSha(u8) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', u8)); return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join(''); }
  function mbxB64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  /** The bytes straight to Google through an upload address the mailbox opened (no Google key on the phone). */
  async function mbxDirect(url, key, box, tid, data) {
    const s = await mbxPost(url, 'session', { k: key, box, tid, size: data.length, origin: location.origin });
    const r = await withTimeout(fetch(s.url, { method: 'PUT', headers: { 'Content-Range': `bytes 0-${data.length - 1}/${data.length}` }, body: data }), 60000, 'Google did not answer');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  }
  /** One small test file the way real updates will travel, read back and deleted. step(ok, text) reports each part. */
  async function mbxTest(url, key, step) {
    const box = tmEmail() || 'check', data = crypto.getRandomValues(new Uint8Array(65536)), sha = await mbxSha(data);
    let tid = `chk${Date.now().toString(36)}${mbxRid(6)}`, how = 'direct';
    try { await mbxDirect(url, key, box, tid, data); }
    catch (e) { // Google refused the direct send here (or its answer was lost): start again through the script, under a new id
      LOG.warn('mbx.direct', { msg: String(e.message || e).slice(0, 120) }); how = 'script';
      await mbxPost(url, 'cancel', { k: key, box, tid }).catch(() => {});
      tid = `chk${Date.now().toString(36)}${mbxRid(6)}`;
      await mbxPost(url, 'put', { k: key, box, tid, n: 1, data: mbxB64(data) });
    }
    step(true, how === 'direct' ? 'Test file sent straight to Google' : `Test file sent through the mailbox script (Google refused the direct send on this ${DEV}; the app will use this way)`);
    await mbxPost(url, 'done', { k: key, box, tid, meta: { kind: 'check', from: box, sha256: sha, size: data.length } });
    const L = await mbxPost(url, 'list', { k: key, box }), m = (L.items || []).find((x) => x.tid === tid);
    if (!m) throw new Error('the test file did not show in the mailbox');
    const parts = (m.parts || []).slice().sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const bufs = []; for (const p of parts) { const g = await mbxPost(url, 'get', { k: key, id: p.id }); bufs.push(b64ToBytes(g.data)); }
    const got = new Uint8Array(bufs.reduce((n, b) => n + b.length, 0)); let o = 0; bufs.forEach((b) => { got.set(b, o); o += b.length; });
    const same = (await mbxSha(got)) === sha;
    step(same, same ? 'Read back through the mailbox, identical' : 'Read back, but it was not identical');
    await mbxPost(url, 'picked', { k: key, box, tid });
    step(true, 'Deleted for good');
    if (!same) throw new Error('the test file came back different');
    return how;
  }
  function mbxShow(res) { $('mbxRes').hidden = !res.length; $('mbxRes').innerHTML = res.map(([ok, t]) => `<div><span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'}</span><span>${tmEsc(t)}</span></div>`).join(''); }
  $('tmMbxSetup').addEventListener('click', () => {
    const t = tmSnap(), link = (t && t.scriptLink) || '';
    $('mbxScript').hidden = !/^https:\/\//.test(link); if (link) /** @type {HTMLAnchorElement} */ ($('mbxScript')).href = link;
    $('mbxNoScript').hidden = /^https:\/\//.test(link);
    /** @type {HTMLInputElement} */ ($('mbxUrl')).value = (S.mbx && S.mbx.url) || ''; mbxShow([]); $('mbxErr').hidden = true;
    openSheet('mbxSheet');
  });
  $('mbxScript').addEventListener('click', (ev) => { if (NATIVE) { ev.preventDefault(); openExternal(/** @type {HTMLAnchorElement} */ ($('mbxScript')).href); } });
  $('mbxSave').addEventListener('click', () => guard(async () => {
    const url = /** @type {HTMLInputElement} */ ($('mbxUrl')).value.trim(), res = [], step = (ok, t) => { res.push([ok, t]); mbxShow(res); };
    $('mbxErr').hidden = true; mbxShow([]);
    if (!depOf(url)) { $('mbxErr').textContent = 'Paste the Web app URL from the deployment: it starts with https://script.google.com/macros/s/ and ends with /exec.'; $('mbxErr').hidden = false; return; }
    if (!tmVerified() || tmRole() !== 'Coordinator') { $('mbxErr').textContent = words13('Only a coordinator with a confirmed email sets up the mailbox (Settings → Team).'); $('mbxErr').hidden = false; return; }
    busy('Checking the mailbox…');
    try {
      const key = (S.mbx && S.mbx.url === url && S.mbx.key) || mbxRid(32);
      const h = await mbxPost(url, 'hello', { k: key });
      if (h.app !== 'G-eSAA mailbox') throw new Error('that address is not a G-eSAA mailbox script');
      if (h.claimed && !h.keyOk) throw new Error('this mailbox was already set up with another key. If it is your company’s, run resetKey in its script (pick it in the function box, then Run), and Check and save again');
      if (!h.claimed) await mbxPost(url, 'claim', { k: key });
      step(true, 'Reached the mailbox');
      busy('Sending a test file…');
      const how = await mbxTest(url, key, step);
      busy('Saving it for your company…');
      await tmPost('mailboxSet', { url, key, account: '' });
      S.mbx = { url, key, account: '', setBy: (S.user && S.user.name) || '', checked: new Date().toISOString(), src: sheetUrl(), how }; persist();
      step(true, 'Saved for your company: your coordinators and field partners get it at their next sync');
      LOG.info('mbx.setup', { how });
      await tmLoad().catch(() => {});
      renderTeam(); toast('The mailbox is ready.', 4000);
    } catch (e) { step(false, `Stopped: ${e.message || e}`); LOG.warn('mbx.setup.fail', { code: e.code || '', msg: String(e.message || e).slice(0, 120) }); }
    finally { busy(false); }
  }, 'Mailbox not saved'));
  $('tmMbxCheck').addEventListener('click', () => guard(async () => {
    if (!S.mbx) return;
    busy('Checking the mailbox…');
    try {
      const h = await mbxPost(S.mbx.url, 'hello', { k: S.mbx.key });
      if (!h.keyOk) throw new Error('the mailbox key changed: tap Sync, then Test the mailbox again');
      const res = [], how = await mbxTest(S.mbx.url, S.mbx.key, (ok, t) => res.push([ok, t]));
      let space = '';
      try { const q = await mbxPost(S.mbx.url, 'space', { k: S.mbx.key }); if (q.limit) space = ` Drive space: ${(q.usage / 1073741824).toFixed(1)} of ${(q.limit / 1073741824).toFixed(0)} GB used.`; } catch (e) { space = ''; }
      S.mbx.checked = new Date().toISOString(); S.mbx.how = how; persist(); renderTeam();
      toast(`The mailbox works: ${how === 'direct' ? 'sending straight to Google' : 'sending through the mailbox script'}.${space}`, 6000);
    } catch (e) { tmFail(e); } finally { busy(false); }
  }, 'Mailbox not checked'));
  async function mbxRekeyRun() {
    if (!S.mbx) return;
    busy('Changing the mailbox key…');
    try {
      const nk = mbxRid(32), old = S.mbx.key;
      await mbxPost(S.mbx.url, 'rekey', { k: old, nk });
      try { await tmPost('mailboxKey', { key: nk }); }
      catch (e) { await mbxPost(S.mbx.url, 'rekey', { k: nk, nk: old }).catch(() => {}); throw e; } // the sheet keeps the old key: so does the mailbox
      S.mbx.key = nk; persist(); LOG.info('mbx.rekey', {}); toast('Key changed. Your teams get the new one at their next sync.', 5000);
      await tmLoad().catch(() => {}); renderTeam();
    } catch (e) { tmFail(e); } finally { busy(false); }
  }
  // a field partner's phone takes the mailbox (or a changed key) at start, as it takes the sites from the online sheet
  setTimeout(() => { if (tmOn() && tmVerified() && navigator.onLine !== false) tmLoad().then(() => { renderTeamRow(); mbxStartCheck().catch(() => {}); }, (e) => LOG.info('team.start', { code: e.code || '' })); }, 6000); // (beta 2: then what waits in the mailbox)
  $('tmMbxRekey').addEventListener('click', () => guard(async () => {
    if (!(await ask('Change the mailbox key?', 'Use this after removing someone from a team. Everyone still in a team of your company gets the new key at their next sync; a phone that was removed can no longer reach the mailbox.', [{ label: 'Cancel', value: false }, { label: 'Change key', value: true, primary: true }]))) return;
    await mbxRekeyRun();
  }, 'Key not changed'));
