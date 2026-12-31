  /* ================= settings ================= */
  async function refreshStorageInfo() {
    try { const n = await dbCount('tiles'); $('tileInfo').textContent = n ? `${n.toLocaleString()} street-map tiles kept from online use (refreshed after 7 days).` : 'No street-map tiles kept yet.'; } catch (e) { $('tileInfo').textContent = '–'; }
    const packs = Object.values(S.packs || {}).filter((p) => p.done), packMB = packs.reduce((a, p) => a + (p.size || 0), 0);
    $('packInfo').textContent = packs.length ? `${packs.length} offline map pack${packs.length === 1 ? '' : 's'} (${fmtMB(packMB)}): ${packs.map((p) => p.name).join(', ')}.` : `No offline map pack on this ${DEV}.`;
    const P = S.perf;
    $('perfInfo').hidden = !P;
    if (P) $('perfInfo').textContent = `Last photo (${fmtTime(P.at)}): camera ${((P.capture || 0) / 1000).toFixed(1)} s${P.px ? ` (${P.px})` : ''} · check ${((P.check || 0) / 1000).toFixed(1)} s · prepare ${P.prepare != null ? (P.prepare / 1000).toFixed(1) + ' s' : '–'} · save ${((P.save || 0) / 1000).toFixed(1)} s`;
    const n = points.length, np = allProjects().length;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const per = navigator.storage.persisted ? await navigator.storage.persisted() : false;
        $('storeInfo').textContent = `${n} record${n === 1 ? '' : 's'} in ${np} project${np === 1 ? '' : 's'}. Using ${fmtMB(est.usage || 0)}; this ${DEV} currently lets G-eSAA use up to about ${fmtMB(est.quota || 0)}. ${per ? 'Protected from automatic cleanup.' : 'Not yet protected from automatic cleanup.'}`;
        $('placeInfo').textContent = `Cables, plans and settings: ${ovPct()}% of their place used${OV.on ? ', full: your last changes are in a safety copy' : ''}.`;
        $('storeSub').textContent = `${n} record${n === 1 ? '' : 's'} · ${fmtMB(est.usage || 0)} used of about ${fmtMB(est.quota || 0)}`;
      } catch (e) { $('storeSub').textContent = `${n} record${n === 1 ? '' : 's'} in ${np} project${np === 1 ? '' : 's'}`; }
    } else $('storeSub').textContent = `${n} record${n === 1 ? '' : 's'} in ${np} project${np === 1 ? '' : 's'}`;
  }
  const QUAL_NAME = { strict: 'Strict', normal: 'Normal' };
  const effectiveQuality = () => ((S.team ? pol().quality : S.quality) === 'normal' ? 'normal' : 'strict');
  function renderSettingsHome() {
    renderWho(); renderTeamInfo(); cloudSync(false).then(renderCloudInfo);
    $('camSub').textContent = `${S.phN || 1} photo${(S.phN || 1) === 1 ? '' : 's'} per pin · ${S.readId !== false ? 'ID scan after each photo' : 'No ID scan'}${(S.readIdAcc === true) !== (S.readId !== false) ? ` (${S.readIdAcc === true ? 'on' : 'off'} in PAT / FAT)` : ''} · ${S.idOrient === 'v' ? 'vertical' : 'horizontal'} IDs · sharpness ${QUAL_NAME[effectiveQuality()] || 'Strict'}${S.team ? ' (set by admin)' : ''}`;
    const packs = Object.values(S.packs || {}).filter((p) => p.done);
    $('mapsSub').textContent = `${streetSource().name}${packs.length ? ` · ${packs.length} offline pack${packs.length === 1 ? '' : 's'}${S.base === 'offline' ? ' (in use)' : ''}` : ' · no offline pack yet'}`;
    const P = pol();
    $('policyInfo').textContent = S.team ? `Policies from “${S.team.name}” v${S.team.rev}: admin company ${P.owner || 'not set (everyone may manage and verify)'} · max span ${P.maxSpan} m · angle from ${P.angleDeg}° · photo check ${QUAL_NAME[P.quality] || 'Strict'}.` : 'No company list yet: the built-in defaults apply (max span 200 m, strict photo check).';
    $('adminRowTitle').textContent = S.team ? 'Admin settings' : 'Company list and policies'; // (beta 7.59, admin) the list's name: in its line (#teamInfo)
    refreshStorageInfo();
  }
  $('settingsBtn').addEventListener('click', () => { renderSettingsHome(); renderLog(); openSheet('settings'); invRefresh(false); }); // ((beta 7.59, invites) Your open invites)

  /* ---- v2.25: Tutorial (bottom bar, beside Settings): the topics of tutorial.js, with search. The admin guide is shown only
     to users of the admin company; everyone else sees the user guide. "Show me" opens the screen and points at the control. ---- */
  const tutAdmin = () => isAdmin() || isAdminCo();
  let tutAudSel = 'user', tutCur = null;
  const tutNew = new Map(), tutN = (t) => { if (!t.steps.some((x) => x.n)) return t; if (!tutNew.has(t.id)) tutNew.set(t.id, { ...t, steps: t.steps.map((x) => (x.n ? { ...x, t: x.n } : x)) }); return tutNew.get(t.id); }; // (beta 7.85) a step that reads otherwise with the sheet's script v2.43.13 (n)
  const tutTopics = () => { const L = ((window.GESAA_TUTORIAL && (window.GESAA_TUTORIAL.all || window.GESAA_TUTORIAL.topics)) || []).filter((t) => t && Array.isArray(t.steps) && (!t.v || (t.v === 13) === sheetV13()) && (!t.beta || BETA) /* ((beta 7.85) v: 13 with the sheet's script v2.43.13, 12 with an older one; beta: G-eSAA Beta only) */ && (t.aud === 'user' || (t.aud === 'admin' && tutAdmin()))); return sheetV13() ? L.map(tutN) : L; };
  const tutWait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Text with **bold**, *italic* and the search words marked, built from text nodes only. */
  /** v2.35.1: {site} in a tutorial step = this website's address for a Google Cloud website restriction (the site part, then /*). */
  const tutSite = () => { try { const b = webBase(); return b ? `${new URL(b).origin}/*` : ''; } catch (e) { return ''; } };
  function tutRich(el, text, words) {
    el.textContent = '';
    const mark = (host, str) => {
      if (str.includes('{site}')) str = str.replace(/\{site\}/g, tutSite() || 'https://<your website>/*'); // after the bold / italic split: its * is not markup
      if (typeof words === 'function') { // beta 6.7 (UX step 1): the search's own test of a word (GESAA_TUTORIAL.query(q).mark), so the words marked are the words it found
        if (typeof words.cut === 'function') { words.cut(str).forEach(([x, on]) => { if (!x) return; if (on) { const m = document.createElement('mark'); m.textContent = x; host.appendChild(m); } else host.appendChild(document.createTextNode(x)); }); return; } // (beta 6.8, UX step 6: little man marked only where the whole phrase is)
        str.split(/([A-Za-z0-9À-ɏ'’-]+)/).forEach((x, i) => { if (!x) return; if (i % 2 && words(x)) { const m = document.createElement('mark'); m.textContent = x; host.appendChild(m); } else host.appendChild(document.createTextNode(x)); });
        return;
      }
      if (!words || !words.length) { host.appendChild(document.createTextNode(str)); return; }
      const re = new RegExp(`([\\w'’-]*(?:${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})[\\w'’-]*)`, 'ig'); // the whole word
      str.split(re).forEach((x, i) => { if (!x) return; if (i % 2) { const m = document.createElement('mark'); m.textContent = x; host.appendChild(m); } else host.appendChild(document.createTextNode(x)); });
    };
    words13(String(text || '')).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).forEach((part) => {
      if (!part) return;
      const bold = /^\*\*[\s\S]*\*\*$/.test(part), it = !bold && /^\*[\s\S]*\*$/.test(part);
      if (!bold && !it) { mark(el, part); return; }
      const h = document.createElement(bold ? 'b' : 'i'); mark(h, bold ? part.slice(2, -2) : part.slice(1, -1)); el.appendChild(h);
    });
  }
  /** beta 6.7 (UX step 1): a step's text cut to about 110 characters around the first word found, so the snippet shows it. */
  function tutSnip(text, mark) {
    const plain = String(text || '').replace(/\*/g, ''); if (plain.length <= 110) return plain;
    let at = -1; if (typeof mark === 'function' && typeof mark.cut === 'function') { let k = 0; for (const [x, on] of mark.cut(plain)) { if (on) { at = k; break; } k += x.length; } } // (beta 6.8, UX step 6: a phrase found too)
    else if (typeof mark === 'function') { const re = /[A-Za-z0-9À-ɏ'’-]+/g; let m; while ((m = re.exec(plain))) if (mark(m[0])) { at = m.index; break; } }
    if (at < 70) return `${plain.slice(0, 108)}…`;
    const from = plain.lastIndexOf(' ', at - 30) + 1 || at - 30;
    return `…${plain.slice(from, from + 104)}${from + 104 < plain.length ? '…' : ''}`;
  }
  function renderTutList() {
    const adm = tutAdmin(), q = $('tutQ').value.trim(), TUT = window.GESAA_TUTORIAL || {};
    // beta 6.7 (UX step 1): the search is GESAA_TUTORIAL.search (tutorial.js): ranked by title, kw and steps, with other spellings
    const Q = q && TUT.search && TUT.query ? TUT.query(q) : null, words = Q ? Q.mark : null;
    const noWord = !!q && !/[A-Za-z0-9\u00c0-\u024f]/.test(q); // beta 6.8 (UX step 6; reviewer): only symbols ("?!", "--"): No topic for, not the whole list
    if (!adm) tutAudSel = 'user';
    $('tutAud').hidden = !adm;
    [...$('tutAud').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.aud === tutAudSel)));
    $('tutWho').textContent = words || noWord ? '' : adm ? `You are a user of the admin company${pol().owner ? ` (${pol().owner})` : ''}: the user guide and the admin guide.` : 'How to use G-eSAA. Tap a topic; “Show me” opens the screen and points at the button.';
    const all = tutTopics(), L = $('tutList'); L.innerHTML = '';
    if (!all.length) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = `The tutorial is not loaded on this ${DEV}: open G-eSAA once with internet.`; L.appendChild(p); return; }
    const byId = new Map(all.map((t) => [t.id, t])), at = new Map();
    let list = noWord ? [] : all.filter((t) => t.aud === tutAudSel);
    if (words) list = TUT.search(q, { admin: adm, topics: tutTopics() }).filter((r) => byId.has(r.id)).map((r) => { at.set(r.id, r.step); return byId.get(r.id); });
    // beta 6.7 (UX step 5): the settings of Plan style whose label (or place) says every word, at most 3, first: Show me opens it there.
    // (beta 6.7, UX step 5 fixes; reviewer: on a small screen or with large text, 3 rows pushed the topics below the screen: there, the best one
    // only, and More › opens Plan style's Find a setting with the same words)
    const strong = words && TUT.settings ? plFind(q).filter((r) => r.strong && r.label > 0) : [];
    const fs = +getComputedStyle(document.documentElement).getPropertyValue('--fs') || 1, room = innerHeight / fs >= 600 ? 3 : 1, sets = strong.slice(0, room);
    if (sets.length) {
      const h = document.createElement('div'); h.className = 'tutcat tutsethd'; const ht = document.createElement('span'); ht.textContent = strong.length > sets.length ? 'Settings in Plan style' : strong.length === 1 ? 'A setting in Plan style' : `${strong.length} settings in Plan style`; h.appendChild(ht); // (more: no count, Find a setting lists more, by their hints too)
      if (strong.length > sets.length) { const a = document.createElement('button'); a.type = 'button'; a.className = 'linkbtn tutsetall'; a.textContent = 'More ›'; a.setAttribute('aria-label', `More settings for “${q}”: Find a setting in Plan style`); a.addEventListener('click', () => plFindIn(q)); h.appendChild(a); }
      L.appendChild(h);
      sets.forEach((r) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tutset'; b.dataset.setting = r.e.label;
        const t = document.createElement('span'); t.className = 't';
        const k = document.createElement('span'); k.className = 'k'; k.textContent = 'SETTING';
        const n = document.createElement('b'); tutRich(n, r.e.label, words);
        const w = document.createElement('small'); w.textContent = plWhere(r); if (r.off) w.className = 'off'; // (beta 6.7, UX step 5 fixes: · only with the Simple drawing)
        const go = document.createElement('em'); go.textContent = 'Show me ›';
        t.append(k, n, w); b.append(t, go); b.setAttribute('aria-label', `Setting: ${r.e.label}, in ${plWhere(r)}. Show me`);
        b.addEventListener('click', () => plFindGo(r.e)); L.appendChild(b);
      });
    }
    if (!list.length) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = `No topic for “${q}”. Try another word, e.g. photo, PAT, invite, offline.`; L.appendChild(p); return; }
    if (words) { const h = document.createElement('div'); h.className = 'tutcat'; h.textContent = `${list.length} topic${list.length === 1 ? '' : 's'} found`; L.appendChild(h); }
    let cat = '';
    const shut = S.tutShut || {};
    list.forEach((t) => {
      if (!words && t.cat !== cat) { // v2.28: each subject folds open or shut
        cat = t.cat; const c0 = cat, n = list.filter((x) => x.cat === c0).length;
        const h = document.createElement('button'); h.type = 'button'; h.className = 'tutcat tutfold'; h.dataset.cat = c0; h.setAttribute('aria-expanded', String(!shut[c0]));
        h.innerHTML = `<span></span><b>${n}</b><em aria-hidden="true">${shut[c0] ? '▸' : '▾'}</em>`; h.firstChild.textContent = c0;
        h.addEventListener('click', () => { S.tutShut = { ...(S.tutShut || {}), [c0]: !(S.tutShut || {})[c0] }; persist(); renderTutList(); });
        L.appendChild(h);
      }
      if (!words && shut[t.cat]) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tuttopic'; b.dataset.topic = t.id;
      if (words && adm) { const a = document.createElement('span'); a.className = 'aud'; a.textContent = t.aud === 'admin' ? 'ADMIN GUIDE' : 'USER GUIDE'; b.appendChild(a); }
      const n = document.createElement('b'); tutRich(n, t.title, words); b.appendChild(n);
      const k = words ? at.get(t.id) : -1, hit = k >= 0 ? t.steps[k] : null; // beta 6.7: the step with the most query words
      if (hit) b.dataset.step = String(k);
      const sub = document.createElement('span'); tutRich(sub, tutSnip((hit || t.steps[0]).t, words), words); b.appendChild(sub);
      b.addEventListener('click', () => openTutTopic(t, words, k));
      L.appendChild(b);
    });
  }
  /** at (beta 6.7, UX step 1): the step the search found best: the topic opens on it, marked (tutbest). */
  function openTutTopic(t, words, at) {
    if (!t) return;
    tutCur = t;
    $('tutTopicTitle').textContent = t.title;
    $('tutTopicCat').textContent = `${t.aud === 'admin' ? 'Admin guide' : 'User guide'} · ${t.cat}`;
    $('tutTour').onclick = () => tutStart(t, 0);
    const ol = $('tutSteps'); ol.innerHTML = '';
    t.steps.forEach((st, i) => {
      const li = document.createElement('li'), d = document.createElement('div'); tutRich(d, st.t, words || []); li.appendChild(d);
      if (i === at) { li.classList.add('tutbest'); if (words) { li.setAttribute('aria-current', 'step'); li.tabIndex = -1; } } // (beta 6.8, UX step 6: the step found, for a screen reader and the keyboard)
      if (st.go || st.hl) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm show'; b.textContent = 'Show me'; b.addEventListener('click', () => tutStart(t, i)); li.appendChild(b); }
      if (st.guide === 'drawedit') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm tutguide'; b.dataset.guide = st.guide; b.textContent = 'Show the guide'; b.addEventListener('click', () => drwGuideOpen(0, 'tutorial')); li.appendChild(b); } // ((beta 7.21, editing aids) the first-time guide of editing the plan, again
      ol.appendChild(li);
    });
    const seq = tutTopics().filter((x) => x.aud === t.aud), k = seq.indexOf(t);
    $('tutPrev').disabled = k <= 0; $('tutNext').disabled = k < 0 || k >= seq.length - 1;
    $('tutPrev').onclick = () => openTutTopic(seq[k - 1]); $('tutNext').onclick = () => openTutTopic(seq[k + 1]);
    if (stack[stack.length - 1] !== 'tutTopic') openSheet('tutTopic');
    const bd = $('tutTopic').querySelector('.body'); bd.scrollTop = 0;
    const li = at > 0 ? ol.children[at] : null; // beta 6.7 (UX step 1): open at the step the search found (the first step: from the top)
    if (li) bd.scrollTop = Math.max(0, li.getBoundingClientRect().top - bd.getBoundingClientRect().top - 12);
    const fo = words && at >= 0 ? ol.children[at] : null; if (fo) try { fo.focus({ preventScroll: true }); } catch (e) { /* old WebView */ } // beta 6.8 (UX step 6; reviewer): focus on the step found
  }
  function openTutorial() { renderTutList(); openSheet('tutorial'); }

  /* v2.25.1: the guided tour. "Show me" (or "Guide me through it") starts at a step and goes on to the end of the topic: the
     tip stays on screen while the user works in the real app. Tapping the ringed button does it and moves to the next step
     (whatever screen it opens: camera, record, dialog…); Next › moves on without it; ✕ ends the tour. While a dialog is open
     the tip waits; it never leaves an open record or the camera by itself. */
  const TUT_SCREEN = { map: '', projects: 'projects', newProject: 'newProj', projectDetails: 'projects', records: 'list', export: 'export', settings: 'settings',
    profile: 'profile', camera: 'setCamera', exports: 'setExports', maps: 'offline', storage: 'setStorage', log: 'logSheet', admin: 'admin', planset: 'drwStyle', planstyle: 'drwStyle', team: 'teamSheet', mbxset: 'mbxSetSheet' };
  /* beta 6.7 (UX step 1, 4): go 'planstyle' (Plan style; 'planset' is its old name) or 'planstyle:<part>': basic, advanced, or the
     Advanced section that is the part (opened, its part of the plan in the preview). (beta 7.8, Plan style cards): the part is a card (numbers,
     details, labels, photos, landmarks, vicinity, sheets) or a section of More settings (boxes, clamps, cables, crowded, site, file);
     basic: the cards; advanced: More settings. */
  const TUT_PLPART = { numbers: 'stNum', details: 'stPole', labels: 'stCab', boxes: 'stId', clamps: 'stCl', cables: 'stRoute', photos: 'stPh', crowded: 'stCrowd', landmarks: 'stLm', site: 'stSite', vicinity: 'stVic', sheets: 'stGrid', file: 'stFile', hard: 'stHard', odn: 'stOdn', basic: '', advanced: '' }; // ((beta 7.24) hard: Hard to acquire RTA)
  const tutGoBase = (go) => String(go || '').split(':')[0];
  const tutHlEl = (st) => { try { return st && st.hl ? document.querySelector(st.hl) : null; } catch (e) { return null; } };
  /** beta 6.7 (UX step 4): Plan style's card or section of More settings for a step: its part, else where its control is. (Plan style
      cards): more: More settings opened (the part advanced, or a control in it). */
  const tutPlanAt = (go, st) => {
    const part = String(go || '').split(':')[1] || '', el = tutHlEl(st), at = TUT_PLPART[part] ? $(TUT_PLPART[part]) : el && el.closest('#drwStyle details.stsec'), sec = at && !at.hidden ? at : null; // ((beta 7.72) a card of another network type is not shown: Plan style as it opens)
    return { more: part === 'advanced' || !!(sec && sec.closest('#plMore')) || !!(el && el.closest('#plMore')), sec: sec ? sec.id : '' };
  };
  const tutPlanOn = (go, st) => { const a = tutPlanAt(go, st); return tutTop() === 'drwStyle' && (!a.more || $('plMore').open) && (!a.sec || $(a.sec).open); };
  const tutTop = () => stack[stack.length - 1] || '';
  const tutOnScreen = (go, st) => { const g = tutGoBase(go); return g === 'map' ? !stack.length : g === 'projectDetails' ? tutTop() === 'projects' && $('curMore').open : g === 'planstyle' || g === 'planset' ? tutPlanOn(go, st) : tutTop() === TUT_SCREEN[g]; };
  const tutModal = () => ['askBox', 'pinBox', 'promptBox', 'qrShow', 'busy', 'qrScan'].some((id) => { const e = $(id); return e && !e.hidden; });
  const tutBusyScreen = () => stack.includes('editor') || stack.includes('camera'); // never closed by the tour
  let tutTour = null, tutTimer = 0;
  async function tutGo(go, st) {
    switch (tutGoBase(go)) {
      case 'projects': if (tutTop() !== 'projects') openProjects(); break;
      case 'newProject': if (tutTop() !== 'projects') openProjects(); await tutWait(150); openNewProject(); break;
      case 'projectDetails': if (tutTop() !== 'projects') openProjects(); await tutWait(150); $('curMore').open = true; break;
      case 'records': if (tutTop() !== 'list') $('listBtn').click(); break;
      case 'export': if (tutTop() !== 'export') $('exportBtn').click(); break;
      case 'planset': case 'planstyle': { // v2.42.28; beta 6.7 (UX step 1): planstyle, planstyle:<part>; UX step 4: Plan style's tab and section ((beta 7.8, Plan style cards): its card)
        const a = tutPlanAt(go, st); openStyle(a.more ? 'advanced' : '', a.sec); await tutWait(120); // (a section without a control: its heading just under the preview)
        break;
      }
      case 'team': if (tutTop() !== 'teamSheet') { if (tutTop() !== 'settings') { $('settingsBtn').click(); await tutWait(150); } $('goTeam').click(); } break; // v2.43
      case 'mbxset': if (tutTop() !== 'mbxSetSheet') { if (tutTop() !== 'settings') { $('settingsBtn').click(); await tutWait(150); } $('goMbx').click(); } break; // beta 3.4
      case 'settings': if (tutTop() !== 'settings') $('settingsBtn').click(); break;
      case 'profile': if (tutTop() !== 'settings') $('settingsBtn').click(); await tutWait(150); openProfile(false); break;
      case 'admin': if (tutTop() !== 'settings') $('settingsBtn').click(); await tutWait(150); $('goAdmin').click(); break;
      case 'camera': case 'exports': case 'maps': case 'storage': case 'log':
        if (tutTop() !== 'settings') $('settingsBtn').click(); await tutWait(150); $({ camera: 'goCamera', exports: 'goExports', maps: 'goMaps', storage: 'goStorage', log: 'goLog' }[go]).click(); break;
      default: break; // the map
    }
  }
  /** (beta 7.85) The page of the shorter Settings a step's setting is on, or ''. */
  const tutPg13 = (st) => { const e = st.go === 'settings' && /^#[\w-]+$/.test(st.hl || '') && sheetV13() ? $(st.hl.slice(1)) : null, s = e && e.closest('section.sheet'); return s && /^pg[A-Z]/.test(s.id) ? s.id : ''; };
  /** Opens the step's screen unless it is already open; waits while a dialog, a record or the camera is open. */
  async function tutScreen(st) {
    const tour = tutTour; if (!tour) return;
    tour.pending = null;
    try { if (window.GeGlobe && window.GeGlobe.forStep) window.GeGlobe.forStep(st.hl || ''); } catch (e) { /* ((beta 7.52, two views) on a computer: the view that shows the step's control (Capture and the capture list: the Capture view; the Layers: the Globe view) */ }
    const pg = tutPg13(st); if (pg && tutTop() === pg) return; // (beta 7.85: a setting that is on a page of the shorter Settings: that page)
    if (!st.go || (tutOnScreen(st.go, st) && !pg)) return;
    if (tutModal() || tutBusyScreen()) { tour.pending = st; return; }
    // back to the step's base screen when it is open underneath (Settings or Projects), else to the map; then on to the screen
    const base = ['settings', 'profile', 'admin', 'camera', 'exports', 'maps', 'storage', 'log'].includes(st.go) ? 'settings' : ['projects', 'newProject', 'projectDetails'].includes(st.go) ? 'projects' : '';
    if (base && stack.includes(base)) { while (tutTop() !== base) await closeSheet(); } else await closeAll();
    try { await tutGo(st.go, st); if (pg) { await tutWait(150); set13Rows(); openSheet(pg); } if (st.go === 'export' && st.hl && !$('export').hidden) { const card = tutXCard(st) || (/^#do[A-Za-z]+$/.test(st.hl) ? st.hl.slice(1) : /^#(dxf[A-Za-z]+|sigBox)$/.test(st.hl) ? 'doDxf' : ''); if (card) showExport(card); } } catch (e) { LOG.warn('tut.go', errInfo(e)); }
    await tutWait(400);
  }
  /** beta 6.7 (UX step 1): the Export card that holds the step's control (its "do…" button id; #prCard, #sigBox… too), or ''. */
  const tutXCard = (st) => { const el = tutHlEl(st), c = el && el.closest('#export .xcard'), k = c ? xKey(c) : ''; return k && exportCards().includes(c) ? k : ''; }; // (beta 6.7, UX step 3: the row's own button id: doBackup, not the Restore link under it)
  /** beta 6.7 (UX step 1): on the screen on top, what hides the step's control is opened: its Export card, the closed folds (details:
      a card of Plan style, More settings and its sections, their Colours and sizes) around it. true: something was opened. */
  function tutUnfold(el) {
    const sh = el.closest('section.sheet'); if (!sh || sh.hidden || sh.id !== tutTop()) return false;
    let did = false;
    if (sh.id === 'drwStyle') { const d = el.closest('details.stsec'); if (d && !d.open) { plOne([d]); did = true; } } // ((beta 7.8, Plan style cards): one card open at a time)
    const xc = el.closest('#export .xcard'), xk = xc ? xKey(xc) : ''; // beta 6.7 (UX step 3): the row is opened (one at a time); Several at once for its ticks and its ZIP button
    if (xk && exportCards().includes(xc) && !xc.classList.contains('xopen') && !xc.classList.contains('xmany')) { showExport(xk); did = true; }
    if (el.closest('#xMoreT') && !$('xMoreT').open && sh.id === 'export') { $('xMoreT').open = true; did = true; } // ((beta 7.8, Export picks): More exports)
    for (let d = el.closest('details:not([open])'); d; d = d.parentElement ? d.parentElement.closest('details:not([open])') : null) {
      if (el.tagName !== 'SUMMARY' || el.parentElement !== d) { d.open = true; did = true; } // (a fold's own title shows while it is shut)
    }
    return did;
  }
  /** The first control of the step that is on screen (not under another screen), or null. */
  function tutTarget(st) {
    if (!st || !st.hl) return null;
    const tour = tutTour, cur = !!tour && tour.t.steps[tour.i] === st;
    const onTop = (el) => { // on screen and not under another screen, a fixed footer or a dialog
      const r = el.getBoundingClientRect();
      if (r.bottom < 4 || r.top > innerHeight - 4 || r.right < 0 || r.left > innerWidth) return false;
      const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 20)));
      const hit = document.elementsFromPoint(x, y).find((h) => h.id !== 'tutSpot' && h.id !== 'tutTip' && !h.closest('#tutTip'));
      return !!hit && (el === hit || el.contains(hit) || hit.contains(el));
    };
    for (const el of document.querySelectorAll(st.hl)) {
      if (!$('admin').hidden && !$('admMain').hidden && el.closest('#admMain')) { // v2.28: a folded Administration section opens for the step ((beta 7.59) on its page)
        if (el.closest('#admMain > .group')) admOpenEl(el);
        else if (el.closest('#admHome') && admPg && admPg !== 'home' && cur && tour.homed !== tour.i) { tour.homed = tour.i; admShow('home'); } // (beta 7.59) Admin home's step: back to it (once per step)
        const dz = el.closest('details:not([open])'); if (dz) dz.open = true;
      }
      if (el.closest('#coMoreBox') && $('coMoreBox').hidden && !$('settings').hidden) coMoreSet(true); // (beta 7.59) Settings › Your company › More
      if (el.closest('#mapbtns') && el.id !== 'mapToolsBtn' && $('mapbtns').classList.contains('shut') && !deskOn()) mapToolsSet(true); // ((beta 7.64) a step on the map buttons: the folded tools open first, on a phone)
      if (el.closest('#drwtools') && el.classList.contains('tfold') && S.drawTools !== 'open' && !deskOn() && !$('drawing').hidden) drawToolsSet(true); // ((beta 7.69) the Drawing's too)
      if (cur && tour.unfolded !== tour.i && tutUnfold(el)) tour.unfolded = tour.i; // beta 6.7: once per step (the user may fold it again)
      if (!el.getClientRects().length || el.closest('[hidden]')) continue;
      if (onTop(el)) return el;
      if (tutTour && tutTour.scrolled !== tutTour.i) { // once per step (the user may scroll away): bring it into view
        tutTour.scrolled = tutTour.i; if (el.closest('#drwStyle .dsctl')) { const r = el.closest('.strow, .psrow, .psstd'), bd = $('drwStyle').querySelector('.dsbody'); DSP.toRow(r && bd && r.getBoundingClientRect().height < bd.clientHeight * 0.4 ? r : el); } else el.scrollIntoView({ block: 'center', inline: 'nearest' }); // (beta 6.7, UX step 4: Plan style: just under its sticky preview)
        if (onTop(el)) return el;
      }
    }
    return null;
  }
  function tutEnd() {
    try { if (window.GeGlobe && window.GeGlobe.stepsEnd) window.GeGlobe.stepsEnd(); } catch (e) { /* ((beta 7.67) the view it began in; the Globe never stops the app */ }
    clearInterval(tutTimer); tutTimer = 0; tutTour = null;
    ['tutSpot', 'tutTip'].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    document.removeEventListener('click', tutTapped, true);
  }
  /** The ringed control was tapped: the app does its part, then the tour moves on. */
  function tutTapped(e) {
    const tour = tutTour, st = tour && tour.t.steps[tour.i];
    let el = null; try { el = st && st.hl && e.target && e.target.closest ? e.target.closest(st.hl) : null; } catch (x) { el = null; }
    if (!el || !el.matches('button, a, summary, [role="button"], .rowbtn, .chip') || el.disabled) return;
    if (tour.doneNow) return; // beta 6.8 (UX step 6): done already (the route bar open): this tap undoes it, the step stays
    const at = tour.i; setTimeout(() => { if (tutTour === tour && tour.i === at) tutNext(true); }, 350);
  }
  async function tutStart(t, i) {
    tutEnd();
    while (['tutTopic', 'tutorial'].includes(tutTop())) await closeSheet();
    tutTour = { t, i, el: null, pending: null, scrolled: -1, unfolded: -1 };
    document.addEventListener('click', tutTapped, true);
    await tutScreen(t.steps[i]); tutRender(true);
    tutTimer = setInterval(tutTrack, 300);
    LOG.info('tut.tour', { topic: t.id, from: i + 1 });
  }
  /** byTap: the user did the step in the app; the next step's screen is then opened only when the user asks (Open it ›), so
      a result, a saved file or a dialog on screen is never closed under them. */
  async function tutNext(byTap) {
    const tour = tutTour; if (!tour) return;
    if (tour.i >= tour.t.steps.length - 1) { tutEnd(); toast(`Tutorial: “${tour.t.title}” done`, 3000); return; }
    tour.i++; tour.el = null; tour.pending = null; tour.miss = 0;
    tutRender(!byTap); if (!byTap) await tutScreen(tour.t.steps[tour.i]); if (tutTour === tour) tutTrack();
  }
  /** focus (beta 6.8, UX step 6; reviewer): the keyboard's focus goes into the tip (a tour started, Next ›); kept there when it was in it. */
  function tutRender(focus) {
    const tour = tutTour; if (!tour) return;
    const { t, i } = tour, st = t.steps[i], last = i >= t.steps.length - 1;
    let tip = document.getElementById('tutTip');
    if (!tip) {
      tip = document.createElement('div'); tip.id = 'tutTip'; tip.setAttribute('role', 'dialog'); tip.tabIndex = -1; document.body.appendChild(tip);
      tip.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !tutTour) return; e.preventDefault(); e.stopPropagation(); tutEnd(); toast('Tutorial ended', 1500); }); // (beta 6.8, UX step 6: Esc ends the tour)
    }
    const had = tip.contains(document.activeElement), hadMini = had && document.activeElement && document.activeElement.classList.contains('tutmin');
    tip.setAttribute('aria-label', `Show me: step ${i + 1} of ${t.title}`); tip.innerHTML = ''; // (beta 6.8, UX step 6: was "Tutorial: <topic>")
    const head = document.createElement('div'); head.className = 'tuthead';
    const ht = document.createElement('span'); ht.textContent = `${t.title} · step ${i + 1} of ${t.steps.length}`;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'iconbtn tutx'; x.setAttribute('aria-label', 'End the tutorial'); x.textContent = '✕'; x.addEventListener('click', tutEnd);
    // v2.28: the tip folds down to its title line so it does not hide the screen (the ring still shows what to tap)
    const mn = document.createElement('button'); mn.type = 'button'; mn.className = 'iconbtn tutmin'; mn.setAttribute('aria-label', tour.mini ? 'Show the tip' : 'Make the tip small'); mn.textContent = tour.mini ? '▴' : '▾';
    mn.addEventListener('click', () => { tour.mini = !tour.mini; tutRender(); });
    head.append(ht, mn, x); tip.appendChild(head); tip.classList.toggle('mini', !!tour.mini);
    if (tour.mini) head.addEventListener('click', (e) => { if (e.target === head || e.target === ht) { tour.mini = false; tutRender(); } });
    const p = document.createElement('div'); p.className = 'tuttext'; tutRich(p, st.t, []); tip.appendChild(p);
    if (st.hl) { const n = document.createElement('p'); n.className = 'hint tutwhen'; n.hidden = true; n.textContent = st.when || 'Not on this screen right now: it shows when it applies.'; tip.appendChild(n); }
    if (st.hl && !last) { const n = document.createElement('p'); n.className = 'hint tutdo'; n.textContent = 'Tap the ringed button to do it, or Next ›'; tip.appendChild(n); }
    if (st.done) { const n = document.createElement('p'); n.className = 'hint tutdone'; n.hidden = true; n.textContent = st.doneSay || 'Done already: Next ›'; tip.appendChild(n); } // beta 6.8 (UX step 6)
    const row = document.createElement('div'); row.className = 'row';
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn sm${cls ? ` ${cls}` : ''}`; b.textContent = label; b.addEventListener('click', fn); row.appendChild(b); };
    btn('Back to the tutorial', '', async () => { const tt = tour.t; tutEnd(); if (!tutBusyScreen() && !tutModal()) await closeAll(); openTutorial(); openTutTopic(tt); });
    if (st.go) btn('Open it ›', 'tutopen', async () => { await tutScreen(st); tutTrack(); });
    btn(last ? 'Done' : 'Next ›', 'primary', () => tutNext(false));
    tip.appendChild(row);
    tutTrack();
    if (focus || had) { const f = hadMini ? tip.querySelector('.tutmin') : tip; try { f.focus({ preventScroll: true }); } catch (e) { /* old WebView */ } } // (focus on the tip: its label is read; Tab goes to its buttons)
  }
  /** Every 0.3 s while the tour runs: the ring follows its control from screen to screen; the tip waits behind dialogs. */
  function tutTrack() {
    const tour = tutTour, tip = document.getElementById('tutTip'); if (!tour || !tip) return;
    const st = tour.t.steps[tour.i], modal = tutModal();
    if (tour.pending && !modal && !tutBusyScreen()) { const pend = tour.pending; tour.pending = null; tutScreen(pend).then(() => tutTrack()); return; }
    tip.style.display = modal ? 'none' : '';
    // beta 6.8 (UX step 6; reviewer): what the step does is done already (the route bar open): ringed, said, and its hl's tap does not move on
    const dn = !modal && st.done ? tutTarget({ hl: st.done }) : null; tour.doneNow = !!dn;
    const el = modal ? null : dn || tutTarget(st); tour.el = el;
    // the app skipped this step's screen (e.g. the pole ID read by itself: the record is already open): on to the next step
    if (!el && !modal && st.hl && !st.go && tour.i < tour.t.steps.length - 1) {
      const nx = tour.t.steps[tour.i + 1];
      if (!tour.miss) tour.miss = Date.now();
      else if (Date.now() - tour.miss > 1500 && nx.hl && !nx.go && tutTarget(nx)) { tour.miss = 0; tutNext(true); return; }
    } else tour.miss = 0;
    let spot = document.getElementById('tutSpot');
    if (!el) { if (spot) spot.remove(); }
    else {
      if (!spot) { spot = document.createElement('div'); spot.id = 'tutSpot'; document.body.appendChild(spot); }
      const r = el.getBoundingClientRect(), pad = 6;
      Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` });
    }
    const away = !!st.go && !tutOnScreen(st.go, st) && !(tutPg13(st) && tutTop() === tutPg13(st)); // the step's screen is not open: Open it › (or it opens when a dialog closes)
    const o = tip.querySelector('.tutopen'); if (o) o.hidden = !away || !!tour.pending;
    const w = tip.querySelector('.tutwhen'); if (w) w.hidden = !!el || modal || away;
    const d = tip.querySelector('.tutdo'); if (d) d.hidden = !el || !!dn;
    const dd = tip.querySelector('.tutdone'); if (dd) dd.hidden = !dn;
    if (modal) return;
    const h = tip.offsetHeight;
    if (el) { // beta 6.8 (UX step 6): above or below the ring and what the step keeps clear (keep: the red reason over the shutter), on the side
      // with room; a ring taller than the room: its first part stays clear (the tip below it), so the tip never covers what it points at
      let top = el.getBoundingClientRect().top, bot = el.getBoundingClientRect().bottom;
      if (st.keep) document.querySelectorAll(st.keep).forEach((k) => { if (!k.getClientRects().length || k.closest('[hidden]')) return; const r = k.getBoundingClientRect(); top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); });
      top = Math.max(0, top); bot = Math.min(innerHeight, bot);
      const roomA = top - 28, roomB = innerHeight - bot - 28;
      let y;
      if (h <= roomB && (roomB >= roomA || h > roomA)) y = bot + 18;
      else if (h <= roomA) y = top - 18 - h;
      else { const band = Math.min(bot, top + 64); y = band + 18 + h <= innerHeight - 10 ? band + 18 : roomB >= roomA ? innerHeight - h - 10 : 10; }
      tip.style.top = `${Math.round(Math.max(10, Math.min(innerHeight - h - 10, y)))}px`;
    } else tip.style.top = `${Math.max(10, Math.min(70, innerHeight - h - 10))}px`;
  }
  $('tutorialBtn').addEventListener('click', openTutorial);
  $('tutQ').addEventListener('input', renderTutList);
  $('tutQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') { renderTutList(); $('tutQ').blur(); } });
  $('tutGo').addEventListener('click', () => { renderTutList(); $('tutQ').blur(); });
  [...$('tutAud').children].forEach((b) => b.addEventListener('click', () => { tutAudSel = b.dataset.aud === 'admin' && tutAdmin() ? 'admin' : 'user'; $('tutQ').value = ''; renderTutList(); }));
  $('setMyTypes').addEventListener('change', () => {
    S.myTypes = parseTypeLines($('setMyTypes').value).filter((t) => !BUILTIN_TYPES.some((b) => b.p === t.p)); persist(); refreshTypes();
    $('setMyTypes').value = typeLines(S.myTypes); renderTypeInfo();
  });
  function renderTypeInfo() { $('typeInfo').textContent = poleTypes().map((t) => `${t.n} ${t.p}-`).join(' · '); }
  /* beta 3.5: Settings → Camera: photos per pin and photos in documents */
  function renderPhSet() {
    const n = S.phN || 1;
    $('setPhN').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === n)));
    $('setPhIdp').checked = S.phIdp === true; $('setPhIdp').disabled = n < 2; $('setPhAuto').checked = S.phAuto !== false; $('setPhAuto').disabled = n < 2 || S.phIdp !== true;
    $('setPhBy').value = S.phBy === 'phone' ? 'phone' : 'co';
    const role = typeof tmRole === 'function' ? tmRole() : '', co = allProjects().filter((x) => { const T = typeof tmTeam === 'function' ? tmTeam(x) : null; return T && T.role === 'fp' && pmeta(x).phSet && !pmeta(x).phSet.free; });
    $('setPhBy').closest('label').hidden = role !== 'Coordinator'; // (only the coordinator chooses: on his partners' phones his setting is locked for his projects)
    $('phByInfo').textContent = role === 'Coordinator' ? (S.phBy === 'phone' ? 'Each field partner’s phone uses its own setting, also on the projects you send.' : 'Your setting goes with the projects you send: your field partners’ phones use it for them, locked there.')
      : co.length ? `${co.length === 1 ? `“${co[0]}” uses` : `${co.length} projects use`} the setting of the coordinator who sent ${co.length === 1 ? 'it' : 'them'} (${phSetOf(co[0]).n} photos per pin). This ${DEV}’s setting is for your other projects.` : `This ${DEV}’s setting is used for every project.`;
    $('setPhDocs').innerHTML = PH_DOCS.map(([k, t]) => `<div class="phd"><b>${C.xmlEsc(t)}</b>${k === 'dxf' ? '<span class="lockd">🔒 Main only</span>' : `<span class="seg2" role="group" aria-label="${C.xmlEsc(t)}">${['all', 'main'].map((v) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${(((S.phDocs || {})[k]) || PH_DOC_DEF[k]) === v}">${v === 'all' ? 'All' : 'Main'}</button>`).join('')}</span>`}</div>`).join('');
  }
  $('setPhN').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; S.phN = +b.dataset.v; persist(); renderPhSet(); LOG.info('settings.phN', { n: S.phN }); });
  $('setPhIdp').addEventListener('change', () => { S.phIdp = $('setPhIdp').checked; persist(); renderPhSet(); });
  $('setPhAuto').addEventListener('change', () => { S.phAuto = $('setPhAuto').checked; persist(); });
  $('setPhBy').addEventListener('change', () => { S.phBy = $('setPhBy').value; persist(); renderPhSet(); });
  $('setPhDocs').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; S.phDocs = { ...(S.phDocs || {}), [b.dataset.k]: b.dataset.v }; persist(); renderPhSet(); syncPhDocUi(); });
  /** Each export card's own All / Main (the same setting as Settings → Camera; a coordinator's, for his projects, shows and is locked). */
  function syncPhDocUi() {
    const L = phSetOf(S.project);
    document.querySelectorAll('select.phdoc').forEach((sl) => { sl.value = phDoc(sl.dataset.k); sl.disabled = L.locked; sl.title = L.locked ? `Set by ${L.by} for this project` : '';
      if (sl.closest('#export')) { let h = sl.parentElement.querySelector(':scope > .phdochint'); if (!h) { h = document.createElement('small'); h.className = 'phdochint'; sl.insertAdjacentElement('afterend', h); } h.textContent = L.locked ? `Set by ${L.by} for this project` : 'Default: Settings › Camera'; } }); // beta 6.7 (UX step 3; critic)
    document.querySelectorAll('select.phdoc option[value="all"]').forEach((x) => { const sl = x.closest('select'), k = sl.dataset.k, stage = k === 'defpdf' || !!sl.closest('#accExports'); if (k === 'ai') return;
      x.textContent = k === 'zip' ? 'All (the main one ID.jpg, the others ID_2.jpg…)' : stage ? 'All photos of each stage' : 'All photos of the pin'; }); // (beta 6.7: no count: + Add photo goes past the photos per pin)
  }
  document.addEventListener('change', (e) => { const sl = e.target; if (!(sl instanceof HTMLSelectElement) || !sl.classList.contains('phdoc')) return; S.phDocs = { ...(S.phDocs || {}), [sl.dataset.k]: sl.value }; persist(); syncPhDocUi(); });
  $('goCamera').addEventListener('click', () => {
    renderPhSet(); // beta 3.5
    $('setMyTypes').value = typeLines(S.myTypes); renderTypeInfo();
    $('setReadId').checked = S.readId !== false; $('setReadIdAcc').checked = S.readIdAcc === true; $('setSaveCheck').checked = S.saveCheck !== false; $('setIdAuto').checked = S.idAuto !== false; $('setOrient').value = S.idOrient === 'v' ? 'v' : 'h'; $('setHand').value = handOf();
    $('setQuality').value = effectiveQuality(); $('setQuality').disabled = !!S.team;
    $('qualityNote').textContent = S.team ? `Set by the admin in the company list “${S.team.name}” — the same on every phone.` : `Until this ${DEV} takes a company list, you can choose this yourself.`;
    openSheet('setCamera');
  });
  $('setReadId').addEventListener('change', () => { S.readId = $('setReadId').checked; persist(); });
  $('setReadIdAcc').addEventListener('change', () => { S.readIdAcc = $('setReadIdAcc').checked; persist(); });
  $('setSaveCheck').addEventListener('change', () => { S.saveCheck = $('setSaveCheck').checked; persist(); }); // v2.42.17
  $('setIdAuto').addEventListener('change', () => { S.idAuto = $('setIdAuto').checked; persist(); });
  $('setHand').addEventListener('change', () => { S.hand = $('setHand').value; persist(); applyHand(); toast(`Camera button on the ${handOf()}`, 2000); });
  $('setOrient').addEventListener('change', () => { S.idOrient = $('setOrient').value === 'v' ? 'v' : 'h'; persist(); });
  $('setQuality').addEventListener('change', () => { if (S.team) return; S.quality = $('setQuality').value; persist(); });
  /* export defaults: the same control appears on the Export screen (first id) and under Settings (second id) */
  const EXP_PAIRS = [['setMaxPx', 'setMaxPx2', 'maxPx', 'num'], ['expQuality', 'expQuality2', 'quality', 'num'], ['setStamp', 'setStamp2', 'stamp', 'bool'], ['setStampPlan', 'setStampPlan2', 'stampOnPlan', 'bool'] /* (beta 7.6 / 2.45.8) */, ['expNaming', 'expNaming2', 'naming', 'str'],
    ['kmzBalloonPx', 'kmzBalloonPx3', 'kmzBalloonPx', 'num'], ['kmzBalloonPx2', 'kmzBalloonPx3', 'kmzBalloonPx', 'num'], ['kmzIconPx', 'kmzIconPx3', 'kmzIconPx', 'num'], ['kmzIconPx2', 'kmzIconPx3', 'kmzIconPx', 'num'],
    ['kmzRoute', 'kmzRoute2', 'kmzRoute', 'bool'], ['kmzStamp', 'kmzStamp3', 'kmzStamp', 'bool'], ['kmzStamp2', 'kmzStamp3', 'kmzStamp', 'bool'],
    ['pdfPhotoSize', 'pdfPhotoSize2', 'pdfPhotoSize', 'str'], ['pdfAnnexA', 'pdfAnnexA2', 'pdfAnnexA', 'bool'], ['pdfAnnexB', 'pdfAnnexB2', 'pdfAnnexB', 'bool'],
    ['pdfDates', 'xlsDates', 'pdfDates', 'str'], ['xlsTable', null, 'xlsTable', 'bool'], ['xlsPhotos', null, 'xlsPhotos', 'bool'], ['kmzData', null, 'kmzData', 'bool'],
    ['dxfPhotos', null, 'dxfPhotos', 'bool'], ['dxfPhotoW', null, 'dxfPhotoW', 'num'], /* (2.45.1 / beta 6.9: focPct: Plan style › Cables, its own handlers) */ ['dxfPdf', null, 'dxfPdf', 'bool'], ['dxfCef', null, 'dxfCef', 'bool'], ['pmiLoops', null, 'pmiLoops', 'bool'], ['dxfBoqGrid', null, 'dxfBoqGrid', 'bool'], ['dxfRoads', null, 'dxfRoads', 'bool'], ['dxfHouses', null, 'dxfHouses', 'bool']]; // ((beta 7.24, houses and reference) Houses on the plan) // v2.41: the plan's options are on the Drawing screen (v2.42.17: + loops in the PMI; beta 6.7, UX step 4: in Plan style only, its copy under Settings gone; the roads kept)
  const expIds = {};
  EXP_PAIRS.forEach(([a, b, key, kind]) => { [a, b].filter(Boolean).forEach((id) => { const l = (expIds[key] = expIds[key] || []); if (!l.some((x) => x[0] === id)) l.push([id, kind]); }); });
  function syncExpUi() {
    Object.entries(expIds).forEach(([key, ids]) => ids.forEach(([id, kind]) => {
      const el = $(id); if (!el) return;
      if (kind === 'bool') { el.checked = !!S.exp[key]; return; }
      el.value = String(S.exp[key]);
      if (el.value !== String(S.exp[key])) { S.exp[key] = DEF.exp[key]; el.value = String(S.exp[key]); persist(); } // a value this version no longer offers
    }));
    ['stampFields', 'stampFields2'].forEach((id) => $(id).querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(S.exp.stampFields.includes(c.dataset.v)))));
    ['setStampPlan', 'setStampPlan2'].forEach((id) => { const el = $(id), sub = $(`${id}Sub`); if (!el) return; el.disabled = !S.exp.stamp; if (sub) sub.textContent = S.exp.stamp ? `The plan\u2019s photos get this caption band (the fields ${id === 'setStampPlan' ? 'under More options' : 'above'}) instead of lat, long and address` : 'Only with Stamp on the photo files'; }); // beta 7.6 / 2.45.8: greyed with the stamp off (geoOnPlan)
    [['setZone', 'zone'], ['setSym', 'sym'], ['setTxt', 'txt']].forEach(([a, key]) => { const el = $(a); if (el) el.value = String(S[key]); }); // (beta 6.7, UX step 4; critic: S.zone, S.sym, S.txt: Plan style › Plan file only, their Settings copies setZone2, setSym2, setTxt2 gone)
    if (drw && drw.view && !$('drawing').hidden) drawDrawing(); // ((beta 7.16, Fixes) the stamp on the plan's photos changed: the Drawing's photos as the export makes them now)
  }
  Object.entries(expIds).forEach(([key, ids]) => ids.forEach(([id, kind]) => {
    const el = $(id); if (!el) return;
    el.addEventListener('change', () => { S.exp[key] = kind === 'bool' ? el.checked : kind === 'num' ? +el.value : el.value; persist(); syncExpUi(); });
  }));
  ['stampFields', 'stampFields2'].forEach((id) => $(id).addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    const set = new Set(S.exp.stampFields); if (set.has(c.dataset.v)) set.delete(c.dataset.v); else set.add(c.dataset.v);
    S.exp.stampFields = DEF.exp.stampFields.filter((f) => set.has(f)); persist(); syncExpUi();
  }));
  $('setZone').addEventListener('change', () => { S.zone = +$('setZone').value; persist(); syncExpUi(); $('dxfZoneLbl').textContent = $('dxfZoneLbl2').textContent = `UTM ${S.zone}N`; });
  [['setSym', 'sym'], ['setTxt', 'txt']].forEach(([id, key]) => $(id).addEventListener('change', () => { const v = +$(id).value; if (v > 0) { S[key] = v; persist(); } syncExpUi(); }));
  syncExpUi();
  $('goExports').addEventListener('click', () => {
    syncExpUi();
    $('setSaveBase').value = S.saveBase || 'DOCUMENTS'; $('setSaveFolder').value = S.saveFolder || 'G-eSAA'; $('setSaveByProject').checked = S.saveByProject !== false;
    updateSavePreview(); if (cefHooks.setLogo) cefHooks.setLogo(); openSheet('setExports');
  });
  function updateSavePreview() {
    $('savePreview').textContent = NATIVE ? `Files go to: ${savePath('…').shown.replace(/\/…$/, '/')}` : 'Website version: your browser saves to its Downloads folder.';
    ['setSaveBase', 'setSaveFolder', 'setSaveByProject'].forEach((id) => { $(id).disabled = !NATIVE; });
  }
  /* beta 6.7 (UX step 4; critic): Reset to defaults resets what this screen shows (the Export rows' defaults: photo copies, stamp and
     its fields, file names, KMZ, Deficiency List PDF) and the save folder; never the plan's choices (Plan style › Reset…), the drawings
     of the plan, the One PDF or the zone (they were reset here too before). */
  const EXP_RESET_KEYS = [...new Set(EXP_PAIRS.filter(([, b]) => b && $(b) && $(b).closest('#setExports')).map(([, , key]) => key))].concat('stampFields'); // (the keys of the controls on this screen)
  $('expReset').addEventListener('click', async () => {
    if (!(await ask('Reset these export settings?', 'Photo copies (size, quality), the stamp on the photo files and what it shows, file names, Google Earth (KMZ) and the Deficiency List PDF go back to their defaults, and the save folder too. Plan style (how the plan looks, the template, the UTM zone) is not changed.', [{ label: 'Cancel', value: false }, { label: 'Reset', value: true, primary: true }]))) return;
    EXP_RESET_KEYS.forEach((k) => { S.exp[k] = JSON.parse(JSON.stringify(DEF.exp[k])); });
    S.saveBase = DEF.saveBase; S.saveFolder = DEF.saveFolder; S.saveByProject = DEF.saveByProject; persist();
    syncExpUi();
    $('setSaveBase').value = S.saveBase; $('setSaveFolder').value = S.saveFolder; $('setSaveByProject').checked = true; updateSavePreview();
    toast('Export settings reset to the defaults (Plan style unchanged)', 2500);
  });
  $('setSaveBase').addEventListener('change', () => { S.saveBase = $('setSaveBase').value; persist(); updateSavePreview(); });
  $('setSaveFolder').addEventListener('change', () => { S.saveFolder = $('setSaveFolder').value.trim() || 'G-eSAA'; persist(); updateSavePreview(); });
  $('setSaveByProject').addEventListener('change', () => { S.saveByProject = $('setSaveByProject').checked; persist(); updateSavePreview(); });
  $('goMaps').addEventListener('click', () => $('offlineBtn').click());
  $('goMaps2').addEventListener('click', () => $('offlineBtn').click());
  $('goStorage').addEventListener('click', async () => { openSheet('setStorage'); await refreshStorageInfo(); });
  $('goAdmin').addEventListener('click', () => {
    if (sheetV13()) { openAdmin('manage'); return; } // (beta 7.85)
    if (canManage()) openAdmin('manage');
    else if (!S.team) { if (!S.user || !S.user.name) { toast('Enter your details first (Account), then create the list', 4000); openProfile(false); } else openAdmin('create'); }
    else showPolicies();
  });
  /** What a user (not an admin) sees of the list: who the admins are, the policies, and how to get updates. */
  function showPolicies() {
    const t = S.team, P = pol(), F = formText();
    ask(`${t.name} · version ${t.rev}`, [`Admin company: ${P.owner || (t.admins && t.admins.length ? `not set (admins: ${t.admins.map((a) => a.n).join(', ')})` : 'not set')}`, `${teamCos().length} companies on the list`,
      `Form: ${F.company} · ${F.title}`, `Max span ${P.maxSpan} m · angle pole from ${P.angleDeg}° · photo check ${QUAL_NAME[P.quality] || 'Strict'}`,
      '', `Only staff of ${P.owner || 'the admin company'} with the admin PIN can change these. To take the latest version: Sync, or “Use a new join link”.`].join('\n'), [{ label: 'Close', value: true, primary: true }]);
  }
