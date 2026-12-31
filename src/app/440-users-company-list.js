  /* ================= you + company list ================= */
  /* Everyone enters their name, mobile, email and company once. Company names come from a list kept by an admin on
     the admin's own phone. The list travels offline (QR code or a small file) and is signed with the admin's key, so a
     phone accepts later updates only from an admin already on its list. Nothing is uploaded anywhere. */
  /** A list must be well formed before it is stored: a crafted list could otherwise break the settings screen. */
  function validTeam(b) {
    const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
    const ke = b && b.keyEnc;
    return !!b && b.t === 'polecam-team' && str(b.id, 40) && str(b.name, 100) && Number.isInteger(b.rev) && b.rev >= 1
      && Array.isArray(b.admins) && b.admins.length <= 20 && (b.admins.length >= 1 || str(b.key, 200))
      && b.admins.every((a) => !!a && str(a.n, 100) && str(a.k, 200) && (a.c == null || (typeof a.c === 'string' && a.c.length <= 100)))
      && (b.key == null || str(b.key, 200)) && (b.prevKey == null || str(b.prevKey, 200))
      && (ke == null || (typeof ke === 'object' && str(ke.salt, 60) && str(ke.iv, 40) && str(ke.data, 2000)))
      && Array.isArray(b.co) && b.co.length >= 1 && b.co.length <= 300 && b.co.every((c) => str(c, 100))
      && (b.src == null || (typeof b.src === 'object' && /^https:\/\/\S+$/.test(String(b.src.url || '')) && String(b.src.url).length <= 300 && (b.src.key == null || str(b.src.key, 100))))
      && (b.pol == null || validPol(b.pol))
      && (b.chain == null || (Array.isArray(b.chain) && b.chain.length <= CHAIN_MAX && b.chain.every((x) => !!x && typeof x === 'object' && str(x.f, 200) && str(x.k, 200) && str(x.s, 200)))); // (beta 7.85)
  }
  /* (beta 7.85, settings 1.2) The company list's key changes with each change of the admin PIN. chain: one step for each change { f: the key before, k: the one after it, s: the one before signs that }, the newest last, CHAIN_MAX at most. A new phone
     knows the owner's key from the app's website (org.json) and follows the steps from it: a list signed by any of these keys is the owner's, one signed by a key that only the list itself names is not. An older G-eSAA keeps the steps and does not use
     them: for those org.json is still replaced after a change of the PIN. */
  const CHAIN_MAX = 20, chainText = (id, f, k) => `gesaa-key-step|${id}|${f}|${k}`;
  /** The keys handed over from key, each step checked (id: the list's): a Set with key in it. A step that is not right ends it: throws. */
  async function chainKeys(id, key, chain) {
    const out = new Set([key]); let at = key, on = false;
    for (const x of chain || []) { if (!on && x.f !== at) continue; /* (the steps before it) */ on = true; if (x.f !== at || !(await verifyText(chainText(id, x.f, x.k), x.s, x.f))) throw new Error('step'); at = x.k; out.add(at); }
    return out;
  }
  /** Policies travel inside the signed list; each field is checked so a crafted list cannot break the app. */
  function validPol(p) {
    if (!p || typeof p !== 'object' || JSON.stringify(p).length > 60000) return false;
    const str = (v, max) => v == null || (typeof v === 'string' && v.length <= max);
    const num = (v, lo, hi) => v == null || (typeof v === 'number' && v >= lo && v <= hi);
    const list = (v, max, each) => v == null || (Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string' && x.length <= each));
    if (!str(p.owner, 100) || !num(p.maxSpan, 5, 1000) || !num(p.angleDeg, 1, 90) || !num(p.autoGap, 10, 5000) || !str(p.quality, 10) || !list(p.inspTypes, 10, 60)) return false;
    if (p.form != null) { if (typeof p.form !== 'object') return false; for (const [k, v] of Object.entries(p.form)) { if (k === 'types' ? !list(v, 10, 60) : k === 'codes' ? !(v && typeof v === 'object') : k === 'rowsPerPage' ? v !== 15 : !str(v, 200)) return false; } } // the form layout holds 15 rows per page
    if (p.defects != null) { if (typeof p.defects !== 'object' || Object.keys(p.defects).length > 20) return false; for (const v of Object.values(p.defects)) if (!list(v, 60, 120)) return false; }
    if (p.poleTypes != null && !(Array.isArray(p.poleTypes) && p.poleTypes.length <= 20 && p.poleTypes.every((t) => t && /^[A-Z]{2,6}$/.test(t.p) && str(t.n, 30)))) return false;
    if (p.adminUsers != null && !list(p.adminUsers, 100, 120)) return false;
    if (p.adminJobs != null && !(typeof p.adminJobs === 'object' && Object.keys(p.adminJobs).length <= 100 && Object.entries(p.adminJobs).every(([k, v]) => k.length <= 120 && Array.isArray(v) && v.length <= 4 && v.every((x) => JOB_NAME[x])))) return false; // v2.28
    if (!num(p.mloopLen, 1, 100) || !str(p.areaSrc, 300) || !str(p.dxfSeed, 300) || !str(p.cefSeed, 300)) return false; // v2.29; v2.30: the plan template link; ((templates, company CEF template) the CEF template's)
    if (p.driveKey != null && !(typeof p.driveKey === 'string' && /^[A-Za-z0-9_-]{20,60}$/.test(p.driveKey))) return false; // v2.35: Drive API key (website downloads)
    if (p.boqLists != null && !(typeof p.boqLists === 'object' && Object.entries(p.boqLists).every(([k, v]) => BOQ_OPT[k] && list(v, 40, 40)))) return false; // v2.28
    if (!list(p.detailItems, 40, 40)) return false; // v2.28
    if (p.vendorRecords != null && typeof p.vendorRecords !== 'boolean') return false;
    if ((p.siteRequired != null && typeof p.siteRequired !== 'boolean') || (p.userTpl != null && typeof p.userTpl !== 'boolean')) return false; // v2.41
    if (p.web != null && !(typeof p.web === 'string' && /^https:\/\/\S{1,300}$/.test(p.web))) return false;
    if (p.otp != null && !(typeof p.otp === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(p.otp))) return false; // v2.22: approval codes
    if (!str(p.kmzPass, 100) || !list(p.kmzOld, 5, 100)) return false; // v2.22: the shared KMZ lock
    if (p.logos != null && !(typeof p.logos === 'object' && Object.keys(p.logos).every((k) => (k === 'left' || k === 'right') && typeof p.logos[k] === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(p.logos[k]) && p.logos[k].length <= 24000))) return false; // v2.23: logos (JPEG)
    if (p.cefLogo != null && !(typeof p.cefLogo === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(p.cefLogo) && p.cefLogo.length <= 24000)) return false; // v2.44: the client's logo of the CEF plan sheets (JPEG)
    if (p.packs != null && !(Array.isArray(p.packs) && p.packs.length <= 30 && p.packs.every((x) => x && str(x.n, 60) && typeof x.d === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(x.d) && num(x.mb, 0, 100000)))) return false;
    return true;
  }
  if (S.team && !validTeam(S.team)) { S.team = null; persist(); }
  /** Short code that tells two lists apart even when their names look the same. */
  const listCode = (b) => { const id = String(b.id).replace(/[^A-Za-z0-9]/g, ''); return `${id.slice(0, 4)}-${id.slice(-4)}`.toUpperCase(); };
  /* ---- this copy of PoleCam can be tied to one organisation: org.json next to index.html (made by the admin) ---- */
  const validOrg = (o) => !!o && o.type === 'polecam-org' && typeof o.id === 'string' && o.id.length > 0 && o.id.length <= 40 && typeof o.name === 'string' && o.name.length <= 100
    && (o.key == null || (typeof o.key === 'string' && o.key.length <= 200)) && (o.web == null || (typeof o.web === 'string' && /^https:\/\/\S{1,300}$/.test(o.web)))
    && (o.src == null || (typeof o.src === 'object' && typeof o.src.url === 'string' && /^https:\/\/\S{1,300}$/.test(o.src.url)));
  let ORG = !TEST && validOrg(S.org) ? S.org : null;
  async function loadOrg() {
    if (TEST) return; // (beta 7.85: a list of its own)
    try {
      const r = await withTimeout(fetch('org.json', { cache: 'no-cache' }), 6000, 'slow');
      if (r.status === 404) { if (ORG) { ORG = null; delete S.org; persist(); renderJoin(); renderTeamInfo(); } return; } // the admin removed the lock
      if (!r.ok) return;
      const o = await r.json();
      if (!validOrg(o)) { LOG.warn('org.invalid'); return; }
      ORG = { type: o.type, id: o.id, name: o.name, key: o.key || null, web: o.web || null, src: o.src ? { url: o.src.url } : null }; S.org = ORG; persist();
      LOG.info('org', { name: ORG.name, list: !!S.team && S.team.id === ORG.id, sheet: !!ORG.src }); renderJoin(); renderTeamInfo(); if (!$('profile').hidden) renderProfileMode();
      if (ORG.src && navigator.onLine) { // does the organisation use company keys? (no key is sent)
        try { const j = await cloudRequest({ url: ORG.src.url }, null, { probe: true }); if (j && j.ok && typeof j.strict === 'boolean') { S.sheetStrict = j.strict; persist(); if (!$('profile').hidden) renderProfileMode(); } } catch (e) { /* keep the last answer */ }
      }
    } catch (e) { /* offline: keep the last one */ }
  }
  /** The address of the web app, for join links (the APK uses the one in org.json or in the list). */
  const webBase = () => { const b = webBase0(); return TEST && b ? b.replace(/\/*(?:beta\/*)?$/, '/beta/') : b; }; // ((beta 7.85) Test with separate data: the beta's website, never the users')
  const webBase0 = () => {
    if (!NATIVE && location.protocol === 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return location.origin + location.pathname.replace(/index\.html$/, '');
    return (ORG && ORG.web) || (/^https:\/\//.test(window.POLECAM_SITE || '') ? window.POLECAM_SITE : '') || (S.team && S.team.pol && S.team.pol.web) || ''; // the APK knows its website
  };
  const joinLink = (text) => { const b = webBase(); return b ? `${b}#join=${text}` : ''; };
  /** A pasted or scanned join link, or the list text itself. */
  const joinText = (t) => { const s = String(t || '').trim(), m = /#join=([^\s&#]+)/.exec(s); if (!m) return /^PC[TA][01]:/.test(s) ? s.split('&')[0] : s; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } };
  const teamCos = () => {
    if (S.team && S.team.src && S.cloud && S.cloud.src === S.team.src.url && S.cloud.companies.length) return S.cloud.companies; // online sheet
    return S.team && Array.isArray(S.team.co) ? S.team.co : [];
  };
  const profileOk = () => !!(S.user && S.user.name && S.user.mobile && S.user.email && S.user.company && (keyMode() ? S.user.company === S.keyCompany : !teamCos().length || teamCos().includes(S.user.company)));
  /* ---- company keys (v2.10): the key tells the online sheet which company a user belongs to; the company is then fixed ---- */
  const keyMode = () => !!(S.companyKey && S.keyCompany);
  var keyIn = ''; // v2.24: the key of an invite received on this phone, until Save signs in with it (never shown)
  const normKey = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const sheetUrl = () => (S.team && S.team.src && S.team.src.url) || (ORG && ORG.src && ORG.src.url) || '';
  /** Key sign-in is offered where the organisation uses company keys (the sheet says so), or the app is tied to one with a sheet. */
  var strictAt = ''; // v2.42.3: the sheet that said (asked by an invite) that it uses company keys
  const orgKeyed = () => !!(sheetUrl() && ((S.cloud && S.cloud.strict) || (ORG && ORG.src && S.sheetStrict !== false) || /company key/.test(cloudErr) || strictAt === sheetUrl())); // v2.42.3: the online sheet uses company keys
  /** (beta 7.85) This phone has just made the list on a sheet that knows roles, and has no company key yet: its person is the owner's first admin, by the 6 digits sent to an email of the Admin users tab. No invite is needed. */
  const own13 = () => { try { return sheetV13() && !keyMode() && !keyIn && !S.inviteCode && !S.join13 && !!pol().owner && !!S.team && S.made13 === S.team.id; } catch (e) { return false; } };
  const keyOffered = () => keyMode() || !!keyIn || (!holdsListKey() && !S.inviteCode && orgKeyed()); // the admin who holds the list key may still choose
  var inviteNoKey = ''; // v2.42.3: the invite scanned on the welcome screen had no company key where the sheet needs one (its company, or '-')
  /* v2.24: the company key is never shown in the app. It reaches a new phone only in an invite QR code or link (or the user's
     own move code), masked there (#ci=…) so that it cannot be read off the link; the app keeps it out of every field. */
  const keyPad = (i) => { const m = new TextEncoder().encode('G-eSAA/ci/v1'); return m[i % m.length] ^ ((i * 73 + 41) & 255); };
  const hideKey = (k) => 'k' + b64u.enc(new TextEncoder().encode(normKey(k)).map((x, i) => x ^ keyPad(i)));
  const unhideKey = (t) => {
    try { t = String(t || ''); if (t[0] !== 'k') return ''; const k = new TextDecoder().decode(b64u.dec(t.slice(1)).map((x, i) => x ^ keyPad(i))); return /^[A-Z0-9]{8,40}$/.test(k) ? k : ''; } catch (e) { return ''; }
  };
  async function keyLogin(raw) {
    const key = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (normKey(key).length < 8) throw new Error('Scan the invite QR code or open the invite link from your admin or a coworker first.');
    const url = sheetUrl();
    if (!url) throw new Error('Open the invite link or QR code from your admin or a coworker first.');
    if (!navigator.onLine) throw new Error('Connect to the internet once to check the company key.');
    const j = await cloudRequest({ url, key: '' }, null, { ckey: key }); // v2.24: the key alone (with the read key, a wrong key would not be named)
    if (!j || !j.ok) throw new Error(j && j.error === 'company key' ? 'This invite is no longer valid (its company key is not in the online sheet). Ask your admin or a coworker for a new invite.' : j && j.error === 'key' ? 'The online sheet does not accept company keys yet: the admin must update its script (v2.10).' : `The online sheet did not answer${j && j.error ? ` (${j.error})` : ''}.`);
    if (!j.you) throw new Error('The online sheet does not accept company keys yet: the admin must update its script (v2.10).');
    if (j.list) { // the signed company list comes with the answer: a new phone joins it here, an old one updates
      let p = null, body = null;
      try { p = await unpackShare(j.list); body = p && p.kind === 'PCT' ? JSON.parse(p.obj.b) : null; } catch (e) { body = null; }
      if (body && (!S.team || S.team.id !== body.id || body.rev > S.team.rev)) await acceptTeam(p.obj, true, { quiet: true });
      if (j.ke && S.team && keApart(S.team) && Number(j.listRev) === S.team.rev) keepListKe(j.ke, S.team, true); // v2.42.5
    }
    if (!S.team) throw new Error('The online sheet has no company list yet: the admin saves it once with the Admin key.');
    const nk = normKey(key); S.companyKey = nk.length === 12 ? nk.match(/.{4}/g).join('-') : key; S.keyCompany = s100(j.you); S.cloud = null; persist();
    LOG.info('key.login', { company: S.keyCompany });
    return S.keyCompany;
  }
  /** Invite link for a company: its key, masked (and, when the app is not tied to the sheet, the list too). */
  async function inviteLinkFor(key) {
    const base = webBase(); if (!base || !S.team || normKey(key).length < 8) return '';
    const b = BETA ? '&b=1' : ''; // v2.43: made in G-eSAA Beta: the link opens G-eSAA Beta
    if (ORG && ORG.src && ORG.id === S.team.id) return `${base}#ci=${hideKey(key)}${b}`;
    const short = await shortJoin(); // v2.26: where the online sheet holds this list version, a short link and a small QR code
    if (short) return `${short}&ci=${hideKey(key)}${b}`;
    return `${base}#join=${await packShare('PCT', { b: S.team.b, s: S.team.s, k: S.team.k })}&ci=${hideKey(key)}${b}`;
  }
  /** Invite link for coworkers: this phone's company key. */
  const inviteLink = async () => { // v2.28: without company keys, the join link names the company
    if (keyMode()) { const l = await inviteLinkFor(S.companyKey); return l && l + keTail([S.keyCompany]); } // v2.42.5: + the admin key for a coworker of the admin company
    const l = S.user && S.user.company ? await joinLinkFor(S.user.company) : ''; return l && l + keTail([S.user.company]);
  };
  /** v2.28: a join link that names the company (short where the online sheet holds the list). */
  async function joinLinkFor(co) {
    const base = webBase(); if (!base || !S.team) return '';
    const tail = (co ? `&co=${encodeURIComponent(co)}` : '') + (BETA ? '&b=1' : ''), short = await shortJoin(); // v2.43: &b=1 opens G-eSAA Beta
    if (short) return short + tail;
    return `${base}#join=${await packShare('PCT', { b: S.team.b, s: S.team.s, k: S.team.k })}${tail}`;
  }
  const holdsListKey = () => !!(S.adminKey && S.team && (S.team.key === S.adminKey.pub || (S.team.admins || []).some((a) => a.k === S.adminKey.pub)));
  /** May do admin work: with the sheet's script v2.43.13 this phone's own pass (beta 7.85, settings 4.1), else the list's key (the PIN typed once on this phone). Setup: setupOn. */
  const isAdmin = () => (sheetV13() ? !!admPass() : holdsListKey() && adminUserOk());
  /** The sheet takes this phone's admin requests: with its pass, or the sheet's Admin key; admBody: such a request. */
  const admKeyed = () => (sheetV13() ? !!admPass() : !!S.onlineAdminKey), admBody = (b) => { const P = sheetV13() ? admPass() : null; return P ? { ...b, aem: P.e, pass: P.pass } : { ...b, key: S.onlineAdminKey }; };
  const signerName = () => (S.team ? (S.team.key ? `the admin company${S.team.pol && S.team.pol.owner ? ` (${S.team.pol.owner})` : ''}` : S.team.admins && S.team.admins[S.team.k] ? S.team.admins[S.team.k].n : 'admin') : 'admin');
  /* ---- v2.25: the user's regions and territories filter the online sheet's projects (its Region and Territory columns) ---- */
  const REGIONS = ['NLZ', 'SLZ', 'NCR', 'VIS', 'MIN'], TERRS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'];
  /** A Region cell as one of the codes (the long names too); anything else is kept as written and matches no choice. */
  function regionCode(v) {
    const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
    if (!c) return '';
    if (/^(NLZ|NL|NLUZ|NORTHLUZON|NORTHERNLUZON)$/.test(c)) return 'NLZ';
    if (/^(SLZ|SL|SLUZ|SOUTHLUZON|SOUTHERNLUZON)$/.test(c)) return 'SLZ';
    if (/^(NCR|METROMANILA|NATIONALCAPITALREGION)$/.test(c)) return 'NCR';
    if (/^(VIS|VISAYAS)$/.test(c)) return 'VIS';
    if (/^(MIN|MINDANAO)$/.test(c)) return 'MIN';
    return c;
  }
  /** A Territory cell as T1…T8 ("T1", "Territory 1", "1", "MIN T1"); anything else is kept as written. */
  function terrCode(v) {
    const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
    if (!c) return '';
    const m = /^(?:NLZ|SLZ|NCR|VIS|MIN)?(?:T|TER|TERR|TERRITORY)?0*([1-8])$/.exec(c);
    return m ? `T${m[1]}` : c;
  }
  const cellCodes = (v, f) => String(v || '').split(/\s*[,;\/&+\n]\s*/).map(f).filter(Boolean);
  const myRegions = () => ((S.user && Array.isArray(S.user.regions)) ? S.user.regions.filter((x) => REGIONS.includes(x)) : []);
  const myTerrs = () => ((S.user && Array.isArray(S.user.terrs)) ? S.user.terrs.filter((x) => TERRS.includes(x)) : []);
  /** A sheet row is listed when its region and territory are among the user's (a blank cell lets it through).
      v2.27: with no region or no territory ticked, nothing is listed for the user. */
  const areaSet = () => myRegions().length > 0 && myTerrs().length > 0;
  function areaOk(t) {
    const R = myRegions(), T = myTerrs();
    if (!R.length || !T.length) return false;
    const rs = cellCodes(t.region || extraOfT(t, 'Region'), regionCode), ts = cellCodes(t.territory || extraOfT(t, 'Territory'), terrCode);
    return (!rs.length || rs.some((x) => R.includes(x))) && (!ts.length || ts.some((x) => T.includes(x)));
  }
  const extraOfT = (t, key) => { const e = (t && t.extra || []).find(([k]) => normCo(k) === normCo(key)); return e ? e[1] : ''; };
  /** v2.28: Region and Territory as dropdowns: tick several, or All. */
  function renderAreaChips(regions, terrs) {
    const mk = (box, sum, all, on, what, warn) => {
      box.innerHTML = '';
      const row = (v, label, cls) => { const l = document.createElement('label'); if (cls) l.className = cls; const c = document.createElement('input'); c.type = 'checkbox'; c.value = v; c.checked = v === '*' ? all.every((x) => on.includes(x)) : on.includes(v); l.append(c, document.createTextNode(label)); box.appendChild(l); return c; };
      const allBox = row('*', `All ${what}`, 'all'), boxes = all.map((v) => row(v, v));
      const show = () => { const n = boxes.filter((c) => c.checked).map((c) => c.value); allBox.checked = n.length === all.length; allBox.indeterminate = n.length > 0 && n.length < all.length;
        sum.textContent = !n.length ? `None: tap to choose your ${what}` : n.length === all.length ? `All ${what} (${all.length})` : n.join(', '); sum.classList.toggle('none', !n.length);
        if (warn) warn.hidden = n.length > 0; }; // (B1) a warning under the chips with none ticked (Save still goes on)
      allBox.addEventListener('change', () => { boxes.forEach((c) => { c.checked = allBox.checked; }); show(); });
      boxes.forEach((c) => c.addEventListener('change', show));
      show();
    };
    mk($('pfRegions'), $('pfRegionsSum'), REGIONS, regions || [], 'regions', $('pfRegionsWarn')); mk($('pfTerrs'), $('pfTerrsSum'), TERRS, terrs || [], 'territories', $('pfTerrsWarn'));
    $('pfRegionsBox').open = false; $('pfTerrsBox').open = false;
  }
  const chosenChips = (id) => [...$(id).querySelectorAll('input[type=checkbox]')].filter((b) => b.checked && b.value !== '*').map((b) => b.value);
  document.addEventListener('click', (e) => { ['pfRegionsBox', 'pfTerrsBox'].forEach((id) => { const d = $(id); if (d.open && !d.contains(e.target)) d.open = false; }); }); // a tap outside closes the dropdown
  let profileFirst = false;
  /** v2.28: the company comes from the invite (QR code or link), the details saved or moved, never typed; only the admin who
      holds the list key chooses it. A company no longer on the list may be chosen again. */
  function lockedCo() {
    if (keyMode()) return S.keyCompany;
    if (holdsListKey()) return '';
    const cos = teamCos(), c = (moveFill && moveFill.company) || (S.user && S.user.company) || S.inviteCo || '';
    return cos.find((x) => normCo(x) === normCo(c)) || (S.inviteCode && S.inviteCo && normCo(c) === normCo(S.inviteCo) ? S.inviteCo : ''); // v2.42.4: + a company only the sheet has yet
  }
  function renderCoSelect(sel) {
    const cos = teamCos(), box = $('pfCompany'), lock = lockedCo();
    if (!cos.length) { box.innerHTML = `<option value="">No company list on this ${DEV} yet</option>`; box.disabled = true; }
    else if (lock) { box.innerHTML = `<option selected>${C.xmlEsc(lock)}</option>`; box.disabled = true; }
    else {
      box.disabled = false;
      const inv = (S.inviteCos || [])[0] === '*' ? vendorCos() : (S.inviteCos || []).map((x) => cos.find((c) => normCo(c) === normCo(x)) || (S.inviteCode ? x : null)).filter(Boolean), list = inv.length ? inv : cos; // v2.42.4: + one only the sheet has yet // v2.41: an invite for several companies: only those (v2.42: * = the vendors)
      box.innerHTML = `<option value="">${inv.length ? 'Choose your company (from your invite)…' : 'Choose your company…'}</option>` + list.map((c) => `<option${c === sel ? ' selected' : ''}>${C.xmlEsc(c)}</option>`).join('');
    }
    const own = pol().owner;
    $('pfTeam').textContent = S.team ? `${lock && !keyMode() ? `Your company comes from your invite. To change company: ${sheetV13() ? 'open its invite link, or Settings › Me › Sign out' : 'Settings → Reset user'}. ` : (S.inviteCos || [])[0] === '*' && !holdsListKey() ? 'Your invite is for the vendors on the list: choose your company. It is kept from then on (it cannot be changed). ' : (S.inviteCos || []).length > 1 && !holdsListKey() ? 'Your invite is for several companies: choose yours. It is kept from then on (it cannot be changed). ' : cos.length && !holdsListKey() ? 'Your invite did not name a company: choose yours (it is kept from then on). ' : ''}List “${S.team.name}” v${S.team.rev}${own ? ` · ${own} is the admin company (${S.inviteCode && !keyMode() && normCo(lock || sel) === normCo(own) ? 'your invite brings its key from the online sheet: no admin PIN' : 'its staff need the admin PIN'})` : ''}.${sel && !cos.includes(sel) ? ` “${sel}” is no longer on the list: choose again.` : ''}` : '';
    $('pfJoin').hidden = !!cos.length;
    renderProfileMode();
  }
  /** With company keys the user joins with an invite (QR code or link) instead of choosing a company, and never sees the
      company names. v2.24: the key itself is never shown or typed. */
  function renderProfileMode() {
    if (S.join13) { $('pfKeyBox').hidden = $('pfCoBox').hidden = $('pfJoin').hidden = true; $('pfJoined').hidden = false; renderJoinRole(); pfStepShow(); return; } // (beta 7.85) joining with a link by role: the company is the link's
    const keyed = keyOffered(), locked = keyMode();
    $('pfKeyBox').hidden = !keyed; $('pfCoBox').hidden = keyed && !locked;
    if (locked) {
      $('pfKeyState').textContent = `🔒 Joined ${S.keyCompany} with its company key (hidden)`;
      $('pfKeyBtns').hidden = true;
      $('pfCompany').innerHTML = `<option>${C.xmlEsc(S.keyCompany)}</option>`; $('pfCompany').disabled = true;
      $('pfKeyInfo').textContent = sheetV13() ? 'Your company comes from the invite. To change company: open its invite link, or Settings › Me › Sign out.' : 'Your company comes from the invite. Invite coworkers: Settings → Invite a coworker (QR code or link). To change company: Settings → Reset user.';
      $('pfTeam').textContent = '';
    } else if (keyed) {
      if (own13()) { $('pfKeyBtns').hidden = true; $('pfKeyState').textContent = `✓ Your list is made: ${pol().owner}`; $('pfKeyInfo').textContent = 'No invite is needed here. Tap Save, then type the 6 digits sent to your email. Your email must be in the online sheet’s Admin users tab.'; $('pfJoin').hidden = true; renderJoinRole(); pfStepShow(); return; } // (beta 7.85)
      $('pfKeyBtns').hidden = !!keyIn; // v2.28: the invite is here: no second scan or paste
      $('pfKeyState').textContent = keyIn ? '✓ Invite received (the company key stays hidden)' : inviteNoKey ? `✗ That invite${inviteNoKey !== '-' ? ` to ${inviteNoKey}` : ''} has no company key` : 'No invite yet';
      $('pfKeyInfo').textContent = keyIn ? 'Enter your name, mobile and email, then Save: the online sheet tells which company the invite is for.'
        : inviteNoKey ? 'Your organisation joins with company keys, and that invite was made on a phone without one (G-eSAA 2.42.2 or older). Ask for a new invite: from your admin (Settings → Invite admin staff or Invite a vendor), or from a coworker whose G-eSAA is 2.42.3 or later.' // v2.42.3
          : 'Scan the invite QR code, or open or paste the invite link, from your admin or a coworker.';
    }
    $('pfJoin').hidden = keyed || !!teamCos().length;
    renderJoinRole(); // (beta 7.24, team setup)
    pfStepShow();
  }
  /** (B1, join first; the owner's interface review) First use in two steps: 1 "Join your company" (scan the invite QR code, or paste
      the invite link; the new organisation's box), 2 "Your details" (✓ Joined <company>, or ✓ Invite received). Step 1 only on first
      use (no user yet, the profile opened by the app) with no company list, no invite or key received and no company fixed, and not a
      move link; an invite already here starts at step 2. Opened later (Settings → You) the one form as before: 0. */
  let pfOrg = false; // (step 1: "Setting up G-eSAA for a new organisation?" opened: that person's details come first, as before)
  function pfStepNow() {
    if (!profileFirst || moveFill || (S.user && S.user.name)) return 0;
    if (inviteNoKey) return 0; // (the invite had no company key: the key box says so and asks for a new one)
    if (S.join13) return 2; // (beta 7.85)
    if (keyMode() || keyIn || S.inviteCode || S.inviteCo || (S.inviteCos || []).length || S.joinRole || lockedCo()) return 2;
    if (pfOrg) return 0;
    return keyOffered() || !teamCos().length ? 1 : 2; // (2: a company list came by a join link: the company is chosen below)
  }
  function pfStepShow() {
    const st = pfStepNow(), co = st !== 2 ? '' : keyMode() ? S.keyCompany : lockedCo();
    $('profile').classList.toggle('pf-s1', st === 1);
    $('pfStep').hidden = !st; $('pfStep').textContent = st === 1 ? 'Step 1 of 2 · Join your company' : st === 2 ? 'Step 2 of 2 · Your details' : '';
    if (st === 1) $('pfJoin').hidden = false; // (with company keys too: the one pair of buttons, which do what the key box's do)
    $('pfJoined').hidden = st !== 2; $('pfJoined').textContent = st === 2 ? S.join13 ? `Joining ${S.join13.co} as ${as13(S.join13)}. The link works until ${time13(S.join13.end)}.` : (co ? `✓ Joined ${co}` : '✓ Invite received') : '';
    if (st === 2) $('pfKeyBox').hidden = true; // (the invite is here: ✓ says so)
    $('pfCoBox').classList.toggle('pf-lock', st === 2 && (!!co || (keyOffered() && !keyMode()))); // (no real choice: the line above names the company)
    if (profileFirst) $('profIntro').textContent = st === 1 ? 'Join your company with the invite from your admin or a coworker: its QR code or its link.'
      : `Before the first photo, enter your details. They are recorded on every photo and report, and stay on this ${DEV}.`;
  }
  /** (beta 7.24, team setup) Your details with a Coordinator link: the joiner chooses Coordinator or Field partner (the owner: "a link from
      coordinator can select either coordinator or field partner while link for field partner only automatically select field partner");
      a Field partner link says so. The role is set when the email is confirmed in Settings → Team (the emailed code). */
  function renderJoinRole() {
    const J = S.joinRole, box = $('pfRoleBox'); if (!box) return;
    box.hidden = !J; if (!J) return;
    $('pfRole').hidden = J.role !== 'coord';
    $('pfRole').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === J.pick)));
    $('pfRoleInfo').textContent = J.role === 'fp' ? `Your invite is a field partner link: you join as a field partner${J.tc ? ` in ${J.tcName || J.tc}’s team` : ''}. After Save, confirm your email in ${sheetV13() ? 'Settings › Me' : 'Settings → Team'}.`
      : `Your invite is a coordinator link: choose your role. ${J.pick === 'Coordinator' ? 'A coordinator makes projects, sends them to field partners and accepts their surveys.' : 'A field partner gets projects from a coordinator and sends the surveys back.'} After Save, confirm your email in ${sheetV13() ? 'Settings › Me' : 'Settings → Team'}.`;
  }
  $('pfRole').addEventListener('click', (ev) => { const b = ev.target.closest('.chip'); if (!b || !S.joinRole) return; S.joinRole = { ...S.joinRole, pick: b.dataset.v }; persist(); renderJoinRole(); });
  let moveFill = null; // details from a move link (v2.15), shown for a check until Save
  function openProfile(first) {
    profileFirst = !!first; pfOrg = false; $('pfCreateBox').open = false; pfErrs({});
    const u = { ...(S.user || {}), ...((S.join13 && S.join13.d) || {}), ...(moveFill || {}) };
    $('pfName').value = u.name || (S.userName ? S.userName.split('·')[0].trim() : '');
    $('pfMobile').value = u.mobile || ''; $('pfEmail').value = u.email || ''; $('pfIdNo').value = u.idno || ''; // v2.28
    renderAreaChips(u.regions || [], u.terrs || []);
    renderCoSelect(u.company || ''); if (S.join13) renderProfileMode();
    if (moveFill && moveFill.key && !keyMode()) { keyIn = moveFill.key; renderProfileMode(); }
    $('profBack').hidden = profileFirst;
    $('profTitle').textContent = profileFirst ? 'Welcome to G-eSAA' : 'Your details';
    $('profIntro').textContent = profileFirst
      ? `Before the first photo, enter your details. They are recorded on every photo and report, and stay on this ${DEV}.`
      : 'Recorded on every photo, pole and punchlist item from now on. Records already saved keep the name they were saved with.';
    $('pfErr').hidden = true;
    pfStepShow();
    if (stack[stack.length - 1] !== 'profile') openSheet('profile');
  }
  const mobileOk = (m) => /^\+?\d{7,15}$/.test(m.replace(/[\s\-().]/g, ''));
  /** v2.42.18: an admin company (GLOBE) user proves their email: the online sheet looks for it in its Admin users tab and emails a
      6-digit code (10 minutes, 5 tries). The code typed here gets that row only (name, ID no., mobile, job) and a token the phone
      sends at each refresh: the jobs follow the row, and the row deleted removes the admin company from this phone. No admin phone
      and no new company list are needed. Returns true when verified (the reason is in pfErr otherwise). */
  const adminRow = (u) => ({ n: String(u.n || '').slice(0, 80), i: String(u.i || '').slice(0, 40), m: String(u.m || '').slice(0, 30), j: String(u.j || '').slice(0, 120), jobs: jobKeys(u.j), gone: false });
  async function verifyAdminEmail(email) {
    const src = S.team && S.team.src, e = String(email || '').trim().toLowerCase(), own = pol().owner, err = (t) => { $('pfErr').textContent = t; $('pfErr').hidden = false; return false; };
    if (!src || !src.url || !navigator.onLine) return false;
    const post = (body) => cloudRequest(src, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, key: src.key || '', ckey: S.companyKey || '', v: APP_VER }) });
    err('Asking the online sheet for a code…'); $('pfSave').disabled = true;
    let j; try { j = await post({ action: 'adminCode', email: e }); } catch (x) { return err(`The online sheet did not answer (${x.message || x}). Try again with internet.`); } finally { $('pfSave').disabled = false; }
    if (j && (j.error === 'action' || j.error === 'key')) return err(`The online sheet cannot send codes (its script is older than v2.42.18, or its read key changed): ask your admin to update it, or to add ${e} to the company list.`);
    if (j && j.error === 'wait') return err(`Several codes were asked for ${e} in the last minutes: wait 10 minutes, then tap Save again.`);
    if (j && j.error === 'mail') return err('The online sheet could not send the email (its daily email limit, or its owner has not allowed email yet). Ask your admin.');
    if (!j || !j.ok) return err(`The online sheet refused: ${(j && j.error) || 'unknown reason'}.`);
    if (!j.sent) return err(`${e} is not on the Admin users tab of the online sheet. Ask your admin to add a row for you (email, name, job), then tap Save again. Contractors choose their own company.`);
    $('pfErr').hidden = true; LOG.info('admin.email.code');
    for (;;) {
      const code = await askPin(`Code sent to ${e}`, `The online sheet emailed you a 6-digit code (look in Spam too). Type it here: it works for 10 minutes.`, { placeholder: '6 digits', plain: true });
      if (code == null) return err(`Not verified: ${own} needs the code from the email. Tap Save to get a new one.`);
      let r; try { r = await post({ action: 'adminVerify', email: e, code: String(code).replace(/\D/g, '') }); } catch (x) { toast(`The online sheet did not answer: ${x.message || x}`, 5000); continue; }
      if (r && r.ok && r.token && r.user) {
        S.adminMe = { e, tok: String(r.token).slice(0, 120), src: src.url, at: new Date().toISOString(), ...adminRow(r.user) }; persist();
        LOG.info('admin.email.ok', { jobs: S.adminMe.jobs.length }); toast(`Email verified: you are a ${own} user${S.adminMe.jobs.length ? ` (${S.adminMe.jobs.map((k) => JOB_NAME[k]).join(', ')})` : ''}`, 4000);
        return true;
      }
      if (r && (r.error === 'expired' || r.left === 0)) return err(r.error === 'expired' ? 'The code expired or was used: tap Save again for a new one.' : 'Too many wrong codes: tap Save again for a new one.');
      toast(`Wrong code${r && Number.isFinite(r.left) ? `: ${r.left} ${r.left === 1 ? 'try' : 'tries'} left` : ''}`, 3500);
    }
  }
  /** (B1) The errors under the profile's fields ({ input id: message, '' for none }): marked red, the message under it. Returns the first
      field (its label) with an error, or null. */
  function pfErrs(o) {
    let first = null;
    ['pfName', 'pfMobile', 'pfEmail'].forEach((id) => { const m = o[id] || '', f = $(id).closest('.field'), e = $(`${id}Err`); f.classList.toggle('invalid', !!m); e.textContent = m; e.hidden = !m; if (m && !first) first = f; });
    return first;
  }
  ['pfName', 'pfMobile', 'pfEmail'].forEach((id) => $(id).addEventListener('input', () => { if (!$(`${id}Err`).hidden) { $(id).closest('.field').classList.remove('invalid'); $(`${id}Err`).hidden = true; if (!document.querySelector('#profile .ferr:not(.warn):not([hidden])') && $('pfErr').textContent === 'Fix the fields marked in red.') $('pfErr').hidden = true; } }));
  $('pfSave').addEventListener('click', async () => {
    const name = $('pfName').value.trim().replace(/\s+/g, ' '), mobile = $('pfMobile').value.trim().replace(/\s+/g, ' ');
    const email = $('pfEmail').value.trim(), keyed = keyOffered() && !keyMode(), idno = $('pfIdNo').value.trim().replace(/\s+/g, ' ').slice(0, 40); // v2.28: company ID no.
    let company = keyMode() ? S.keyCompany : $('pfCompany').value;
    const fe = pfErrs({ pfName: name.length < 3 ? 'Enter your full name, e.g. Juan Dela Cruz.' : '', pfMobile: !mobileOk(mobile) ? 'Enter your mobile number, e.g. 0917 123 4567.' : '', // (B1) under each field
      pfEmail: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? 'Enter your email, e.g. name@company.com.' : '' });
    if (fe) { $('pfErr').textContent = 'Fix the fields marked in red.'; $('pfErr').hidden = false; fe.scrollIntoView({ block: 'center' }); const i = fe.querySelector('input'); if (i) i.focus({ preventScroll: true }); return; }
    if (S.join13) { // (beta 7.85, settings 3.2) a code by email, the 6 digits, and in
      const rg = chosenChips('pfRegions').filter((x) => REGIONS.includes(x)), tr = chosenChips('pfTerrs').filter((x) => TERRS.includes(x)); $('pfSave').disabled = true; let ok = false; try { ok = await join13Go({ name, mobile, email: email.toLowerCase(), idno, ...(rg.length ? { regions: rg } : {}), ...(tr.length ? { terrs: tr } : {}) }); } finally { $('pfSave').disabled = false; } if (!ok) return;
      const first = profileFirst; profileFirst = false; await closeSheet(); renderWho(); if (sharedWaiting) { const f = sharedWaiting; sharedWaiting = null; openSharedFile(f); return; } if (first && !S.project) askNewProject(); return;
    }
    if (keyed && own13()) { // (beta 7.85) the phone that made the list
      const was = S.user; S.user = { ...(was || {}), name, mobile, email: email.toLowerCase(), company: pol().owner, ...(idno ? { idno } : {}) }; $('pfSave').disabled = true; let ok = false; try { ok = await admEnsure(true); } finally { $('pfSave').disabled = false; if (!ok) S.user = was; } if (!ok) return; company = S.keyCompany || pol().owner; renderProfileMode();
    } else {
    const err = keyed ? (normKey(keyIn).length < 8 ? 'Scan the invite QR code or open the invite link from your admin or a coworker first.' : '')
      : !company ? (teamCos().length ? 'Choose your company.' : 'Get the company list from your admin first (below).') : '';
    if (err) { $('pfErr').textContent = err; $('pfErr').hidden = false; return; }
    if (keyed) { // the key says which company this user belongs to
      $('pfErr').textContent = 'Checking the invite with the online sheet…'; $('pfErr').hidden = false; $('pfSave').disabled = true;
      try { company = await keyLogin(keyIn); } catch (e) { $('pfErr').textContent = e.message || String(e); return; } finally { $('pfSave').disabled = false; }
      keyIn = ''; $('pfErr').hidden = true; renderProfileMode();
    }
    }
    const own = pol().owner;
    if (own && normCo(company) === normCo(own) && !adminUserOk(email) && S.team && S.team.src && navigator.onLine) { $('pfErr').textContent = 'Checking with the online sheet…'; $('pfErr').hidden = false; await cloudSync(true); $('pfErr').hidden = true; } // just added by the admin?
    if (own && normCo(company) === normCo(own) && !adminUserOk(email) && S.team && S.team.src && navigator.onLine && !(await verifyAdminEmail(email))) return; // v2.42.18: the code from the sheet
    if (own && normCo(company) === normCo(own) && !adminUserOk(email)) { $('pfErr').textContent = `Only the ${own} users added by your admin can choose ${own}. Ask your admin to add ${email.toLowerCase()}, or choose your own company.`; $('pfErr').hidden = false; return; }
    if (own && normCo(company) === normCo(own) && hasListKey(S.team) && !holdsListKey() && !keyMode()) { // the admin company is for its own staff (a company key already proves it)
      // v2.42.3: an invite with the sheet's code brings the admin company's own key, which proves the company as a key invite does: no PIN
      if (S.inviteCode && (await redeemInvite(true, true, { name, mobile, email: email.toLowerCase(), company })) && keyMode()) company = S.keyCompany; // ((beta 7.59) without company keys: no key, the PIN as before)
      else {
        if (!listKeyEnc()) { $('pfErr').textContent = NO_KE(); $('pfErr').hidden = false; return; } // v2.42.5
        const pin = await askPin(`Admin PIN of ${own}`, `${own} is the admin company. Its staff enter the admin PIN once; contractors choose their own company.`);
        if (pin == null) return;
        const jwk = await unlockListKey(pin); // v2.42.5: this phone's copy, checked against the list's key
        if (!jwk) { $('pfErr').textContent = `Wrong admin PIN. Only ${own} staff with the PIN can choose ${own}.`; $('pfErr').hidden = false; return; }
        S.adminKey = { pub: S.team.key, priv: jwk };
      }
    }
    const regions = chosenChips('pfRegions').filter((x) => REGIONS.includes(x)), terrs = chosenChips('pfTerrs').filter((x) => TERRS.includes(x));
    const coChanged = !S.user || S.user.company !== company || String(myRegions()) !== String(regions) || String(myTerrs()) !== String(terrs) || S.user.email !== email.toLowerCase(); // ((beta 7.16, Permissions) another email: its own permissions, from the sheet)
    S.user = { name, mobile, email: email.toLowerCase(), company, ...(idno ? { idno } : {}), ...(regions.length ? { regions } : {}), ...(terrs.length ? { terrs } : {}) }; moveFill = null;
    if (S.listKe && !staffPhone()) S.listKe = null; // v2.42.5: only the admin company's phones keep the encrypted admin key
    persist();
    if (S.inviteCode && !keyMode()) await redeemInvite(true); // v2.41: the company's key comes from the online sheet
    if (coChanged) cloudSync(true).then(() => { if (!$('newProj').hidden) renderSites(); }); // the sheet sends each company its own sites
    const first = profileFirst; profileFirst = false; await closeSheet();
    renderWho(); permAfter(); toast(regions.length && terrs.length ? `Saved: ${byLine()}` : `Saved: ${byLine()}. No ${regions.length ? 'territory' : terrs.length ? 'region' : 'region or territory'} ticked: no site from the online sheet is listed for you.`, regions.length && terrs.length ? 2500 : 6000); // v2.27
    if (sharedWaiting) { const f = sharedWaiting; sharedWaiting = null; openSharedFile(f); return; } // v2.19: a shared file waited for the details
    if (first && !S.project) askNewProject();
  });
  /** v2.41: an invite with the sheet's invite code: the online sheet (script v2.41) checks the code and the chosen company (one of
      the invite's) and sends that company's key; from then on the phone reads the sheet with it (its company fixed, as with a key
      invite), and the user can invite coworkers. Without internet it is tried again at the next sync. */
  let redeeming = null; // v2.42.4: one at a time (a sync and Save used the invite twice)
  function redeemInvite(say, inSync, who) { if (redeeming) return redeeming; redeeming = redeemInvite0(say, inSync, who).finally(() => { redeeming = null; }); return redeeming; }
  async function redeemInvite0(say, inSync, who) { // v2.42.3: who: the details being saved (S.user is set after)
    const url = sheetUrl(), u = who || S.user;
    if (!S.inviteCode || keyMode() || !url || !u || !u.company || !navigator.onLine) return false;
    let j = null;
    try { j = await cloudRequest({ url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'redeemInvite', code: S.inviteCode, company: u.company, name: u.name, mobile: u.mobile, email: u.email }) }); }
    catch (e) { LOG.warn('invite.redeem', errInfo(e)); if (say) toast(`Your company key did not come yet (${e.message || e}): it is tried again at the next sync`, 6000); return false; }
    const key = j && j.ok ? normKey(j.key) : '';
    if (key.length >= 8 && j.you) {
      S.companyKey = key.length === 12 ? key.match(/.{4}/g).join('-') : key; S.keyCompany = s100(j.you); S.inviteCode = ''; S.cloud = null;
      if (S.user && normCo(S.user.company) === normCo(S.keyCompany)) S.user = { ...S.user, company: S.keyCompany }; // v2.42.3: as the sheet spells it (a phone with a key keeps that name)
      persist();
      LOG.info('invite.redeem.ok', { company: S.keyCompany }); if (say) toast(`✓ Joined ${S.keyCompany}: your company key came from the online sheet. Invite coworkers: Settings → Invite a coworker.`, 6000);
      if (!inSync) cloudSync(true); renderWho(); return true;
    }
    if (j && j.ok && j.you && !key) { // (beta 7.59, invites) a sheet without company keys (script v2.43.10): the invite is used (its Invite log row), no key
      const you = s100(j.you); S.inviteCode = ''; if (S.user && normCo(S.user.company) === normCo(you)) S.user = { ...S.user, company: you }; persist();
      LOG.info('invite.redeem.ok', { keyless: true }); if (say) toast(`✓ Joined ${you}.`, 4000); renderWho(); return true;
    }
    const e = j && j.error;
    if (j && !/^(key|action|busy)$/.test(e || '')) { S.inviteCode = ''; persist(); } // ((beta 7.85) an answer this app does not know too: not asked again at every sync) // this invite will not work: ask for a new one
    if (say || (e && !/^(key|action)$/.test(e))) toast(e === 'expired' ? 'Your invite has expired: ask your admin for a new one (your company stays as chosen)' : e === 'closed' || e === 'used' ? 'Your invite was closed by the admin: ask for a new one' : e === 'company' ? 'Your company is not one of the invite\u2019s: ask your admin' : e === 'action' || e === 'key' ? 'The online sheet cannot hand out company keys yet (script older than v2.41): ask your admin for a key invite' : `Your company key did not come${e ? ` (${e})` : ''}`, 7000);
    return false;
  }
  function renderWho() {
    const u = S.user;
    $('whoBox').textContent = u ? u.name : 'Enter your details';
    const area = [...myRegions(), ...myTerrs()].join(' ');
    $('whoSub').textContent = u ? `${u.company} · ${u.mobile} · ${u.email}${isInspector() && pol().owner ? ' · inspector' : ''}${area ? ` · ${area}` : ''}` : 'Name, mobile, email and company';
    $('inviteBtn').hidden = !keyMode() && !(S.team && u && u.company);
    try { renderCredit(); } catch (e) { /* before the list is read at start */ } // v2.42.7: the credits under Your details
    try { renderPermMe(); } catch (e) { /* before the list is read at start */ } // (beta 7.16, Permissions) Your features
    $('apprShowBtn').hidden = !canShowAppr(); // v2.28
  }
  /** v2.24: Administration → Invite a company's users: the admin pastes one company's key from the CompanyKeys tab of the
      online sheet; the sheet confirms whose key it is; the app shows the invite (QR code and link), never the key. */
  $('admInvMake').addEventListener('click', () => guard(async () => {
    const info = (t) => { $('admInvInfo').textContent = t; }, key = normKey($('admInvKey').value), url = sheetUrl();
    if (key.length < 8) { info('Paste the key of one company from the CompanyKeys tab of the online sheet.'); return; }
    if (!url) { info('This list has no online sheet: company keys work only with one (Online sheet, above).'); return; }
    if (!webBase()) { info('No website address for the invite: open G-eSAA from its website once.'); return; }
    if (!navigator.onLine) { info('Connect to the internet: the key is checked with the online sheet.'); return; }
    info('Checking the key with the online sheet…');
    let j = null;
    // the key alone: the sheet says whose it is, or that it is not one
    try { j = await cloudRequest({ url, key: '' }, null, { ckey: key }); } catch (e) { info(`The online sheet did not answer (${e.message || e}).`); return; }
    if (!j || !j.ok || !j.you) { info(j && j.error === 'company key' ? 'This key is not in the CompanyKeys tab of the online sheet. Copy it again (the whole key).' : (j && j.error === 'key') || (j && j.ok && !j.you) ? 'The online sheet does not accept company keys yet: update its script (v2.10) and run makeCompanyKeys.' : `The online sheet did not answer${j && j.error ? ` (${j.error})` : ''}.`); return; }
    const link0 = await inviteLinkFor(key), link = link0 && link0 + (j.you ? keTail([j.you]) : ''); // v2.42.5: the admin company's invite carries the admin key
    if (!link) { info('The invite could not be made: save the company list first.'); return; }
    $('admInvKey').value = ''; info(`Invite made for ${j.you}. Make a new one any time from the key in the sheet.`);
    LOG.info('admin.invite', { company: j.you });
    qrLink = link; qrAlt = null;
    await showQr(`Invite to ${j.you}`, `For the users of ${j.you}: they scan this with the phone's camera (or you send the link), then enter their name, mobile and email. The company key inside stays hidden, but the invite works for anyone who has it: send it only to ${j.you}.`, link);
  }, 'No invite'));
  $('inviteBtn').addEventListener('click', () => guard(async () => {
    if (invNew()) { openInvite(false); return; } // (beta 7.59, invites) the Invite screen (sheet script v2.43.10)
    if (!keyMode() && orgKeyed() && S.user && S.user.company) { // v2.42.3: the sheet uses company keys and this phone has none to pass on
      const co = S.user.company, r = isAdmin() ? await sheetInvite([co]) : { noKey: true, why: 'not an admin phone' }; // (the admin phone, which reads with the Admin key): an invite the sheet keeps (v2.42.4: an admin's only)
      LOG.info('invite.coworker.sheet', { code: !!r.code });
      if (!r.code) {
        await ask('No invite made', `Your organisation’s online sheet uses company keys: a coworker needs one to join, and this ${DEV} has none to pass on. ${r.noKey ? 'On the admin phone, enter the sheet’s Admin key once (Admin settings › Setup → Online Google Sheet → Admin key) and try again; or ask your admin for an invite (Settings → Invite admin staff or Invite a vendor).' : `The online sheet did not make the invite: ${r.why}.`}`, [{ label: 'OK', value: true, primary: true }]);
        return;
      }
      await showTeamQr(undefined, [co], r.code, '', null, r.inv); return;
    }
    if (keyMode() && depOf(sheetUrl()) && navigator.onLine && (await shortJoin())) { // v2.42.6: an invite the sheet keeps for this key's company: a short link, no key in it
      const r = await sheetInviteKey();
      LOG.info('invite.coworker.short', { code: !!r.code, why: r.why ? String(r.why).slice(0, 60) : '' });
      if (r.code && r.inv) { await showTeamQr(undefined, [S.keyCompany], r.code, '', null, true); return; }
    }
    const link = await inviteLink();
    if (!link) { toast('No website address for the invite: open G-eSAA from its website once, or ask your admin', 5000); return; }
    qrLink = link; qrAlt = null;
    const co = keyMode() ? S.keyCompany : S.user.company;
    await showQr(`Invite to ${co}`, keyMode() ? `A coworker scans this with the phone's camera (or you send the link), then enters their name, mobile and email. The company key inside stays hidden, but the invite works for anyone who has it: share it only inside ${co}.`
      : `A coworker scans this with the phone's camera (or you send the link), then enters their name, mobile and email. The invite names ${co}: they do not choose the company.`, link);
  }, 'No invite'));
  $('resetUser').addEventListener('click', async () => {
    const ok = await ask(`Reset the user of this ${DEV}?`, `Your name, mobile, email, company and company key are removed from this ${DEV}, and the welcome screen asks for them again. Projects and photos stay on the ${DEV}, with the names they were recorded with.`,
      [{ label: 'Cancel', value: false }, { label: 'Reset user', value: true, primary: true }]);
    if (!ok) return;
    LOG.info('user.reset', { keyed: keyMode() });
    S.sig = { ...DEF.sig }; // v2.42.12: the title block's names go with the user
    try { if (S.admPass && S.admPass.pass) post13({ action: 'phoneOut', phone: S.admPass.phone }).catch(() => {}); } catch (e) { /* signed out here */ } S.admPass = null; S.setupAk = null; S.join13 = null; S.teamMe = null; S.teamSnap = null; S.mbx = null; S.coStyle = null; S.logoBy = ''; dbDel('packs', '~apprkey').catch(() => {}); // (beta 7.85) an admin's pass and key, the confirmed email and the company's style go too
    S.user = null; S.adminMe = null; S.companyKey = ''; S.keyCompany = ''; S.adminKey = null; S.onlineAdminKey = ''; S.listKe = null; S.setupHere = false; S.cloud = null; S.inviteCo = ''; S.inviteCos = []; S.inviteCode = ''; S.joinRole = null; inviteNoKey = ''; moveFill = null; S.credit = null; ttKeySet(''); persist(); // (beta 7.60: the TomTom key goes too) v2.42.4: + the sheet's Admin key, a move (v2.42.6: the credits shown; exports owed stay)
    ['pfName', 'pfMobile', 'pfEmail', 'pfIdNo'].forEach((id) => { $(id).value = ''; }); keyIn = ''; renderAreaChips([], []);
    renderWho(); renderTeamInfo(); openProfile(true);
  });
  $('editMe').addEventListener('click', () => openProfile(false));
  /* ---- moving the user to another phone (v2.15): one link or QR code with the company list and the user's details ---- */
  $('moveBtn').addEventListener('click', () => guard(async () => {
    if (!S.user) { toast('Enter your details first'); return; }
    const base = webBase();
    if (!base) { toast('No website address for the link: open G-eSAA from its website once, or ask your admin', 5000); return; }
    const keM = staffPhone() && !sheetV13() /* (beta 7.86, gap 4) */ ? listKeyEnc() : null; // v2.42.5: the admin company's staff take the encrypted admin key along
    const u = S.user, mv = b64u.enc(enc8(JSON.stringify({ n: u.name, m: u.mobile, e: u.email, c: u.company, ...(u.idno ? { i: u.idno } : {}), ...(keM ? { ke: { salt: keM.salt, iv: keM.iv, data: keM.data } } : {}), ...(S.companyKey ? { h: hideKey(S.companyKey) } : {}), ...(myRegions().length ? { r: myRegions() } : {}), ...(myTerrs().length ? { t: myTerrs() } : {}) }))); // v2.24: the key masked (h); v2.25: regions, territories
    let list = '', link = '';
    if (S.team && depOf(sheetUrl()) && navigator.onLine && (await shortJoin())) { // v2.42.6: the sheet keeps the details 6 hours: the link names only their code
      try {
        const j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'makeMove', rkey: (S.team.src && S.team.src.key) || '', ckey: S.companyKey || '', ...(S.onlineAdminKey ? { key: S.onlineAdminKey } : {}), mv }) });
        if (j && j.ok && /^[A-Za-z0-9]{8,24}$/.test(String(j.code || ''))) link = await shortCodeLink(j.code, 'm');
        LOG.info('user.move.short', { ok: !!link, err: j && j.error ? String(j.error).slice(0, 40) : '' });
      } catch (e) { LOG.warn('user.move.short', errInfo(e)); }
    }
    if (!link) {
      if (S.team) { const short = await shortJoin(); list = short ? short.slice(short.indexOf('#') + 1) : `join=${await packShare('PCT', { b: S.team.b, s: S.team.s, k: S.team.k })}`; }
      link = `${base}#${list ? `${list}&` : ''}mv=${mv}`;
    }
    qrLink = link; qrAlt = null;
    await showQr(`Move to another ${DEVO}`, `${/#m=/.test(link) ? 'This link works for 6 hours, and for 10 minutes after it is first opened; the new phone needs internet. ' : ''}On the new phone, open G-eSAA and tap Scan QR code on its first screen (already set up: Settings → Update the company list → Scan QR), then point it at this code. G-eSAA reads it with its own camera; “From a picture” reads a screenshot of it. Or send yourself the link and open it there. Your company list and details (name, mobile, email, company) are filled in for a check: tap Save. Projects and photos: Export → Backup on this ${DEV}, then on the new phone Projects → Open shared projects. Admins enter the admin PIN again. The link carries your details: send it only to yourself.`, link);
    $('qrLinkBtn').textContent = 'Send the link to myself';
  }, 'Not ready'));
  async function applyMove(code) {
    let o = null;
    try { o = JSON.parse(new TextDecoder().decode(b64u.dec(code))); } catch (e) { o = null; }
    if (!o || !o.n || !o.e) { toast(`That move link is damaged. Make a new one on the old phone (Settings → Move to another ${DEVO}).`, 5500); return false; }
    if (S.user && S.user.email && S.user.email !== String(o.e).toLowerCase()) {
      const ok = await ask(`Use these details on this ${DEV}?`, `This ${DEV} is set up for ${S.user.name}. Replace with ${o.n}? Projects and photos stay on the ${DEV}.`, [{ label: 'Cancel', value: false }, { label: 'Replace', value: true, primary: true }]);
      if (!ok) return false;
      if (keyMode() && normCo(String(o.c || '')) !== normCo(S.keyCompany)) { S.companyKey = ''; S.keyCompany = ''; S.cloud = null; S.adminKey = null; persist(); } // v2.42.4: the phone's key was another company's (kept, it stamped the new user's records with it)
    }
    moveFill = { name: String(o.n).slice(0, 80), mobile: String(o.m || '').slice(0, 30), email: String(o.e).slice(0, 120), company: String(o.c || '').slice(0, 100), idno: String(o.i || '').slice(0, 40), key: o.h ? unhideKey(o.h) : o.k ? normKey(o.k).slice(0, 40) : '',
      regions: Array.isArray(o.r) ? o.r.filter((x) => REGIONS.includes(x)) : [], terrs: Array.isArray(o.t) ? o.t.filter((x) => TERRS.includes(x)) : [] };
    if (o.ke && S.team && moveFill.company && adminCoSet().has(normCo(moveFill.company))) keepListKe(o.ke, S.team); // v2.42.5: the admin company's staff only
    LOG.info('user.move', { keyed: !!(o.h || o.k), ke: !!o.ke });
    openProfile(!profileOk());
    toast('Your details are filled in: check them, then tap Save', 5000);
    return true;
  }

  /* ---- signing and packing the list ---- */
  const b64u = {
    enc: (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec: (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  };
  const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, enc8 = (t) => new TextEncoder().encode(t);
  function cryptoOk() { if (window.crypto && crypto.subtle) return true; toast('This needs a secure (https) page or the Android app', 5000); return false; }
  async function newAdminKey() {
    const kp = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
    S.adminKey = { pub: b64u.enc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), priv: await crypto.subtle.exportKey('jwk', kp.privateKey) };
    persist();
  }
  async function signText(text) {
    const key = await crypto.subtle.importKey('jwk', S.adminKey.priv, EC, false, ['sign']);
    return b64u.enc(new Uint8Array(await crypto.subtle.sign(SIG, key, enc8(text))));
  }
  async function verifyText(text, sig, pub) {
    try { const key = await crypto.subtle.importKey('raw', b64u.dec(pub), EC, false, ['verify']); return await crypto.subtle.verify(SIG, key, b64u.dec(sig), enc8(text)); } catch (e) { return false; }
  }
  async function packShare(kind, obj) {
    const json = JSON.stringify(obj);
    if ('CompressionStream' in window) {
      try { const z = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); return `${kind}1:${b64u.enc(new Uint8Array(z))}`; } catch (e) { /* plain below */ }
    }
    return `${kind}0:${b64u.enc(enc8(json))}`;
  }
  async function unpackShare(text) {
    const m = /^(PCT|PCA)([01]):([A-Za-z0-9_-]+)$/.exec(String(text || '').trim());
    if (!m) return null;
    const raw = b64u.dec(m[3]);
    const json = m[2] === '1' ? new TextDecoder().decode(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : new TextDecoder().decode(raw);
    return { kind: m[1], obj: JSON.parse(json) };
  }
  /* The list's private key travels inside the list, encrypted with the admin PIN (PBKDF2 → AES-GCM). */
  async function pinKey(pin, saltB64) {
    const base = await crypto.subtle.importKey('raw', enc8(pin), 'PBKDF2', false, ['deriveKey']), m = /^i(\d{6})_(.+)$/.exec(saltB64); // ((beta 7.85, settings 4.7) more rounds with a long PIN: their number stands before the salt)
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64u.dec(m ? m[2] : saltB64), iterations: m ? Math.min(900000, +m[1]) : 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encPriv(jwk, pin) {
    const salt = `${pinLong(pin) ? 'i310000_' : ''}${b64u.enc(crypto.getRandomValues(new Uint8Array(16)))}`, iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pinKey(pin, salt), enc8(JSON.stringify(jwk))));
    return { salt, iv: b64u.enc(iv), data: b64u.enc(data) };
  }
  async function decPriv(ke, pin) {
    try { const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u.dec(ke.iv) }, await pinKey(pin, ke.salt), b64u.dec(ke.data)); return JSON.parse(new TextDecoder().decode(out)); }
    catch (e) { return null; }
  }
  /* v2.42.5: the list's admin key, encrypted with the admin PIN, is no longer inside the list that every join link, QR code, vendor
     invite and the online sheet carry (anyone holding it could try PINs offline). The list says only that it has one (KE_APART: an
     older phone then asks for the PIN and refuses it, as for a wrong PIN). The encrypted key goes to the admin company's staff only:
     in their invites (admin staff, a coworker of the admin company, Move to another phone) and from the online sheet to the admin
     phone and the admin company's company key. Each phone keeps its copy in S.listKe, for the list key it opens. */
  const KE_APART = { salt: 'apart', iv: 'apart', data: 'apart', apart: 1 };
  const keApart = (t) => !!(t && t.keyEnc && t.keyEnc.apart);
  const keOk = (ke) => !!ke && typeof ke === 'object' && !ke.apart && ['salt', 'iv', 'data'].every((k) => typeof ke[k] === 'string' && /^[A-Za-z0-9_-]{8,2000}$/.test(ke[k]));
  /** The encrypted admin key of this phone's list: inside an older list, else this phone's copy for the list's key; null if none. */
  function listKeyEnc() {
    const t = S.team; if (!t || !t.keyEnc) return null;
    if (!keApart(t)) return t.keyEnc;
    const L = S.listKe; return L && L.id === t.id && L.key === t.key && keOk(L.ke) ? L.ke : null;
  }
  /** Keeps an encrypted admin key for a list (force: from the admin's own save or the online sheet; else only when none is kept). */
  function keepListKe(ke, team, force) {
    if (!keOk(ke) || !team || !team.key) return false;
    const L = S.listKe; if (!force && L && L.id === team.id && L.key === team.key && keOk(L.ke)) return false;
    S.listKe = { id: team.id, key: team.key, ke: { salt: ke.salt, iv: ke.iv, data: ke.data } }; persist(); return true;
  }
  /** Does a decrypted key belong to this public key (raw P-256, base64url)? A wrong copy then counts as a wrong PIN. */
  const jwkIsKey = (jwk, pub) => { try { const r = b64u.dec(pub); return !!jwk && r.length === 65 && b64u.enc(r.slice(1, 33)) === jwk.x && b64u.enc(r.slice(33, 65)) === jwk.y; } catch (e) { return false; } };
  const NO_KE = () => `This ${DEV} does not have the admin key of \u201c${(S.team && S.team.name) || 'the list'}\u201d: since v2.42.5 it is no longer in the join links. Ask your admin for an invite for admin staff (Settings \u2192 Invite admin staff, or Share list with only your admin company ticked), or a coworker of the admin company for theirs (Settings \u2192 Invite a coworker).`;
  /** v2.42.5: the list's admin key with the PIN: null for a wrong PIN; throws when this phone has no encrypted copy. */
  async function unlockListKey(pin) {
    const ke = listKeyEnc(); if (!ke) throw new Error(NO_KE());
    const jwk = await decPriv(ke, pin); return jwk && jwkIsKey(jwk, S.team.key) ? jwk : null;
  }
  /** Is this phone the admin company's (its staff may hold and pass on the encrypted admin key)? */
  const staffPhone = () => holdsListKey() || (keyMode() ? adminCoSet().has(normCo(S.keyCompany)) : !!(S.user && S.user.company && adminCoSet().has(normCo(S.user.company))));
  /** The &ke= part of an invite: only for the admin company (all the invite's companies are admin companies) and from its staff. */
  function keTail(cos) {
    if (sheetV13()) return ''; // (beta 7.86, gap 4: with the script v2.43.13 the locked key leaves the phone in no link: an admin's phone asks the sheet for it)
    const ke = listKeyEnc(), L = (cos || []).filter(Boolean);
    return ke && L.length && L[0] !== '*' && L.every((c) => adminCoSet().has(normCo(c))) && staffPhone() ? `&ke=${b64u.enc(enc8(JSON.stringify({ salt: ke.salt, iv: ke.iv, data: ke.data })))}` : '';
  }

  /* ---- v2.22: admin approval codes (reopening a completed project; (stage 11, small) no longer deleting one. The code's text stays
     "polecam-delete|…": a phone on an older version still asks for one to delete a completed project, and the admin's code still works) ---- */
  const REQ_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const reqCode = () => { const r = crypto.getRandomValues(new Uint8Array(6)); const c = [...r].map((x) => REQ_ABC[x % REQ_ABC.length]).join(''); return `${c.slice(0, 3)}-${c.slice(3)}`; };
  const normReq = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  /** The 6-digit approval code for one request code: HMAC-SHA-256 with the list's approval key (pol.otp). */
  async function approvalCode(secret, req) {
    const k = await crypto.subtle.importKey('raw', b64u.dec(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc8(`polecam-delete|${normReq(req)}`)));
    return String((((h[0] & 0x7f) << 24) | (h[1] << 16) | (h[2] << 8) | h[3]) % 1000000).padStart(6, '0');
  }
  /** Asks for an admin's approval on this phone: the approval code for a fresh request code, or the admin PIN typed by an admin. */
  async function adminApproves(what) {
    const P = pol(), req = reqCode();
    if (isAdmin() && !(S.team && S.team.keyEnc) && !P.otp) return true; // an older list with no PIN key and no approval key: its admin's phone decides
    LOG.info('approve.ask', { what: what.slice(0, 60) });
    const v = await askPin('Admin approval needed', `${what} needs an admin's approval. Send this request code to an admin (Settings → Admin settings → Approve a request) and type the 6-digit code you get back. It works only for this request. An admin who is with you can type the admin PIN instead.`, { code: req, max: 64, placeholder: 'Approval code or admin PIN' });
    if (!v) return false;
    if (/^\d{6}$/.test(v) && P.otp && v === await approvalCode(P.otp, req)) { LOG.info('approve.ok', { by: 'code' }); return true; }
    if (/^[A-Za-z0-9]{4,64}$/.test(v) && S.team && listKeyEnc() && (await unlockListKey(v).catch(() => null))) { LOG.info('approve.ok', { by: 'pin' }); return true; } // v2.42.5: this phone's copy of the admin key
    LOG.warn('approve.wrong');
    toast(P.otp ? 'Not approved: wrong code or PIN. Each request has its own code: ask the admin again with the new request code.' : 'Not approved: wrong admin PIN. This company list has no approval codes yet: the admin saves the list once with G-eSAA 2.22.', 7000);
    return false;
  }
  $('admKmzPass').addEventListener('input', () => {
    const v = $('admKmzPass').value.trim();
    $('admKmzInfo').textContent = !v ? 'Empty: shared KMZ files are not locked.' : kmzHasKey(v) ? '⚠ This password holds your company key: every phone of the list would get it. A random password is safer.' : 'Shared PAT, cleanup and FAT KMZ files are locked with this password. Update every phone to v2.22 first: older versions cannot open locked files.';
  });
  $('admOwner').addEventListener('change', () => { if (admDraft) admDraft.pol.owner = $('admOwner').value; if (admKmzAuto && $('admKmzPass').value.trim() === admKmzAuto) { admKmzAuto = autoKmzFor($('admOwner').value); $('admKmzPass').value = admKmzAuto; } });
  $('admReqGo').addEventListener('click', () => guard(async () => {
    const req = normReq($('admReq').value), out = $('admReqOut');
    if (req.length !== 6) { toast('Type the 6-character request code from the user’s phone, e.g. K7Q-2M9'); return; }
    const sec = S.team && S.team.pol && S.team.pol.otp;
    if (!sec) { out.hidden = false; out.textContent = 'This list has no approval key yet: tap Send to all phones once, let the phones update, then get the code.'; return; }
    const code = await approvalCode(sec, req);
    out.hidden = false; out.textContent = `Approval code for ${req.slice(0, 3)}-${req.slice(3)}: ${code.slice(0, 3)} ${code.slice(3)}`;
    LOG.info('approve.code');
  }, 'No code'));

  /* ---- v2.22: the shared KMZ lock. In the KMZ shared for the defect cleanup and the FAT, the G-eSAA data (points.json, the
     photos) is encrypted and sealed (AES-GCM, key from the list's KMZ password with PBKDF2): Google Earth still shows doc.kml,
     but the data can be read only with the password, and any change to it makes the file refused. ---- */
  const SEAL_ITER = 150000;
  const sha256hex = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((x) => x.toString(16).padStart(2, '0')).join('');
  let admKmzAuto = '';
  const coShort = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').trim().split(/\s+/)[0] || 'ORG';
  /** The suggested password with the admin company chosen on the screen (the random part stays). */
  const autoKmzFor = (owner) => `${admKmzAuto.split('_')[0]}_${coShort(owner || (S.user && S.user.company))}`;
  /** A new random KMZ password: 128 bits (26 characters) and the admin company. Not the company key: the password goes to every
      phone of the list, and a company key there would let anyone sign in to the online sheet as that company. */
  function suggestKmzPass(company) {
    const r = crypto.getRandomValues(new Uint8Array(17)), abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let bits = 0, acc = 0, out = '';
    for (const b of r) { acc = (acc << 8) | b; bits += 8; while (bits >= 5 && out.length < 26) { out += abc[(acc >> (bits - 5)) & 31]; bits -= 5; } }
    return `${out}_${coShort(company)}`;
  }
  /** The KMZ password holds this phone's company key (the format 9CCA68FC9388_GLOBE): warned, as the list would carry the key. */
  const kmzHasKey = (pass) => { const k = normKey(S.companyKey); return k.length >= 8 && normKey(pass).includes(k); };
  /** v2.28: the KMZ lock password: the online sheet's (Settings → KMZ password) where it has one, else the company list's. */
  /** v2.28: the KMZ password: the one in the signed list (the admin saves the sheet's into it), else the online sheet's, so
      every phone of a list version locks with the same one; files are opened with either (and the older ones). */
  const sheetKmzPass = () => (S.team && S.team.src && S.cloud && S.cloud.src === S.team.src.url && S.cloud.kmzPass) || '';
  const kmzPassNow = () => pol().kmzPass || sheetKmzPass() || '';
  async function kmzKey(pass, saltB64) {
    const base = await crypto.subtle.importKey('raw', enc8(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64u.dec(saltB64), iterations: SEAL_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  /** files: [{ name: 'polecam/…', data }] → the sealed set (polecam/seal.json, polecam/sealed/…); null when no password is set.
      Each file is encrypted on its own (its name bound in), with its IV in the encrypted manifest; the plain copy is let go at once. */
  async function sealFiles(files, pre, outside) {
    const pass = S.team && kmzPassNow(); if (!pass) return null;
    const salt = b64u.enc(crypto.getRandomValues(new Uint8Array(16))), key = await kmzKey(pass, salt), out = [], ivs = {};
    let i = 0;
    for (const f of files) {
      busy(`Locking the data ${++i} / ${files.length}`, i / files.length);
      const rel = f.name.slice(pre.length), iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = typeof f.data === 'string' ? enc8(f.data) : f.data;
      f.data = null; // the plain bytes are not kept next to the locked ones (memory on big projects)
      out.push({ name: `${pre}sealed/${rel}.bin`, data: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc8(rel) }, key, plain)) });
      ivs[rel] = b64u.enc(iv);
    }
    const out2 = {}; // v2.23: the SHA-256 of each file of the map part (doc.kml, files/…): an edit of the pins is detected too
    for (const f of outside || []) out2[f.name] = await sha256hex(typeof f.data === 'string' ? enc8(f.data) : f.data);
    const ivm = crypto.getRandomValues(new Uint8Array(12));
    const man = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivm, additionalData: enc8('manifest') }, key, enc8(JSON.stringify({ v: 1, files: ivs, outside: out2, at: new Date().toISOString() }))));
    const head = { app: 'G-eSAA', seal: 1, kdf: 'PBKDF2-SHA256', iter: SEAL_ITER, salt, org: S.team.id, orgName: S.team.name, manifest: { iv: b64u.enc(ivm), data: b64u.enc(man) } };
    return [{ name: `${pre}seal.json`, data: JSON.stringify(head) }, ...out];
  }
  /** A sealed KMZ opened: a reader like zipReader's, where pre/points.json, pre/photos/… are the decrypted files. Every locked
      file is checked before anything is read from it, so a changed file is refused before any record is saved. */
  async function unsealZip(z, pre) {
    let head = null; try { head = JSON.parse(new TextDecoder().decode(await z.get(`${pre}seal.json`))); } catch (e) { head = null; }
    if (!head || head.seal !== 1 || !head.salt || !head.manifest || !(head.iter >= 100000 && head.iter <= 2000000)) throw new Error('This KMZ’s locked G-eSAA data is damaged: it is not opened.');
    const P = pol(), cands = [...new Set([kmzPassNow(), sheetKmzPass(), P.kmzPass, ...(P.kmzOld || [])].filter(Boolean))];
    // v2.23: shown as an alert: the KMZ was edited by someone outside the app after it was shared
    const changed = (what) => Object.assign(new Error(`${what || 'The defect list (the G-eSAA data) in this KMZ'} was changed after the KMZ was shared, outside G-eSAA: it was edited by unauthorized personnel, or the file was damaged on the way. It is not opened. Ask the sender for the original file.`), { tampered: true });
    busy('Unlocking the data…');
    let key = null, man = null;
    for (const c of cands) { // the password is found by the manifest it opens (nothing in the file tells it apart)
      const k = await kmzKey(c, head.salt);
      try { man = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u.dec(head.manifest.iv), additionalData: enc8('manifest') }, k, b64u.dec(head.manifest.data)))); key = k; break; } catch (e) { /* not this one */ }
    }
    if (!key) {
      LOG.warn('seal.nokey', { org: head.orgName || '', mine: (S.team && S.team.name) || '' });
      throw new Error(S.team && head.org === S.team.id ? `This KMZ is locked with a KMZ password this ${DEV} does not have (or its data was changed): update the company list (Sync, or Settings → Your company → More → Use a new join link), then open it again.`
        : `This KMZ is locked by “${head.orgName || 'another organisation'}”. Only phones with that organisation's company list can open it.`);
    }
    const ivs = (man && man.files) || {}, files = new Set(Object.keys(ivs));
    if (!files.has('points.json')) throw changed();
    const extra = z.names.filter((n) => n.startsWith(`${pre}sealed/`) && !files.has(n.slice(pre.length + 7, -4)));
    if (extra.length) throw changed();
    const dec = async (rel) => {
      const ct = await z.get(`${pre}sealed/${rel}.bin`); if (!ct) throw changed();
      try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u.dec(ivs[rel]), additionalData: enc8(rel) }, key, ct)); } catch (e) { throw changed(); }
    };
    let n = 0; const plainPts = await dec('points.json');
    for (const rel of files) { busy(`Checking the locked data ${++n} / ${files.size}`, n / files.size); if (rel !== 'points.json') await dec(rel); } // all checked first
    const outside = man.outside; // v2.23: the map part, as shared (older locked files have no list of it)
    if (outside && typeof outside === 'object') {
      const now = z.names.filter((x) => !x.startsWith(pre) && !x.endsWith('/'));
      const mapChanged = () => changed('The map part of this KMZ (doc.kml: the pins, balloons and their photos)');
      if (now.length !== Object.keys(outside).length || now.some((x) => !(x in outside))) throw mapChanged();
      for (const [nm, h] of Object.entries(outside)) { const b = await z.get(nm); if (!b || (await sha256hex(b)) !== h) throw mapChanged(); }
    }
    LOG.info('seal.open', { files: files.size });
    const get = async (nm) => {
      if (!nm.startsWith(pre)) return z.get(nm);
      const rel = nm.slice(pre.length);
      if (!files.has(rel)) return null;
      return rel === 'points.json' ? plainPts : dec(rel);
    };
    return { names: [...z.names.filter((x) => !x.startsWith(pre)), ...[...files].map((r) => pre + r)], has: (nm) => (nm.startsWith(pre) ? files.has(nm.slice(pre.length)) : z.has(nm)), get, sealed: true, org: head.orgName || '' };
  }

  /* ---- small dialog ---- */
  var askEsc = null; // v2.42.27
  function ask(title, text, buttons) {
    try { if (qrMaking) qrEnd(); } catch (e) { /* (before that part of the app has run) */ } // v2.43 beta 2.1: a QR screen opened at the tap gives way to the question (no code was made)
    const btns = buttons || [{ label: 'Cancel', value: false }, { label: 'OK', value: true, primary: true }];
    $('askTitle').textContent = title; $('askText').textContent = words13(text || '');
    const row = $('askBox').querySelector('.row'); row.innerHTML = '';
    const tiles = btns.some((b) => b.tile); row.classList.toggle('tiles', tiles); $('askBox').querySelector('.panel').classList.toggle('hasx', btns.some((b) => b.x)); // beta 4.6: big icon tiles (a caption under each), a quiet ✕
    const pins = btns.some((b) => b.pin); row.classList.toggle('pins', pins); $('askBox').classList.toggle('pinask', pins); if (pins) $('askBox').querySelector('.panel').scrollTop = 0; // (beta 7.9, Add Pin) the kinds of pin, in their groups (pinAsk)
    const stack = btns.length > 2 && !tiles && !pins && !btns.some((b) => b.row); /* ((beta 7.57) b.row: side by side, in the order given) */ row.classList.toggle('stack', stack); row.classList.toggle('wrap', btns.some((b) => b.full)); // v2.19: three or more choices are listed one under another, Cancel last
    const list = stack ? btns.filter((b) => b.label !== 'Cancel').concat(btns.filter((b) => b.label === 'Cancel')) : btns;
    return new Promise((res) => {
      let mine = null, gbox = null; const done = (v) => { $('askBox').hidden = true; if (askEsc === mine) askEsc = null; res(v); };
      list.forEach((b) => {
        const el = document.createElement('button'); el.type = 'button'; el.className = `btn grow${b.primary ? ' primary' : ''}${b.danger ? ' danger' : ''}${b.full ? ' full' : ''}`; el.textContent = b.label; // ((beta 7.61, G) b.full: a row of its own under the others // ((beta 7.59, Recently deleted) b.danger: Delete, Remove for good)
        if (b.x) { el.className = 'btn askx'; el.textContent = '✕'; el.setAttribute('aria-label', b.label); el.title = b.label; } // (beta 4.6: Later as a quiet ✕ in the corner)
        else if (b.tile) { el.className = `btn tile${b.primary ? ' primary' : ''}`; el.textContent = b.caption || b.label; el.setAttribute('aria-label', b.label); el.title = b.label; if (b.sub) { const sm = document.createElement('small'); sm.textContent = b.sub; el.appendChild(sm); } } // (a second, smaller line)
        else if (b.pin) { // (beta 7.9, Add Pin) its symbol (the app's own SVG, symSvg), its name, a small line, NEW; in its group (b.group: the first of a group)
          el.className = 'btn ptile'; el.textContent = ''; el.dataset.kind = b.value; el.setAttribute('aria-label', b.label);
          const sy = document.createElement('span'); sy.className = 'psym'; sy.innerHTML = b.pin.svg; const nm = document.createElement('b'); nm.textContent = b.pin.name; const sm = document.createElement('small'); sm.textContent = b.pin.sub; el.append(sy, nm, sm);
          if (b.pin.isNew) { const nw = document.createElement('span'); nw.className = 'pnew'; nw.textContent = 'NEW'; nw.setAttribute('aria-hidden', 'true'); el.appendChild(nw); }
          if (b.group) { gbox = document.createElement('div'); gbox.className = 'pgrp'; gbox.setAttribute('role', 'group'); gbox.setAttribute('aria-label', b.group); const h = document.createElement('div'); h.className = 'pgrpt'; h.textContent = b.group; h.setAttribute('aria-hidden', 'true'); gbox.appendChild(h); row.appendChild(gbox); }
        }
        if (b.icon && !b.x) { const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', `#${b.icon}`); sv.appendChild(u); sv.setAttribute('class', 'aic'); sv.setAttribute('aria-hidden', 'true'); el.insertBefore(sv, el.firstChild); el.classList.add('ic1'); } // beta 4.6: an icon before the words (a sprite id)
        el.addEventListener('click', () => done(b.value));
        (b.pin && gbox ? gbox : row).appendChild(el);
      });
      // v2.42.27: Esc on a computer answers Cancel (Keep, Keep editing, Back to the form…), or the only button; a question with
      // neither stays until a button is pressed (never a guess: the Unsaved record question's Discard is not taken)
      const c = btns.length === 1 ? btns[0] : btns.find((b) => b.esc) || btns.find((b) => /^(Cancel|Keep|Keep editing|Not now|No|Close|Back|Back to the form|Later)$/.test(b.label)); // (beta 4.6: + Later)
      askEsc = mine = c ? () => done(c.value) : null;
      $('askBox').hidden = false;
    });
  }

  /* ---- accepting a list ---- */
  /** allowSwitch: false on the update path, where only a newer version of the same list (from one of its admins) is taken. */
  async function acceptTeam(obj, allowSwitch, opts) {
    let body;
    try { body = JSON.parse(obj.b); } catch (e) { body = null; }
    if (!validTeam(body)) throw new Error('This is not a G-eSAA company list');
    if (ORG && body.id !== ORG.id) throw new Error(`This G-eSAA is set up for “${ORG.name}” only. Ask your admin for its join link.${BETA ? ' A test invite? Turn on \u201cTest with separate data\u201d first (Settings \u203a G-eSAA Beta).' : ''}`);
    const signer = obj.k === -1 ? (body.key ? { n: 'admin company', k: body.key } : null) : obj.k === -2 ? (body.prevKey ? { n: 'admin company', k: body.prevKey } : null) : Number.isInteger(obj.k) ? body.admins[obj.k] : null;
    if (!signer || !(await verifyText(obj.b, obj.s, signer.k))) throw new Error('Not accepted: this company list is damaged or was changed after it was signed');
    const seen = (S.teamSeen = S.teamSeen || {})[body.id] || 0;
    if (body.rev < seen) throw new Error(`Not accepted: this is version ${body.rev} of “${body.name}”, older than version ${seen} this ${DEV} already had`);
    const cur = S.team;
    if (ORG && ORG.key && !(cur && cur.id === body.id)) { // (beta 7.85) a first list: the owner's key signed it, or one handed over from it
      let own = null; try { own = await chainKeys(body.id, ORG.key, body.chain); } catch (e) { LOG.warn('list.chain', { n: (body.chain || []).length }); }
      if (!own || !own.has(signer.k)) throw new Error(`Not accepted: this “${body.name}” list was not made with the admin PIN this G-eSAA expects. Ask your admin for a new join link.`);
    }
    if (cur && cur.id === body.id) {
      if (body.rev <= cur.rev) return { same: true, msg: `This ${DEV} already has the latest list (version ${cur.rev})` };
      const trusted = [cur.key, ...(cur.admins || []).map((a) => a.k)].filter(Boolean);
      if (!trusted.includes(signer.k)) throw new Error(`Not accepted: this update of “${cur.name}” was not made with its admin PIN${signer.n !== 'admin company' ? ` (signed by ${signer.n})` : ''}`);
    } else {
      if (cur && !allowSwitch) throw new Error(`Not accepted: this is a different company list (code ${listCode(body)}), not an update of “${cur.name}” (code ${listCode(cur)}). To change lists, use Settings → Your company → More → Switch list.`);
      const quiet = opts && opts.quiet && (!cur || (ORG && body.id === ORG.id)); // a company key vouches for it
      const ok = quiet || await ask(cur ? 'Switch to a different company list?' : 'Use this company list?',
        `${body.name} (code ${listCode(body)})\n${body.pol && body.pol.owner ? `Admin company: ${body.pol.owner}` : body.admins.length ? `Admin${body.admins.length === 1 ? '' : 's'}: ${body.admins.map((a) => a.n).join(', ')}` : 'No admin company set'}`
        + (cur ? `\n\nThis is NOT an update of “${cur.name}” (code ${listCode(cur)}): it is another list, made by whoever holds its admin key. Switch only if your admin told you to.` : ''),
        [{ label: 'Cancel', value: false }, { label: cur ? 'Switch' : 'Use this list', value: true, primary: true }]);
      if (!ok) return { cancelled: true };
    }
    const wasAdmin = isAdmin();
    if (keApart(body) && cur && cur.id === body.id && cur.key === body.key && keOk(cur.keyEnc) && staffPhone()) keepListKe(cur.keyEnc, cur); // v2.42.5: the admin company's phones keep the key they had; the others drop it
    S.team = { ...body, b: obj.b, s: obj.s, k: obj.k }; S.teamSeen[body.id] = Math.max(seen, body.rev); persist();
    const note = wasAdmin && !isAdmin() && cur && cur.id === body.id ? ' The admin PIN was changed: enter the new PIN under Manage to stay an admin.' : '';
    return { ok: true, msg: `Company list “${body.name}” version ${body.rev}.${note}` };
  }
  let teamSwitch = false; // set only by Settings → Switch to another list (or when the phone has no list yet)
  async function importTeamText(text, opts) {
    if (!cryptoOk()) return false;
    let p = null;
    try { p = await unpackShare(joinText(text)); } catch (e) { p = null; }
    if (!p) { toast('That is not a G-eSAA join link or company list', 4000); return false; }
    if (p.kind !== 'PCT') { toast('That is an admin request from an older version. Since v2.1 admins are the staff of the admin company: choose that company in your profile and enter the admin PIN.', 6000); return false; }
    try {
      const r = await acceptTeam(p.obj, teamSwitch || !S.team, opts);
      if (r.cancelled) return false;
      toast(r.msg, 4500); afterTeamChange();
      if (S.team.src) cloudSync(true).then(() => { afterTeamChange(); if (!$('profile').hidden) renderCoSelect($('pfCompany').value); });
      return true;
    } catch (e) { toast(e.message, 6500); return false; }
  }
  function afterTeamChange() {
    if (S.user && pol().owner && normCo(S.user.company) === normCo(pol().owner) && !adminUserOk()) {
      const v13 = sheetV13(), sv = S.cloud; S.adminKey = null; S.user = { ...S.user, company: '' };
      if (keyMode() && normCo(S.keyCompany) === normCo(pol().owner)) { S.companyKey = ''; S.keyCompany = ''; S.cloud = null; } // v2.42.4: its key read every task
      if (v13) { keysGone13(); /* (gap 3) */ S.cloud = { src: sv.src, sv: sv.sv, at: sv.at, companies: [], admins: sv.admins || [], tasks: [], packs: [] }; persist(); toast(admOutSay('gone'), 7000); return; } // ((beta 7.85, settings 4.1) no longer an admin: Admin closes and the owner's key goes; the projects stay)
      persist();
      const msg = `Your admin has not added ${S.user.email} as a ${pol().owner} user. Choose your own company.`;
      if ($('profile').hidden) openProfile(true);
      $('pfErr').textContent = msg; $('pfErr').hidden = false; toast(msg, 6500);
    }
    refreshTypes();
    renderTeamInfo(); permAfter(); // ((beta 7.16, Permissions) a new list version: what this user may do, shown anew)
    if (!$('profile').hidden) renderCoSelect($('pfCompany').value || (S.user && S.user.company) || '');
    if (!keyMode() && S.user && S.user.company && teamCos().length && !teamCos().includes(S.user.company)) {
      toast(`“${S.user.company}” is not on the new company list. Choose your company again.`, 5000);
      if ($('profile').hidden) openProfile(true);
    }
  }
  function renderTeamInfo() {
    const t = S.team;
    const own = t && t.pol && t.pol.owner;
    $('teamInfo').textContent = t ? `“${t.name}” v${t.rev} · ${isAdmin() ? `${teamCos().length} compan${teamCos().length === 1 ? 'y' : 'ies'} · ` : ''}${own ? `admin company ${own}` : t.key ? 'no admin company' : `admin${t.admins.length === 1 ? '' : 's'}: ${t.admins.map((a) => a.n).join(', ')}`}${isAdmin() ? ' · you are an admin' : isInspector() && own ? ' · your company' : ' · contractor user'}`
      : ORG ? `Not joined yet. Open the join link from your ${ORG.name} admin.` : `No company list on this ${DEV} yet. Open the join link from your admin.`;
    // v2.15: the list's details and its sharing are for the admin company; others see its name and keep it up to date
    const listAdmin = !t || isAdmin() || canManage();
    // v2.42: on the admin phone with an online sheet: Invite a vendor (the vendor companies only, the key from the sheet) and Invite admin
    //        staff (the admin company), in place of Share list
    const sheetAdmin = !!(t && t.src && isAdmin());
    const v10 = sheetV10(); $('inviteVendor').hidden = !sheetAdmin || v10; $('inviteAdminStaff').hidden = !sheetAdmin || v10; $('invPeople').hidden = !sheetAdmin || !v10; // (beta 7.59, invites) script v2.43.10: Invite people
    $('admInvOld').hidden = !sheetAdmin || v10; $('admInvLists').hidden = !sheetAdmin || !v10;
    $('creditsBtn').hidden = !(sheetAdmin && admKeyed()); // v2.42.7
    $('admPeopleBox').hidden = !sheetAdmin; $('admCreditsBox').hidden = $('creditsBtn').hidden; // (beta 7.59, admin) in Admin settings: People and invites, Field rules
    $('goAdmin').hidden = !listAdmin; $('teamShare').hidden = true; // (beta 7.59, invites) the same as Invite a coworker: kept, hidden
    $('teamMini').hidden = true; if (t && !listAdmin) $('teamMini').textContent = `Company list “${t.name}” version ${t.rev}${t.src ? ' · updates from the online sheet' : ''}.`; // (beta 7.59: the Your company card says it)
    $('adminLock').textContent = isAdmin() ? 'ADMIN' : canManage() ? 'PIN' : t ? 'VIEW' : 'SET UP';
    const foreign = !!(ORG && t && t.id !== ORG.id); // e.g. a list made on this phone before the app was tied to the organisation
    if (foreign) $('teamInfo').textContent = `This ${DEV} has another list (“${t.name}”). Open the join link from your ${ORG.name} admin to switch.`;
    $('teamManage').hidden = !canManage() || foreign || !$('goAdmin').hidden; // (beta 7.59, admin) one way in: Admin settings (#goAdmin)
    $('teamCreate').hidden = !!t || !!ORG;
    $('teamSwitch').hidden = !t || !listAdmin;
    $('syncModeBox').hidden = !(t && t.src); $('setSync').value = syncMode();
    renderCloudInfo(); renderSyncBtn(); renderCoCard();
    $('apprShowBtn').hidden = !canShowAppr(); // v2.28
    try { set13Show(); } catch (e) { /* while the app starts */ } // (beta 7.85)
  }
  /** (beta 7.59, admin) "1 min ago", "3 h ago", "yesterday", or the date. */
  function agoText(iso) {
    const t = Date.parse(iso); if (!t) return '';
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    if (s < 2 * 86400) return 'yesterday';
    return new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  }
  /** (beta 7.59, admin) Settings › Your company: the company in bold, the list's version and when it was synced (no online sheet: no "synced"). */
  function renderCoCard() {
    const t = S.team;
    $('coCard').hidden = !t; $('coHead').textContent = t ? 'Your company' : 'Company list';
    if (!t) return;
    const co = (keyMode() ? S.keyCompany : S.user && S.user.company) || '', c = t.src && S.cloud && S.cloud.src === t.src.url ? S.cloud : null;
    $('coName').textContent = co || t.name;
    $('coSub').textContent = `Company list version ${t.rev}${t.src ? ` · ${c && c.at ? `synced ${agoText(c.at)}` : 'not synced yet'}` : ''}`;
    const sl = sheetListsOn(); $('coLists').hidden = !sl; if (sl) $('coLists').textContent = `Lists from the online sheet, ${dayAt(c.at)}${navigator.onLine ? '' : ' · offline now'}`; // (beta 7.59, lists)
  }
  /** (beta 7.59, lists) This company list's online sheet sent lists with choices (kept on the phone). */
  function sheetListsOn() { const L = sheetLists(); return !!L && (Object.keys(LIST_NAMES).some((k) => sheetList(k)) || Object.values(L.defects || {}).some((a) => Array.isArray(a) && a.length)); }
  /** (beta 7.59, lists) "today 9:41 AM", "yesterday 9:41 AM" or "14 Dec 9:41 AM". */
  function dayAt(iso) {
    const d = new Date(iso); if (isNaN(d)) return '';
    const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), n = new Date(), y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
    return d.toDateString() === n.toDateString() ? `today ${t}` : d.toDateString() === y.toDateString() ? `yesterday ${t}` : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${t}`;
  }
  function coMoreSet(on) { $('coMoreBox').hidden = !on; $('coMore').setAttribute('aria-expanded', String(!!on)); $('coMore').textContent = on ? 'Less' : 'More'; }
  $('coMore').addEventListener('click', () => coMoreSet($('coMoreBox').hidden));
  async function scanTeamQr(sw) {
    const t = await scanQr(`Point the camera at the QR code: the company list on the admin’s phone, an invite, or your own “Move to another ${DEVO}” code`);
    if (!t) return;
    await handleInvite(t, sw);
  }
  /** A join link, an invite (company key, maybe with the list) or the list text itself. */
  async function handleInvite(text, sw) {
    const t = String(text || '').trim(), ci = (/[#&?]ci=([A-Za-z0-9_-]+)/.exec(t) || [])[1], ck = ci ? unhideKey(ci) || 'x' : (/[#&?]ck=([A-Za-z0-9%-]+)/.exec(t) || [])[1], hasList = /[#&]join=|^PCT[01]:/.test(t), jq = (/[#&]jq=([A-Za-z0-9_-]+)/.exec(t) || [])[1];
    // v2.42.6: the short links: j= (a join: the sheet, its read key, the list's key), i= (an invite the online sheet keeps: its code) and
    // m= (a move the sheet keeps 6 hours): the sheet answers with the list (checked against the key the link names) and the rest
    const sj = /[#&?]j=([A-Za-z0-9_-]{20,120})\.([A-Za-z0-9_-]{0,64})\.([A-Za-z0-9_-]{12,24})(?=[&#]|$)/.exec(t), sx = /[#&?]([im])=([A-Za-z0-9_-]{20,120})\.([A-Za-z0-9]{8,24})\.([A-Za-z0-9_-]{12,24})(?=[&#]|$)/.exec(t);
    const jqo = sj ? { s: sj[1], r: sj[2], f: sj[3] } : jq ? jqDecode(jq) : null;
    let got = null;
    if (sx && !hasList) { got = await sheetShort(sx[1], sx[2], sx[3], sx[4]); if (!got) return false; }
    const gi = !!(got && sx[1] === 'i'), mv = got && sx[1] === 'm' ? got.mv : (/[#&]mv=([A-Za-z0-9_-]+)/.exec(t) || [])[1];
    if (gi && got.kind) return join13(got, sx[3], sw); // (beta 7.85, settings 3.2) an invite by role: as what, the details, the 6 digits
    if (gi && got.v10 && !(await inviteWelcome(got))) return false; // (beta 7.59, invites) whom it joins and who invited, before any form: nothing saved yet
    let keInv = null; try { const r = (/[#&?]ke=([A-Za-z0-9_-]{20,4000})(?=[&#]|$)/.exec(t) || [])[1]; keInv = r ? JSON.parse(new TextDecoder().decode(b64u.dec(r))) : null; } catch (e) { keInv = null; } // v2.42.5
    const keKeep = () => { if (keInv && S.team && (!S.user || staffPhone()) && keepListKe(keInv, S.team)) LOG.info('invite.ke', {}); }; // a new phone (the invite names the admin company) or the admin company's
    let co = (/[#&?]co=([^&#]+)/.exec(t) || [])[1]; // v2.28: the company the invite is for (the user does not choose it)
    const cosRaw = gi ? (got.any ? '*' : encodeURIComponent(got.cos.join('|')) || undefined) : (/[#&?]cos=([^&#]+)/.exec(t) || [])[1], iv = gi ? sx[3] : (/[#&?]iv=([A-Za-z0-9]{8,24})(?=[&#]|$)/.exec(t) || [])[1]; // v2.41: several companies (the user chooses one), the sheet's invite code (v2.42.6: or from the sheet)
    const inv0 = { co: S.inviteCo, cos: S.inviteCos, code: S.inviteCode }, undoInv = () => { S.inviteCo = inv0.co; S.inviteCos = inv0.cos; S.inviteCode = inv0.code; persist(); }; // v2.42.4: put back when its list is refused
    if (cosRaw === '*') { S.inviteCos = ['*']; S.inviteCo = ''; persist(); } // v2.42: any vendor on the list
    else if (cosRaw) { let c = cosRaw; try { c = decodeURIComponent(cosRaw); } catch (e) { /* as is */ } S.inviteCos = c.split('|').map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 100)).filter(Boolean).slice(0, 50); S.inviteCo = ''; if (S.inviteCos.length === 1) co = encodeURIComponent(S.inviteCos[0]); persist(); }
    if (iv && !keyMode()) { S.inviteCode = iv; persist(); }
    if (gi && !keyMode()) { S.joinRole = got.role ? { code: sx[3], role: got.role, pick: got.role === 'fp' ? 'Field Partner' : 'Coordinator', tc: got.tc || '', tcName: got.tcName || '', src: got.url, at: new Date().toISOString() } : null; persist(); try { renderJoinRole(); } catch (e) { /* the profile not built yet */ } } // (beta 7.24, team setup) the role the link gives, applied when the email is confirmed (Settings → Team)
    if (co) { let c = co; try { c = decodeURIComponent(co); } catch (e) { /* as is */ } S.inviteCo = String(c).replace(/\s+/g, ' ').trim().slice(0, 100); if (!cosRaw) S.inviteCos = []; persist(); }
    if (mv) { // moving to this phone (v2.15): the list first, then the user's details for a check and Save
      if (got) { if (got.list) await takeSheetList(got.url, got.list, got.fp, '', sw, false); }
      else if (jqo && !hasList) await joinShort(jqo, sw);
      else if (hasList) { teamSwitch = !!sw || !S.team; try { await importTeamText(t, { quiet: false }); } finally { teamSwitch = false; } }
      return applyMove(mv);
    }
    if ((jqo || got) && !hasList) { const ok = got ? await takeSheetList(got.url, got.list, got.fp, '', sw, !!ck) : await joinShort(jqo, sw, !!ck); if (!ok) undoInv(); else keKeep();
      if (ok && gi && keyMode()) { undoInv(); toast(`This ${DEV} already belongs to ${S.keyCompany}. To join another company: Settings → Reset user.`, 6000); return true; } // v2.42.6 (as a key invite says)
      if (!ok || !ck) { if (ok) await inviteDone(co); return ok; } } // v2.26: a short invite: the list from the sheet, then its key
    else {
      if (!hasList && !ck) { toast('That is not a G-eSAA invite or join link', 4000); return false; }
      if (!hasList && S.team) keKeep(); // v2.42.5: a key invite without the list (the phone has it)
      if (hasList) { teamSwitch = !!sw || !S.team || !!ck; let okL = false; try { okL = await importTeamText(t, { quiet: !!ck }); } finally { teamSwitch = false; } if (!okL) { let lid = null; try { const p = await unpackShare(joinText(t)); lid = p && p.kind === 'PCT' ? JSON.parse(p.obj.b).id : null; } catch (e) { lid = null; } if (!(S.team && lid && S.team.id === lid)) { undoInv(); return false; } } keKeep(); } // v2.42.4: another list refused or cancelled: no invite either (an older version of this phone's list still brings its key)
      if (!ck) { await inviteDone(co); return true; }
    }
    let key = ck; try { key = decodeURIComponent(ck); } catch (e) { /* as is */ }
    if (normKey(key).length < 8) { toast('That invite link is damaged. Ask for a new one.', 5000); return false; }
    if (keyMode()) { if (normKey(key) !== normKey(S.companyKey)) toast(`This ${DEV} already belongs to ${S.keyCompany}. To join another company: Settings → Reset user.`, 6000); return true; }
    keyIn = normKey(key);
    if ($('profile').hidden) openProfile(!profileOk());
    renderProfileMode();
    toast('Invite received: enter your name, mobile and email, then Save', 4500);
    return true;
  }
  /** v2.42.3: after an invite without a company key: what it gave, or, where the online sheet needs a key and the phone has none,
      why it is not enough (v2.42.2 left "This phone already has the latest list" and "No invite yet", Save blocked). */
  async function inviteDone(co) {
    if (co && !S.inviteCode && !keyIn && !keyMode() && !holdsListKey() && !orgKeyed() && sheetUrl() && navigator.onLine) { // a new phone does not know yet whether the sheet uses company keys: ask it
      try { const j = await cloudRequest({ url: sheetUrl() }, null, { probe: true }); if (j && j.ok && j.strict === true) strictAt = sheetUrl(); } catch (e) { /* the next sync tells */ }
    }
    const vis = !$('profile').hidden, dead = keyOffered() && !keyMode() && !keyIn && !!(co || vis);
    inviteNoKey = dead ? S.inviteCo || '-' : '';
    if (vis) { if (co) renderCoSelect(S.inviteCo); else renderProfileMode(); }
    if (dead) { LOG.warn('invite.nokey', { co: !!co }); toast(`That invite${S.inviteCo ? ` to ${S.inviteCo}` : ''} has no company key, and your organisation’s online sheet needs one. Ask for a new invite (see Company invite).`, 8000); }
    else if (co || S.inviteCode) toast('Invite received: enter your name, mobile and email, then Save', 4500);
  }
  async function pasteJoin(sw) {
    let t = '';
    try { t = (navigator.clipboard && navigator.clipboard.readText) ? await withTimeout(navigator.clipboard.readText(), 1500, 'slow') : ''; } catch (e) { t = ''; }
    if (!/#join=|[#&]c[ki]=|[#&]jq=|[#&]mv=|[#&][jim]=|^PCT[01]:/.test(String(t).trim())) t = await promptText('Paste the link', 'The join or invite link your admin or a coworker sent.', 'https://…#…', '');
    if (!t) return;
    await handleInvite(t, sw || !!S.team);
  }
  $('pfPaste').addEventListener('click', () => pasteJoin(false));
  /** Welcome screen: join first; creating a new organisation only where this app is not tied to one. */
  function renderJoin() {
    $('pfCreateBox').hidden = !!ORG;
    $('pfJoinText').textContent = `Opening the invite link on this ${DEV} joins you with nothing to scan.`; // (B1, join first)
  }
  renderJoin();
  $('pfCreateBox').addEventListener('toggle', () => { if (!profileFirst) return; pfOrg = $('pfCreateBox').open; pfStepShow(); }); // (B1) the one who sets up the organisation: the details first, as before
  $('pfScan').addEventListener('click', () => scanTeamQr(false));
  $('pfKeyScan').addEventListener('click', () => scanTeamQr(false));
  $('pfKeyPaste').addEventListener('click', () => pasteJoin(false));
  async function getList(sw) { // v2.15: a list is joined by its link or QR code only (no list files)
    const how = await ask(sw ? 'Switch to another company list' : 'Update the company list',
      sw ? 'Only do this if your admin gave you a new, different list: its join link or QR code.' : 'Paste the join link from your admin, or scan the QR code on an admin’s phone.',
      [{ label: 'Cancel', value: '' }, { label: 'Paste link', value: 'paste' }, { label: 'Scan QR', value: 'scan', primary: true }]);
    if (how === 'scan') scanTeamQr(sw); else if (how === 'paste') pasteJoin(sw);
  }
  $('teamUpdate').addEventListener('click', () => getList(false));
  $('teamSwitch').addEventListener('click', () => getList(true));
  $('teamShare').addEventListener('click', () => guard(async () => { // v2.28: which company the invite is for. v2.41: one or several
    if (invNew()) { openInvite(false); return; } // (beta 7.59, invites) the same as Invite a coworker
    const cos = teamCos();
    const picked = cos.length ? await pickMany('Invite which companies?', 'Tick one or more. A new user chooses one of them the first time, and it cannot be changed afterwards. With company keys in the online sheet, the phone then gets that company\u2019s key by itself, and the user can invite coworkers.', cos, 'Any company on the list (the user chooses)') : [];
    if (picked == null) return;
    let r = /** @type {any} */ ({ code: '', why: '' });
    if (picked.length && sheetUrl()) { // v2.41: the online sheet keeps the invite (script v2.41): it hands the chosen company's key to the new phone
      r = await sheetInvite(picked); // v2.42.6: the same request as the other invites (and its short link)
      LOG.info('admin.invite.multi', { n: picked.length, code: !!r.code });
    }
    await showTeamQr(undefined, picked, r.code || '', r.code ? '' : r.why || '', null, r.inv);
  }, 'No invite'));
  /** v2.42: the list's admin companies (the policies' admin company and the online sheet's admin companies), and the others (vendors). */
  const adminCoSet = () => new Set([pol().owner, ...((S.cloud && S.cloud.admins) || [])].filter(Boolean).map(normCo));
  const vendorCos = () => { const A = adminCoSet(); return teamCos().filter((c) => !A.has(normCo(c))); };
  const adminCos = () => { const A = adminCoSet(), on = teamCos().filter((c) => A.has(normCo(c))); return on.length ? on : pol().owner ? [pol().owner] : []; };
  /** v2.42: an invite kept by the online sheet (script v2.41+): the new phone gets its company's key from the sheet with the code. */
  async function sheetInvite(cos, role) { // ((beta 7.24, team setup) role: 'coord' or 'fp', a link for one company)
    if (!sheetUrl()) return { why: 'no online sheet' };
    if (!S.onlineAdminKey) return { why: `no Admin key on this ${DEV} (Admin settings › Setup → Online sheet)`, noKey: true };
    if (!navigator.onLine) return { why: 'no internet' };
    try {
      const j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'makeInvite', key: S.onlineAdminKey, cos, days: 14, by: (S.user && S.user.email) || '', ...(role ? { role } : {}) }) });
      if (j && j.ok && /^[A-Za-z0-9]{8,24}$/.test(String(j.code || ''))) return { code: j.code, inv: j.inv === 1, role: j.role || '' }; // v2.42.6: inv: the sheet answers its short link
      return { why: j && j.error === 'action' ? 'the online sheet script is older than v2.41: update it' : j && /key/i.test(String(j.error || '')) && j.company ? `${j.company} has no key in the CompanyKeys tab (run makeCompanyKeys)` : `the online sheet answered ${(j && j.error) || 'nothing'}` };
    } catch (e) { return { why: e.message || String(e) }; }
  }
  /** v2.42.6: Invite a coworker on a phone with a company key: the sheet (script v2.42.6) makes an invite for that key's company. */
  async function sheetInviteKey() {
    try {
      const j = await cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'makeInvite', ckey: S.companyKey, by: (S.user && S.user.email) || '' }) });
      if (j && j.ok && /^[A-Za-z0-9]{8,24}$/.test(String(j.code || ''))) return { code: j.code, inv: j.inv === 1 };
      return { why: (j && j.error) || 'no answer' };
    } catch (e) { return { why: e.message || String(e) }; }
  }
  /* ---- (beta 7.59, invites) One kind of invite: the one the online sheet keeps (its short #i= link and QR code), for one company, for
     1, 7 or 30 days, listed and stopped in the app (sheet script v2.43.10). Who invites: every user, their own company (Invite a
     coworker); an admin, any company of the list, Admin staff or Any vendor (Admin settings › People and invites › Invite people).
     Only the admin staff invite carries the encrypted admin key. An older script: the invites of 7.57, as before. ---- */
  function sheetV10() { const sv = (S.cloud && S.cloud.src === sheetUrl() && S.cloud.sv) || '', m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(sv)); return !!m && +m[1] * 1e6 + +m[2] * 1e3 + +m[3] >= 2043010; }
  function invNew() { return sheetV10() && !!S.team && (keyMode() || !!(S.user && S.user.company && (!orgKeyed() || isAdmin()))); }
  function dayText(d) { const x = String(d || ''), t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(x) ? `${x}T12:00:00` : x); return t ? new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : x; }
  const invAsk = () => (S.onlineAdminKey && isAdmin() ? { key: S.onlineAdminKey } : keyMode() ? { ckey: S.companyKey } : { rkey: (S.team && S.team.src && S.team.src.key) || '' });
