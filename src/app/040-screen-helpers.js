  /* ================= UI helpers ================= */
  let toastTimer = 0;
  /** v2.42.4: a message as the app log keeps it: without names, emails, phone numbers, ID numbers or coordinates (as the log promises). */
  function logSafe(t) {
    let s = String(t == null ? '' : t); const u = S.user || {};
    [u.name, u.mobile, u.idno, u.email].filter((x) => x && String(x).trim().length >= 3).forEach((x) => { s = s.split(String(x).trim()).join('[you]'); });
    return s.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/(?<![\w-])\+?\d[\d\s().,-]{5,}\d/g, '[number]').replace(/\b(by|By|BY) ((?:[A-Z][\w.'-]*|[A-Z]\.)(?: (?:[A-Z][\w.'-]*|de|del|dela|ng)){0,4})/g, '$1 [name]').replace(/\bID (?:no\.? )?[A-Za-z0-9-]{3,}/g, 'ID [no]');
  }
  /** (beta 7.85, settings 3.7) The places of Settings as they are called where the sheet's script knows roles (v2.43.13): one list for every message and the Tutorial (their texts name the old places, which an older script still has). */
  const WORDS13 = [[/(onfirm your email[^.]{0,40}?)Settings (?:→|›) Team\b/g, '$1Settings › Me'], [/Settings (?:→|›) Your company (?:→|›) More (?:→|›) (Use a new join link|Switch list)/g, 'Settings › My company › Details › $1'], [/Settings (?:→|›) (?:Exports and files (?:→|›) )Company logo/g, 'Settings › My company › Company logo'], [/Settings (?:→|›) Your company/g, 'Settings › My company'], [/Settings (?:→|›) Field work (?:→|›) Team Mailbox/g, 'Settings › My team › Team Mailbox'],
    [/Settings (?:→|›) Team(?: (?:→|›) (?:Your features|My field partners|Field Partner|Refresh))?(?=[\s.,;:)’*]|$)/g, 'Settings › My team'], [/Settings (?:→|›) Reset user/g, 'Settings › Me › Sign out'], [/Settings (?:→|›) (Move to another|On-site approval QR)/g, 'Settings › Me › $1'], [/Settings (?:→|›) (?:You|Account)\b/g, 'Settings › Me'], [/Settings (?:→|›) App log/g, 'Settings › Help › Report a problem'], [/Settings (?:→|›) (?:Offline maps|Maps|Storage)\b/g, 'Settings › Maps and storage'], [/Settings (?:→|›) (Theme|Text size)/g, 'Settings › Screen › $1'],
    [/Settings (?:→|›) (?:Invite a coworker(?: \(QR code or link\))?|Invite admin staff(?: or Invite a vendor)?|Invite a vendor)/g, 'Settings › Invite'], [/(?:Settings (?:→|›) )?Admin settings (?:→|›) (?:Company look|Setup (?:→|›) (?=\*{0,2}Offline map packs))/g, 'Admin › Look and maps'], [/Admin › Look and maps(?=\*{0,2}Offline)/g, 'Admin › Look and maps → '],
    [/Admin settings (?:→|›) (?:Field rules|(?=\*{0,2}Dropdown lists))/g, 'Admin › Rules and lists → '], [/Rules and lists → (?= ?(?:→|›))/g, 'Rules and lists '], [/Admin settings (?:→|›) People and invites(?: (?:→|›) \*{0,2}Invite people\*{0,2})?/g, 'Admin › People'], [/Settings (?:→|›) Admin settings/g, 'Settings › Admin'], [/Admin settings (?:→|›)/g, 'Admin ›'],
    [/Type the admin PIN and tap Continue first(?:, then (?:open )?[A-Z][A-Za-z ]*)?: (?:then )?/g, 'Open its page in Admin first (Setup asks the PIN): then '], [/\bAdmin settings\b/g, 'Admin']];
  function words13(t) { try { if (typeof t !== 'string' || !/ettings|admin PIN/.test(t) || !sheetV13()) return t; } catch (e) { return t; } let s = t; for (const [re, to] of WORDS13) s = s.replace(re, to); return s; }
  function toast(msg, ms, logAs) { // v2.42.18: logAs: the App log's text instead (no other person's name)
    LOG.info('toast', logSafe(logAs != null ? logAs : msg).slice(0, 200));
    const t = $('toast'); t.textContent = words13(msg); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2600);
  }
  let cancelFlag = false;
  $('busyCancel').addEventListener('click', () => { cancelFlag = true; $('busyText').textContent = 'Stopping…'; }); // map pack jobs also listen (see runPackJob)
  let tileHold = false; // map tiles wait while the app saves or exports, so the phone's network and storage go to the save first
  let busySince = 0, busyFirst = '';
  /** v2.42.26: the plan DXF built off the screen's thread (dxf-worker.js runs the same dxftpl.js), so the app keeps answering taps while
      it is made; on the page when the phone cannot (no worker, a job it cannot pass) or when a tool or test has wrapped the builder. */
  let dxfWorker = null;
  function buildPlan(seed, job) {
    const T = window.GeDxfTpl, onPage = () => T.build(seed, job);
    if (T.__w || typeof Worker === 'undefined') return Promise.resolve().then(onPage);
    return new Promise((res, rej) => {
      let w = null; try { w = dxfWorker || (dxfWorker = new Worker('dxf-worker.js')); } catch (e) { w = null; }
      if (!w) { try { res(onPage()); } catch (e) { rej(e); } return; }
      const id = `${Date.now()}-${Math.random()}`, t0 = Date.now();
      const off = () => { w.removeEventListener('message', on); w.removeEventListener('error', bad); };
      const on = (ev) => { const r = ev.data || {}; if (r.id !== id) return; off(); if (r.ok) { LOG.info('plan.worker', { ms: Date.now() - t0 }); res(r.out); } else { const e = new Error(r.err || 'The plan could not be made'); e.stack = r.stack || e.stack; rej(e); } };
      const bad = (ev) => { off(); try { w.terminate(); } catch (x) { /* gone */ } dxfWorker = null; LOG.warn('plan.worker.fail', { msg: String((ev && ev.message) || ev) }); try { res(onPage()); } catch (e) { rej(e); } };
      w.addEventListener('message', on); w.addEventListener('error', bad);
      try { w.postMessage({ id, seed, job }); } catch (e) { off(); LOG.warn('plan.worker.post', errInfo(e)); try { res(onPage()); } catch (x) { rej(x); } } // (a job the worker cannot take: on the page)
    });
  }
  /** (stage 29) A plan's job for buildPlan when another plan is made from the same records after it: a whole copy where it is built on the page (the builder
      moves some of its points); the worker gets its own copy anyway. */
  const jobCopy = (j) => { if (!(window.GeDxfTpl && window.GeDxfTpl.__w) && typeof Worker !== 'undefined') return j; try { return typeof structuredClone === 'function' ? structuredClone(j) : j; } catch (e) { return j; } };
  let lastAct = 'starting'; // v2.42.26: what the app was doing, for the slow-step recorder (below, after the map)
  function busy(text, frac, cancellable) {
    if (typeof text === 'string' && text) lastAct = text;
    if (text === false) {
      if (busySince) { LOG.info('busy.end', { text: busyFirst, ms: Date.now() - busySince }); busySince = 0; }
      $('busy').hidden = true; $('busyCancel').hidden = true; if (tileHold) { tileHold = false; if (typeof pumpTiles === 'function') pumpTiles(); } return;
    }
    if (!busySince) { busySince = Date.now(); busyFirst = String(text).replace(/\d+ \/ \d+/, 'n / N'); LOG.info('busy.start', busyFirst); }
    tileHold = true;
    $('busyCancel').hidden = !cancellable;
    $('busy').hidden = false; $('busyText').textContent = text;
    const p = $('busyProg');
    if (frac == null) p.removeAttribute('value'); else p.value = frac;
  }
  /* ---- Android APK (Capacitor) bridge ---- */
  const NATIVE = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  const plugins = {};
  /** { proxy } from Capacitor's registerPlugin (any property is a native method), or { bridge } when only the raw bridge exists. */
  function nativePlugin(name) {
    if (plugins[name]) return plugins[name];
    const ce = window.capacitorExports;
    if (ce && typeof ce.registerPlugin === 'function') { try { plugins[name] = { proxy: ce.registerPlugin(name) }; return plugins[name]; } catch (e) { /* use the bridge below */ } }
    const cap = window.Capacitor;
    plugins[name] = { bridge: (method, opts) => cap.nativePromise(name, method, opts || {}) };
    return plugins[name];
  }
  /** The Android app's own reader (ML Kit text and QR recognition, v2.15), when the APK was built with it. */
  const nativeReader = () => NATIVE && !!(window.Capacitor && typeof window.Capacitor.isPluginAvailable === 'function' && window.Capacitor.isPluginAvailable('TextReader'));
  const nativeCall0 = (name, method, opts) => { const p = nativePlugin(name); return p.proxy ? p.proxy[method](opts || {}) : p.bridge(method, opts); };
  /** Native calls with their failures in the app log (map tile requests are summarised separately). */
  function nativeCall(name, method, opts) {
    const t0 = Date.now(), quiet = name === 'CapacitorHttp' && /tile|basemaps|arcgisonline/.test(String((opts && opts.url) || ''));
    let pr;
    try { pr = Promise.resolve(nativeCall0(name, method, opts)); } catch (e) { LOG.error('native.throw', { call: `${name}.${method}`, ...errInfo(e) }); return Promise.reject(e); }
    return pr.then((r) => { const ms = Date.now() - t0; if (!quiet && (ms > 3000 || name === 'Filesystem')) LOG.info('native', { call: `${name}.${method}`, ms }); return r; },
      (e) => { if (!quiet) LOG.warn('native.fail', { call: `${name}.${method}`, ms: Date.now() - t0, ...errInfo(e) }); throw e; });
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const cefHooks = {}; // v2.44 beta 4.0: CEF-Plan's hooks into Projects, New project, the main screen, the site pin's record, Share and the mailbox (set further down)
  const splHooks = {}; // beta 4.6: the splicing details' hooks into the Drawing, Export the plan, Share and the mailbox (set further down)
  const tmHooks = {}; // v2.43 beta 2: the team mailbox's hooks into Projects, New project, the KMZ reference and the capture button (set further down)
  /* ---- project mode + acceptance helpers ---- */
  const pmeta = (name) => (S.meta && S.meta[name || S.project]) || { mode: 'survey' };
  /** (beta 7.16, Fixes) A project's REMARKS / NOTES (its details: pmeta().notes), a text only: never the Drawing's notes (pmeta().drwNotes, notesMove). */
  const remarksOf = (m) => (m && typeof m.notes === 'string' ? m.notes : '');
  const isAcc = (name) => pmeta(name).mode === 'acceptance';
  const photosOf = (r) => (r.photos ? r.photos : [{ pid: r.id, label: 'Photo' }]);
  /** Deficiencies that must be rectified (notes are informational). */
  const counting = (r) => (r.defs || []).filter((d) => d.sev !== 'Note');
  /** Status of one item; items saved by older versions carry no status, so a rectified photo or date means Rectified. */
  const defStatusOf = (d) => (d.sev === 'Note' ? 'Note' : d.status || (d.afterPid || d.fixedAt ? 'Rectified' : 'Open'));
  const sevOf = (d) => d.sev || 'Minor';
  /** B2: how serious, in words, with the code (MD, D, N) small beside it, for the lists and the visit card. The exports keep the codes (SEV_CODE). */
  const SEV_WORDS = { Major: 'Major defect', Minor: 'Minor defect', Note: 'Note' };
  function sevInto(el, d, rest, dot) {
    const b = document.createElement('b'); b.textContent = SEV_WORDS[sevOf(d)] || sevOf(d);
    const c = document.createElement('small'); c.className = 'sevc'; c.textContent = SEV_CODE[sevOf(d)] || '';
    el.textContent = ''; el.append(b, dot ? ' · ' : ' ', c); if (rest) el.append(` · ${rest}`);
  }
  /** B3: why a fix has no photo (said when it is marked fixed without one); the FAT inspector reads it. Old records have none. */
  const noPhotoWhy = (d) => (d && !d.afterPid && d.noPhotoReason ? String(d.noPhotoReason) : '');
  const NOPHOTO_MAX = 300;
  /** B3: "Fixed without a photo?": the reason, or null (Cancel). */
  const askNoPhoto = (d) => promptText('Fixed without a photo?', 'The inspector checks the photo of the fix at FAT. Say why there is none; it goes on the record.',
    'e.g. phone camera failed, fixed by the night crew', '', { ok: 'Mark fixed', empty: 'Say why there is no photo.', max: NOPHOTO_MAX });
  function recStatus(r) {
    const d = counting(r); if (!d.length) return 'OK';
    if (d.some((x) => defStatusOf(x) === 'Open')) return 'Open';
    return d.every((x) => defStatusOf(x) === 'Verified') ? 'Verified' : 'Rectified';
  }
  const openCount = (r) => counting(r).filter((d) => defStatusOf(d) === 'Open').length;
  const defDone = (d) => { const st = defStatusOf(d); return st === 'Rectified' || st === 'Verified'; };
  const elemOf = (r) => r.element || 'Pole';
  const svPurpose = (name) => pmeta(name).purpose || 'As-plan';
  /* (beta 7.72, ODN session 2) The network type of a survey project: meta.net 'core' | 'access' | 'odn' (none kept: ACCESS, as every project made before);
     an ODN project's own settings: meta.odn (modules/odn/odn.js: setOf, with their defaults). Never the word acc: isAcc is an acceptance project.
     Both travel with the project (DRW_PRJ, ASB_KEYS). CORE and ACCESS projects make what they made before (tests/regression/odn-guard-*). */
  const ODN = window.GeOdn, netOf = (name) => ODN.netOf(pmeta(name)), isOdn = (name) => !isAcc(name) && netOf(name) === 'odn', odnSet = (name) => ODN.setOf(pmeta(name));
  /** Status choices of a survey element: As-plan proposed / new or existing, As-built new (built) or existing (used), Audit existing. */
  function svStatuses(el, purpose) {
    const p = purpose || svPurpose();
    if (!el) return [];
    if (JN[el]) return p === 'Audit' ? [] : p === 'As-built' ? ['New'] : ['Proposed']; // beta 6.9: a pull-off or cross-over is new work
    if (p === 'Audit') return el === 'Pole' ? [] : ['Existing'];
    if (p === 'As-built') return ['New', 'Existing']; // v2.14: poles too — mark the new poles, closures, ODF…
    if (el === 'Pole') return ['Existing', 'Proposed']; // v2.14: a proposed new pole (PP-0001) in an As-plan
    return el === 'Site' ? ['New', 'Existing'] : ['Proposed', 'Existing'];
  }
  const SV_DEF = { 'As-plan': { Pole: 'Existing', NAP: 'Existing', Closure: 'Existing', Handhole: 'Existing' }, 'As-built': { Pole: 'Existing' } };
  /** The status a new point starts with: the last one chosen for that element in that kind of survey, else the usual one. */
  const svDefaultStatus = (el, purpose) => {
    const p = purpose || svPurpose(), l = svStatuses(el, p), last = (S.lastSt || {})[`${p}|${el}`];
    return l.includes(last) && !(el === 'Pole' && last === 'Proposed') ? last : (SV_DEF[p] && SV_DEF[p][el]) || l[0] || ''; // a proposed pole is chosen each time
  };
  const svStatusLabel = (st, purpose) => ((purpose || svPurpose()) === 'As-built' ? { New: 'New (built)', Existing: 'Existing (used)' }[st] : '') || st || '';
  const boxClo = (r) => ['Handhole', 'Manhole', 'Service box'].includes(elemOf(r)) && (!!r.closure || !!r.closureId); // v2.42.17: a closure in a handhole, manhole or service box (before: a handhole with a closure ID)
  const isPoi = (r) => elemOf(r) === 'Closure' || boxClo(r);
  /** "ODF · Proposed", "Handhole · Existing · closure CL-0101", "Pole · Proposed" (survey points). */
  const svDesc = (r, purpose) => [elemOf(r), svStatusLabel(r.status, purpose), boxClo(r) ? (r.closureId ? `closure ${r.closureId}` : 'closure') : ''].filter(Boolean).join(' · ');
  /* Pole details (v2.14): what else is on the pole, with a count — "Transformer: 1 pc". */
  const POLE_DETAIL_ITEMS = ['Transformer', 'Streetlight', 'Riser pipe', 'Guy wire', 'Down guy / anchor', 'Crossarm', 'Electric meter', 'Service drop', 'Other telco cable'];
  const detailsText = (list, sep) => (list || []).filter((x) => x && x.item).map((x) => `${x.item}: ${x.qty || 1} pc${(x.qty || 1) === 1 ? '' : 's'}`).join(sep || '; ');
  /* v2.26: sizes for the BOQ / BOM, per element (r.boq). Existing poles: owner and clamp size; a proposed / new Globe pole: its
     size and class (and clamp); ODF: fibre count and connector; closure: core count. v2.26.1: only in the As-Plan and As-Built
     surveys (the BOQ of the plan and of what was built); the As-Built compares with the As-Plan (its KMZ as the reference). */
  // v2.39: the pole clamp sizes of the OSP standard (round concrete pole clamps 2A, CA, RL, GCA, DEG; GCA and DEG to 18-20)
  const BOQ_OPT = { owner: ['Electric', 'PLDT', 'DITO', 'CONVERGE'], clamp: ['3-5', '5-7', '6-8', '7-9', '8-10', '9-11', '10-12', '11-13', '12-14', '13-15', '14-16', '18-20', '19-21', '20-22', '23-25'], height: ['7.5m', '9.14m', '10.6m'], cls: ['7A', '7AR', 'Light'],
    odf: ['12F', '24F', '48F', '72F', '144F', '288F'], conn: ['APC', 'UPC'], clo: ['12C', '24C', '48C', '72C', '144C', '288C'], cloSt: ['Existing', 'New'],
    // v2.29: from the legend of the drawing template: a new arm on the pole, its guying (several), a maintenance loop
    arm: ['Single arm', 'Double arm', 'Extension arm 26"', 'Extension arm 44.5"', '10-pin alley arm'], guy: ['Head guy', 'Side guy', 'Sidewalk guy', 'Sidewalk head guy', 'Pole-to-pole guy', 'Down guy'], mloop: ['Yes'],
    // v2.37: the NAP's kind, a double LCP, grounding and a riser on the pole (drawn with their models on the plan)
    napType: ['NAP 1x8', 'NAP 1x16', 'Dummy NAP', 'NAP changed to 1:16', 'LCP 1x4'], lcp: ['Single LCP'], ground: ['Yes', 'No'], riser: ['Yes'], // v2.41: the LCP (local convergence point, 1:4 splitter) is a box on the pole like a NAP ((stage 39, item 148) and its 1:8 and 1:16)
    // v2.39: the pole clamps (figure 8, messenger and guys); left blank, the plan picks them from the route, the guys and the arm
    clampType: ['CA', 'GCA', '2A', 'DEG', 'RL'] };
  /* (beta 7.72, ODN) The owner: "remove Double NAP", "there is no Double LCP", LCP: "Always 1x4, offer change": kinds of box no longer offered for a new one,
     whatever list names them (the built-in one, the company list's, the online sheet's). A box that is one keeps its kind: it draws, counts and splices as before;
     to: the kind its one-tap offer changes it to (Change to NAP 1x16, Change to LCP 1x4). */
  const BOX_OLD = [[/^double\s*nap\b/i, 'NAP 1x16'], [/^double\s*lcp\b/i, ''], [/^lcp\s*1\s*[x:]\s*(8|16)$/i, 'LCP 1x4']];
  const boxOld = (v) => { const r = BOX_OLD.find(([re]) => re.test(String(v || '').trim())); return r ? { to: r[1] } : null; };
  const BOX_LISTS = ['napType', 'lcp'], boxNew = (k, L) => { if (!BOX_LISTS.includes(k)) return L; const n = (L || []).filter((v) => !boxOld(v)); return n.length ? n : BOQ_OPT[k]; };
  /** A record's boxes with a one-tap offer: [[the size's name, the kind it is, the kind it becomes]] (its NAP or LCP, a pole's second box too). */
  const boxOffers = (p) => { const b = (p && p.boq) || {}, el = elemOf(p), O = []; if (el === 'NAP' || (el === 'Pole' && p.nap)) O.push('napType'); if (el === 'Pole' && p.nap && p.nap2) O.push('nap2Type');
    return O.map((k) => [k, b[k], (boxOld(b[k]) || {}).to]).filter((x) => x[2]); };
  const BOQ_MULTI = new Set(['guy', 'clampType']); // several at once: "Head guy + Side guy", "DEG + GCA" (v2.39)
  const loopYes = (b) => !!b && !!b.mloop && b.mloop !== 'No'; // v2.42.16: an As-Built record answers Yes or No
  const groundYes = (b) => !!b && !!b.ground && b.ground !== 'No'; // v2.42.26: grounding answered Yes or No (No: none on the pole)
  /* (stage 11, riser detail) The owner (27 Nov): "a detailed drawing of Riser pole (not CEF) using an existing pole but the Uguard, concrete encase+conduit are
     all proposed(Red) … this may be a detailed isometric view being added on the plan as attachent (more like photo that is to be put to the plan or another page
     specific to this one as part of asplan"; decided: the user chooses per riser. A riser pole's record keeps its choice and sizes in riserDet { show: 'page' |
     'plan' | 'none', pipeD, pipeL, guardL, encW, encH, cdD, cdR, cdL } (only what the user set; none: on the plan for an existing pole ((beta 7.52) the owner, 11 Dec:
     "Yes" to "should the default for a riser pole become On the plan instead of Own sheet?"; before: its own sheet), none for a proposed one;
     the CEF editor's sizes; the conduit's size the span's, its length the plan's), saved, backed up and shared with the record; the plan's job carries it
     (GeDxfTpl.build draws the detail). Set in the pole's form (AE to UG, under Riser) and on the Drawing (the pole's tools: Own sheet, On the plan, None). */
  const RISER_SHOW = [['page', 'Own sheet', 'Its riser detail on a sheet of its own, after the plan\u2019s sheets'], ['plan', 'On the plan', 'Its riser detail in a frame near the pole, like a photo'], ['none', 'None', 'No riser detail']];
  const RISER_SZ = [['pipeD', 'Riser pipe \u00d8, mm', '114.3'], ['pipeL', 'Riser pipe, m', '2.7'], ['guardL', 'U-guard, m', '1.9'], ['encW', 'Encasement width, m', '0.47'], ['encH', 'Encasement height, m', '1.73'], ['cdD', 'Conduit \u00d8, mm', ''], ['cdR', 'Conduit runs', ''], ['cdL', 'Conduit, m', '']]; // (the CEF editor's sizes, as GeDxfTpl.riserStd() gives them; the conduit's: its span's, its length the plan's)
  /* (beta 7.20, riser detail) The owner (1 Dec): "allow also to add a detail Existing Riser (all component is existing) the fiber is the only new going inside and a
     closure inside the HH/MH/SB ... Scenarion 1: Closure is on the Riser above the pole (As today), Scenario 2: Closure is on the HH below. Scenarion 3: closure is
     both on the riser above and hh below. closure is either existing or new". riserDet.kind: the riser proposed (as before) or existing (its pipe, U-guard,
     encasement and conduit; the fiber the only new); cloUp / cloDn: the closure on the riser above the pole / inside the handhole, manhole or service box below:
     none, new or existing (not set: as the records have them). */
  const RISER_KIND = [['proposed', 'Proposed', 'Its riser pipe, U-guard, encasement and conduit proposed (red)'], ['existing', 'Existing', 'Its riser pipe, U-guard, encasement and conduit existing: only the fiber is new, inside them']];
  const RISER_CLO = [['none', 'None', 'No closure there'], ['new', 'New', 'A new closure there'], ['existing', 'Existing', 'An existing closure there']];
  /* (beta 7.22, entrance post) The owner (1 Dec): "Concrete service entrance post for the CEF plan or AsPlan/Asbuilt as per actual requires. this is a replacement to
     our standard Riser pole that is usually provided by the building owner. Allow this option to be part of CEF and other plans. Scenario 1: Concrete service entrance
     post with built-in Entrance conduits or Concrete service entrance post without"; without: "G.I. Pipe only. allow the user to put multiple pipe side by side as per
     actual". Decided: chosen where the riser is (the riser pole's record, under Riser: what the riser is on), not a record kind of its own: the post stands where the
     riser pole would, the aerial cable ends on it and the underground one starts there, so the route, the spans, the numbers, the photos and the riser's detail all work
     as for a riser pole. riserDet.post 'conduit' (its entrance conduits built in) or 'pipe' (G.I. pipes on its face), riserDet.pipes how many (1 to 6, side by side),
     riserDet.postW / postH its size (blank: 0.3 m, 6 m); the post existing or proposed as the record's status; its pipes or conduits existing or proposed as the riser
     (riserDet.kind; not set: built-in conduits as the post, G.I. pipes proposed). Not a pole: no new Globe pole, no RTA; its own square on the plan; counted as itself. */
  const RISER_ON = [['', 'Pole', 'The riser on a pole: its G.I. riser pipe, U-guard and concrete encasement'], ['conduit', 'Post, built-in conduits', 'A concrete service entrance post (provided by the building owner) in place of the riser pole, its entrance conduits built in: they come out at its top and its foot'], ['pipe', 'Post, G.I. pipe', 'A concrete service entrance post (provided by the building owner) in place of the riser pole, without built-in conduits: G.I. pipe(s) strapped up its face, side by side, a weatherhead at the top']];
  const POST_SZ = [['postW', 'Post width, m', '0.3'], ['postH', 'Post height, m', '6']]; // (the plan's own: GeDxfTpl.postStd())
  /** (beta 7.22, entrance post) the kind of post a riser pole's record stands for ('conduit' | 'pipe'), or null: a pole (or no riser) */
  const postOf = (p) => { if (!p || elemOf(p) !== 'Pole' || !((p.boq && p.boq.riser) || riserAuto(p))) return null; const o = riserOk(p.riserDet); return o && o.post ? o.post : null; };
  /** (beta 7.22, entrance post) a riser's kind as the plan takes it: as set, else existing for a post's built-in conduits in an existing post, else proposed (as 7.20) */
  const riserKindOf = (rd, status) => { const o = riserOk(rd) || {}; return o.kind || (o.post === 'conduit' && status && !['Proposed', 'New'].includes(status) ? 'existing' : 'proposed'); };
  /** (stage 11, riser detail) a riser's detail as kept: only what is set and valid (a size: a number over 0), else null */
  const riserOk = (rd) => { if (!rd || typeof rd !== 'object') return null; const o = {}; if (RISER_SHOW.some(([k]) => k === rd.show)) o.show = rd.show; for (const [k] of RISER_SZ) { const v = parseFloat(rd[k]); if (Number.isFinite(v) && v > 0 && v < 10000) o[k] = k === 'cdR' ? Math.max(1, Math.min(4, Math.round(v))) : +v.toFixed(3); }
    if (RISER_KIND.some(([k]) => k === rd.kind)) o.kind = rd.kind; for (const k of ['cloUp', 'cloDn']) if (RISER_CLO.some(([v]) => v === rd[k])) o[k] = rd[k]; // ((beta 7.20, riser detail))
    if (rd.post === 'conduit' || rd.post === 'pipe') o.post = rd.post; { const n = Math.round(+rd.pipes); if (n >= 1 && n <= 6) o.pipes = n; } for (const [k] of POST_SZ) { const v = parseFloat(rd[k]); if (Number.isFinite(v) && v > 0 && v < 100) o[k] = +v.toFixed(3); } // ((beta 7.22, entrance post))
    return Object.keys(o).length ? o : null; };
  /** (stage 11, riser detail) where a riser pole's detail goes (rd: its riserDet as it is being set; none given: the record's) */
  const riserShow = (p, rd) => { const o = riserOk(rd !== undefined ? rd : p && p.riserDet); return o && o.show ? o.show : p && ['Proposed', 'New'].includes(p.status) ? 'none' : 'plan'; }; // ((beta 7.52) not set: on the plan (before: its own sheet), as dxftpl.js
  /** (stage 11, riser detail) what the plan's job carries of a point's riser detail: { riserDet } on a pole that has one set, else nothing (the job as before) */
  const riserJobOf = (p, el) => { let o = el === 'Pole' ? riserOk(p.riserDet) : null; if (o && o.post && !postOf(p)) { o = { ...o }; for (const k of ['post', 'pipes', 'postW', 'postH']) delete o[k]; if (!Object.keys(o).length) o = null; } return o ? { riserDet: o } : {}; }; // ((beta 7.22, entrance post) its post only on a riser
  const BOX_LOOP_M = 20; // v2.42.16: a handhole, manhole or service box has its own maintenance loop, 20 m (counted, not drawn)
  const mloopLen = () => (Number.isFinite(+pol().mloopLen) && +pol().mloopLen > 0 ? +pol().mloopLen : 15); // v2.29: MLoop = 15 m unless the admin sets another
  /* v2.42.18: each loop has its own length, chosen on the record (10, 12, 15 or 20 m); by default it follows the cable at the pole:
     Light cable 12C 10 m, Figure 8 72C the pole loop length (15 m, the admin's), underground 20 m. The app adds no loop where the next
     one is at most LOOP_TOL past the limit. */
  const LOOP_LENS = [10, 12, 15, 20], LOOP_TOL = 100;
  const cabLoopLen = (cab) => (C.CABLES[cab] && C.CABLES[cab].fam === 'light' ? 10 : C.CABLES[cab] && C.CABLES[cab].method === 'UG' ? BOX_LOOP_M : mloopLen()); // (v2.42.24: by family)
  const COOPS = ['DLPC', 'CLPC', 'DASURECO', 'COTELCO']; // v2.42.18: owner names offered for an electric pole (with the names used in the project)
  const isElecOwner = (o) => /electric|coop|power/i.test(String(o || ''));
  /** v2.42.18: the name of a pole's owner: the record's (the coop of an electric pole), else the owner itself (PLDT, Globe…); a proposed
      or new pole, or an existing GT pole, is Globe's. */
  const ownerNameOf = (p) => { const b = (p && p.boq) || {}, o = String(b.owner || '').trim(); if (b.ownerName) return String(b.ownerName); if (o && !isElecOwner(o)) return o; if (p && elemOf(p) === 'Pole' && (p.status === 'Proposed' || p.status === 'New' || recPre(p) === 'GT')) return 'Globe'; return ''; };
  const BOQ_LABEL = { ownerName: 'OWNER NAME', mloopM: 'LOOP LENGTH', owner: 'POLE OWNER', clamp: 'CLAMP SIZE', height: 'NEW GLOBE POLE · SIZE', cls: 'NEW GLOBE POLE · CLASS', odf: 'ODF SIZE', conn: 'ODF CONNECTOR', clo: 'CLOSURE SIZE', cloSt: 'CLOSURE', arm: 'NEW ARM', guy: 'NEW GUYING (one or more)', mloop: 'MAINTENANCE LOOP',
    napType: 'NAP TYPE', lcp: 'LCP', ground: 'GROUNDING', riser: 'RISER (AERIAL TO UNDERGROUND)', p2p: 'POLE-TO-POLE GUY TO', clampType: 'CLAMP TYPE (optional: left blank, the plan picks it)' };
  const BOQ_PURPOSES = ['As-plan', 'As-built'];
  /** The BOQ is part of the As-Plan and As-Built surveys only (not Audit, PAT, defect cleanup or FAT). */
  const boqOn = (name) => !isAcc(name) && BOQ_PURPOSES.includes(svPurpose(name));
  /** (beta 7.59, lists) The dropdown lists an admin keeps (the names of the online sheet's Lists tab, row 1); the deficiency checklist
      has a column per category ("Deficiency: <category>", DEF_HEAD). */
  const LIST_NAMES = { owner: 'Pole owner', clamp: 'Clamp size', height: 'Pole height', cls: 'Pole class', odf: 'ODF size', conn: 'Connector', clo: 'Closure', details: 'Pole details', arm: 'Arm type', guy: 'Guying',
    insp: 'Inspection types', prefix: 'Extra pole prefixes' };
  /** (beta 7.59, lists) The choices of a list the phone keeps, and their characters, where the company list keeps fewer than 100 of 60:
      the inspection types 10 (the printed form has room for no more), the extra pole prefixes 20. The deficiency checklist: 20 categories
      (names of 40 characters) of 60 defects of 120 characters. */
  const LIST_CAP = { insp: [10, 60], prefix: [20, 60] }, DEF_CAP = [20, 40, 60, 120], DEF_HEAD = 'Deficiency: ';
  /** (beta 7.59, lists) A list of the online sheet's Lists tab (sheet script v2.43.10) with choices, read from this company list's own sheet
      (kept on the phone: offline, the lists read last), else null. */
  const sheetList = (k) => { const c = S.cloud, L = c && c.lists; return L && S.team && S.team.src && c.src === S.team.src.url && Array.isArray(L[k]) && L[k].length ? L[k] : null; };
  /** v2.28: the admin's lists (Admin settings › Dropdown lists, kept in the company list), else the built-in ones (owners: + the v2.26 extra owners). */
  const polList = (k) => { const L = pol().boqLists; return L && Array.isArray(L[k]) && L[k].length ? L[k] : k === 'owner' ? [...BOQ_OPT.owner, ...(Array.isArray(pol().poleOwners) ? pol().poleOwners : [])] : BOQ_OPT[k]; };
  const polDetails = () => (Array.isArray(pol().detailItems) && pol().detailItems.length ? pol().detailItems : POLE_DETAIL_ITEMS);
  /** (beta 7.59, lists) A list: the online sheet's, else the company list's, else the built-in one. */
  const boqList = (k) => boxNew(k, sheetList(k) || polList(k)); // ((beta 7.72, ODN) without the kinds of box no longer offered)
  const detailItems = () => sheetList('details') || polDetails();
  /** (beta 7.59, lists) Where a list comes from: 'sheet', 'company' (kept in the company list) or 'built' (the built-in list). */
  const listSrc = (k) => { if (k === 'prefix') return sheetPrefixes() ? 'sheet' : Array.isArray(pol().poleTypes) && pol().poleTypes.length ? 'company' : 'built';
    if (sheetList(k)) return 'sheet'; const P = pol(), L = P.boqLists;
    if (k === 'insp') return Array.isArray(P.form.types) && P.form.types.length ? 'company' : 'built';
    if (k === 'details') return Array.isArray(P.detailItems) && P.detailItems.length ? 'company' : 'built';
    return (L && Array.isArray(L[k]) && L[k].length) || (k === 'owner' && Array.isArray(P.poleOwners) && P.poleOwners.length) ? 'company' : 'built'; };
  /* v2.42.1: an electric pole (concrete, wood, steel) has two details only: its transformer, and a telco arm (the extra arm the electric
     cooperative puts up for telco cables; not every pole has one: the plan draws it) */
  const ELEC_DETAIL_ITEMS = ['Transformer', 'Telco arm'];
  /** beta 6.3: the arms already on a pole (any pole, also when the company sets its own list of details): the same kinds as New arm. */
  const EXIST_ARM_ITEMS = ['Extension arm 26"', 'Extension arm 44.5"', '10-pin alley arm'];
  /** beta 6.3: an arm already on the pole that holds the cable, as a telco arm does: [detail, badge, the plan's text, its name]. */
  const ARMS_ON_POLE = [[/^telco\s*arm$/i, 'TA', 'TELCO ARM', 'telco arm'], [/^extension\s*arm\s*26"?$/i, 'EA', 'EXT. ARM 26"', 'extension arm 26"'],
    [/^extension\s*arm\s*44\.5"?$/i, 'EA', 'EXT. ARM 44.5"', 'extension arm 44.5"'], [/^10-?pin\s*alley\s*arm$/i, 'AA', '10-PIN ALLEY ARM', '10-pin alley arm']];
  const armOnPole = (p) => { for (const d of (p && p.details) || []) { const t = String((d && d.item) || '').trim(), a = ARMS_ON_POLE.find(([re]) => re.test(t)); if (a) return a; } return null; };
  const hasTelcoArm = (p) => !!armOnPole(p); // (beta 6.3: a telco arm, an extension arm 26" / 44.5" or a 10-pin alley arm)
  const armName = (p) => (armOnPole(p) || [])[3] || 'telco arm';
  /** (beta 7.23, fixes) how many arms that hold the cable are on a pole (each telco arm, extension arm or 10-pin alley arm in what is on it, with its
      count: "Telco arm: 2 pcs" is two): each gets its 2 J-hooks (the owner: "add a 2pcs of J-Hook on each telco arm on top of the existing attachments
      suspension clamp"). */
  const armsOnPole = (p) => ((p && p.details) || []).reduce((t, d) => t + (ARMS_ON_POLE.some(([re]) => re.test(String((d && d.item) || '').trim())) ? Math.min(99, Math.max(1, parseInt(d.qty, 10) || 1)) : 0), 0);
  const boqOwners = () => [...new Set([...boqList('owner'), ...(S.myOwners || [])].map((x) => String(x || '').trim()).filter(Boolean))];
  /* v2.43.0: the owner lists in each user's own order. The pole owners and the coops he sets most on his poles come first, counted at
     each save on this phone (and once from the poles he made or changed before this version); the others keep their order. A coop he
     types that is not in the list is kept on this phone for his next poles (long-press it to take it off). */
  const ownUseOf = (k) => ((S.ownUse || {})[k]) || {};
  const byOwnUse = (list, k) => { seedOwnUse(); const u = ownUseOf(k); return list.map((v, i) => [v, i]).sort((a, b) => ((u[b[0]] || 0) - (u[a[0]] || 0)) || a[1] - b[1]).map(([v]) => v); };
  const ownerChoices = () => byOwnUse(boqOwners(), 'owner');
  /* v2.43.1 (beta 3.6): the admin's coops (the online sheet's Coops tab: name, region, towns). In an electric pole's record the coops of
     the pole's town come first (the city / municipality from the road pack on this phone), then the other coops of its region (from
     the pole's position), then the rest; each group in this user's own order. Every coop of the tab is offered on every phone. */
  const sheetCoops = () => (S.cloud && S.cloud.src === sheetUrl() && Array.isArray(S.cloud.coops) ? S.cloud.coops : []);
  const ROMAN_N = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13 };
  /** A region as the admin typed it (Region 11, Region XI, R11, XI, Davao Region, SOCCSKSARGEN…) → the app's code (R11), or ''. */
  function regionKey(v) {
    const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!c) return '';
    const hit = PH_REGIONS.find((r) => r.some((x) => String(x).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim() === c)); if (hit) return hit[0];
    const m = /^(?:REGION|REG|R)\s?(\d{1,2}|[IVX]{1,5})\s?([AB])?$/.exec(c) || /^(\d{1,2}|[IVX]{1,5})\s?([AB])?$/.exec(c);
    if (m) { const n = /^\d+$/.test(m[1]) ? +m[1] : ROMAN_N[m[1]]; const k = n ? `R${n}${m[2] || ''}` : ''; if (REGION_BY[k]) return k; }
    return { 'METRO MANILA': 'NCR', CORDILLERA: 'CAR', CARAGA: 'R13', SOCCSKSARGEN: 'R12', MIMAROPA: 'R4B', CALABARZON: 'R4A', BANGSAMORO: 'BARMM', ARMM: 'BARMM', 'NEGROS ISLAND': 'NIR' }[c] || '';
  }
  /** A town's name for matching: capitals, without "City of", "City" or "Municipality of", letters and digits only (Davao City = DAVAO). */
  const townKey = (v) => String(v || '').toUpperCase().replace(/\b(CITY OF|MUNICIPALITY OF|CITY)\b/g, ' ').replace(/[^A-Z0-9Ñ]+/g, '');
  const coopAreas = new Map(); // (by position, about 100 m)
  /** Where the pole being edited is: its region (from its position) and town (from the road pack on this phone, read once). */
  function coopArea() {
    if (!ed || !pinMap) return null; const c = pinMap.getCenter(); if (!c || !Number.isFinite(c.lat)) return null;
    const k = `${c.lat.toFixed(3)},${c.lng.toFixed(3)}|${Object.values(S.packs || {}).filter((p) => p.done && isRoadPack(p)).length}`, hit = coopAreas.get(k); if (hit) return hit; // (read again when a road pack comes or goes)
    const a = { region: regionAt(c.lat, c.lng), muni: '', prov: '', done: false }; coopAreas.set(k, a);
    adminFromRoadPacks([{ lat: c.lat, lon: c.lng }]).then((r) => { const h = r && r.hits && r.hits[0]; a.muni = (h && h.muni) || ''; a.prov = (h && h.prov) || ''; }).catch(() => {}) // (beta 3.8: + the province)
      .finally(() => { a.done = true; if (!ed || !sheetCoops().length) return; // the coops' order and the line, once the town is known (or not)
        const act = document.activeElement; if (act && act.closest && act.closest('#editor .boqrow')) { try { fillCoopChips(); } catch (e) { /* the editor closed */ } return; } // (typing: only the chips)
        renderBoq(); });
    return a;
  }
  /* beta 3.8: a province's name for matching (Compostela Valley is Davao de Oro, North Cotabato is Cotabato). */
  const PROV_ALIAS = { COMPOSTELAVALLEY: 'DAVAODEORO', NORTHCOTABATO: 'COTABATO', WESTERNSAMAR: 'SAMAR', DAVAODELNORTEPROVINCE: 'DAVAODELNORTE' };
  const provKey = (v) => { const k = String(v || '').toUpperCase().replace(/\b(PROVINCE OF|PROVINCE)\b/g, ' ').replace(/[^A-Z0-9Ñ]+/g, ''); return PROV_ALIAS[k] || k; };
  /** beta 3.8: the coops of the pole's town: its town (and its province where both are known, so a San Isidro of another province
      does not count; a city that is its own province, e.g. Davao City, by its name alone) and its region. */
  function coopTown(A, here) {
    const town = here && townKey(here.muni); if (!town) return [];
    const pk = here.prov && townKey(here.prov) !== town ? provKey(here.prov) : '', out = [];
    for (const c of A) (c.t || []).forEach((t, i) => {
      if (townKey(t) !== town || out.includes(c.n)) return;
      const g = regionKey((c.g && c.g[i]) || c.r); if (g && here.region && g !== here.region) return;
      const p = c.p && c.p[i] ? provKey(c.p[i]) : ''; if (pk && p && p !== pk && townKey(c.p[i]) !== town) return;
      out.push(c.n);
    });
    return out;
  }
  const coopInRegion = (c, R) => !!R && !!c && (regionKey(c.r) === R || (c.g || []).some((g) => regionKey(g) === R));
  /** 0: the coop serves the pole's town; 1: the pole's region; 2: elsewhere or not in the sheet. */
  function coopTier(n, A, here, T) {
    const c = here && A.find((x) => x.n === n); if (!c) return 2;
    if ((T || coopTown(A, here)).includes(n)) return 0;
    return coopInRegion(c, here.region) ? 1 : 2;
  }
  const coopChoices = () => {
    const A = sheetCoops(), here = A.length ? coopArea() : null; seedOwnUse(); const u = ownUseOf('ownerName'), T = here ? coopTown(A, here) : [];
    const base = [...new Set([...COOPS, ...A.map((c) => c.n), ...(S.myCoops || []), ...projPoints().filter((q) => isElecOwner((q.boq || {}).owner)).map((q) => String(((q.boq || {}).ownerName) || '').trim())].filter(Boolean))];
    return base.map((v, i) => [v, i, coopTier(v, A, here, T)]).sort((a, b) => a[2] - b[2] || ((u[b[0]] || 0) - (u[a[0]] || 0)) || a[1] - b[1]).map(([v]) => v);
  };
  /** beta 3.8: what the record offers first: the coops of the pole's town; with no town (no road pack for it), the region's; with no
      list from the sheet, as before (12, the ones this user sets most first). The rest behind More coops: the region's, then the others. */
  function coopGroups() {
    const A = sheetCoops(), all = coopChoices();
    if (!A.length) return { first: all.slice(0, 12), more: all.length > 12 ? [['Other coops', all.slice(12)]] : [], all };
    const here = coopArea(), R = here && here.region, T = here ? coopTown(A, here) : [], byN = new Map(A.map((c) => [c.n, c]));
    const reg = R ? all.filter((v) => coopInRegion(byN.get(v), R)) : [], rl = R && REGION_BY[R] ? REGION_BY[R][1] : 'The region';
    if (T.length) { const f = all.filter((v) => T.includes(v)); return { first: f, more: [[rl, reg.filter((v) => !f.includes(v))], ['Other coops', all.filter((v) => !f.includes(v) && !reg.includes(v))]].filter((g) => g[1].length), all, town: true }; }
    if (reg.length) return { first: reg, more: [['Other coops', all.filter((v) => !reg.includes(v))]].filter((g) => g[1].length), all };
    return { first: all.slice(0, 12), more: all.length > 12 ? [['Other coops', all.slice(12)]] : [], all };
  }
  /** beta 3.8: the line above the coops: the town the list is for, or the region with Get the road pack. */
  function coopPlaceText() {
    if (!sheetCoops().length) return ''; const here = coopArea(); if (!here) return '';
    const rl = here.region && REGION_BY[here.region] ? REGION_BY[here.region][1] : '';
    if (here.muni) return `${here.muni}${here.prov && townKey(here.prov) !== townKey(here.muni) ? `, ${here.prov}` : ''}`;
    if (!here.done) return rl || '';
    return `${rl || 'This area'} · no road pack for the town`;
  }
  /** beta 4.3 (MarkT): one coop offered for this pole (the only coop of its town in the list; with no road pack for the town, of its region): it is the
      pole's owner name to start with; a tap on it takes it off again, and it stays off. With more than one offered the user chooses, as before. Only for a
      pole being made, or when its owner was chosen just now: a saved pole is not changed by opening it. Decided once for an owner at a place (about
      100 m): a pole moved to another town loses the name the app set for the first one, and gets the new town's if that has one coop too. */
  function coopOnly() {
    if (!ed || !isElecOwner(ed.boq.owner) || (ed.own0 !== null && ed.own0 !== undefined && ed.own0 === ed.boq.owner)) return;
    const A = sheetCoops(), here = A.length ? coopArea() : null; if (A.length && (!here || !here.done)) return; // the town is being read: decided when it is known (the form is drawn again then)
    const c = pinMap ? pinMap.getCenter() : null, key = `${ed.boq.owner}|${c && Number.isFinite(c.lat) ? `${c.lat.toFixed(3)},${c.lng.toFixed(3)}` : ''}`; if (ed.coopKey === key) return;
    const G = coopGroups(), one = G.first.length === 1 ? G.first[0] : '';
    if (ed.coopSet && ed.boq.ownerName === ed.coopSet && ed.coopSet !== one) delete ed.boq.ownerName; // moved to another place: the name set for the first one goes
    ed.coopKey = key; ed.coopSet = '';
    if (one && !ed.boq.ownerName) { ed.boq.ownerName = one; ed.coopSet = one; setTimeout(() => { try { foldSum(); } catch (e) { /* the record closed */ } }, 0); }
  }
  const coopFirstNote = () => coopPlaceText(); // (beta 3.6's name, for the tests)
  /** beta 3.8: the coops of the Owner name row (and its town line), drawn again as the user types or opens More coops. */
  let coopMore = false, coopMoreId = null;
  function fillCoopChips() {
    const box = document.querySelector('#editor .coopchips'); if (!box || !ed) return;
    if (coopMoreId !== ed.id) { coopMore = false; coopMoreId = ed.id; }
    const ro = box.dataset.ro === '1', inp = document.querySelector('#editor .boqrow[data-k="ownerName"] input'), typed = String(inp ? inp.value : '').trim().replace(/\s+/g, ' ').toUpperCase();
    const pl = document.querySelector('#editor .coopplace'); if (pl) fillCoopPlace(pl, ro);
    box.innerHTML = ''; const G = coopGroups();
    const chip = (v) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = v; c.setAttribute('aria-pressed', String(ed.boq.ownerName === v)); c.disabled = ro;
      c.addEventListener('click', () => { if (ed.boq.ownerName === v) delete ed.boq.ownerName; else ed.boq.ownerName = v; ed.boqTouched = true; renderBoq(); foldSum(); });
      if ((S.myCoops || []).includes(v) && !ro) { c.dataset.kept = '1'; c.title = `Added on this ${DEV}: long-press to take it off the list`; // v2.43.0
        c.addEventListener('contextmenu', async (e) => { e.preventDefault(); if (!await ask('Take it off the list?', `“${v}” goes off this ${DEV}'s list of coops. Poles that have it keep it.`, [{ label: 'Cancel', value: false }, { label: 'Take it off', value: true, primary: true }])) return;
          S.myCoops = (S.myCoops || []).filter((x) => x !== v); const U = { ...ownUseOf('ownerName') }; delete U[v]; S.ownUse = { ...(S.ownUse || {}), ownerName: U }; persist(); renderBoq(); toast(`${v}: off the list`, 1500); }); }
      return c; };
    if (typed && !G.all.includes(typed)) { G.all.filter((v) => v.includes(typed)).slice(0, 12).forEach((v) => box.appendChild(chip(v))); return; } // typing: any coop that matches
    const first = G.first.slice(); if (ed.boq.ownerName && !first.includes(ed.boq.ownerName) && !coopMore) first.push(ed.boq.ownerName);
    first.forEach((v) => box.appendChild(chip(v)));
    if (G.more.length) {
      const m = document.createElement('button'); m.type = 'button'; m.className = 'chip small coopmore'; m.setAttribute('aria-expanded', String(coopMore)); m.textContent = coopMore ? 'Fewer' : 'More coops';
      m.addEventListener('click', () => { coopMore = !coopMore; fillCoopChips(); }); box.appendChild(m);
      if (coopMore) G.more.forEach(([lbl, L]) => { const h = document.createElement('span'); h.className = 'coopgrp'; h.textContent = lbl; box.appendChild(h); L.forEach((v) => box.appendChild(chip(v))); });
    }
  }
  function fillCoopPlace(pl, ro) {
    const t = coopPlaceText(); pl.innerHTML = ''; pl.hidden = !t; if (!t) return;
    const ln = document.createElement('span'); ln.className = 'coopline'; ln.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>';
    ln.append(t); if (ed && ed.coopSet && ed.boq.ownerName === ed.coopSet) ln.append(' · the only coop listed here: set for you'); pl.appendChild(ln); // (beta 4.3)
    const here = coopArea();
    if (!ro && here && here.done && !here.muni && here.region) { const pk = packFor(here.region, 'road'); if (pk) pl.appendChild(packGetBtn(pk, 'Get the road pack')); }
  }
  const keepCoop = (c) => { if (c && !COOPS.includes(c) && !(S.myCoops || []).includes(c)) { S.myCoops = (S.myCoops || []).concat(c).slice(-30); return true; } return false; };
  function noteOwnUse(was, now, id) { // after a save on this phone: what this user set on the pole counts once; a new coop name is kept
    seedOwnUse(id); // (first, without this pole: it is counted here)
    const W = was || {}, N = now || {}, U = { owner: { ...ownUseOf('owner') }, ownerName: { ...ownUseOf('ownerName') } }; let ch = false;
    for (const k of ['owner', 'ownerName']) { const v = String(N[k] || '').trim(); if (v && v !== String(W[k] || '').trim()) { U[k][v] = (U[k][v] || 0) + 1; ch = true; } }
    if (isElecOwner(N.owner) && keepCoop(String(N.ownerName || '').trim())) ch = true;
    if (ch) { S.ownUse = U; persist(); }
  }
  function seedOwnUse(skip) { // once: from the poles on this phone that this user made or last changed (called once the records are loaded)
    if (S.ownUseSeeded) return; const me = byLine(); if (!me) return;
    const U = { owner: { ...ownUseOf('owner') }, ownerName: { ...ownUseOf('ownerName') } };
    points.forEach((r) => { if (r.id === skip || elemOf(r) !== 'Pole' || !(r.updatedBy ? r.updatedBy === me : r.by === me)) return; const b = r.boq || {};
      for (const k of ['owner', 'ownerName']) { const v = String(b[k] || '').trim(); if (v) U[k][v] = (U[k][v] || 0) + 1; }
      if (isElecOwner(b.owner)) keepCoop(String(b.ownerName || '').trim()); });
    S.ownUse = U; S.ownUseSeeded = true; persist();
  }
  /** The BOQ fields of a survey element: by element and status (existing, or proposed / new); a closure in the handhole adds its size. */
  function boqKeys(el, status, closureHere, b) {
    if (el === 'Pole') return (status === 'Proposed' || status === 'New' ? ['height', 'cls', 'clamp', 'clampType'] : ['owner', 'ownerName', 'clamp', 'clampType']).concat(['arm', 'guy'], b && /pole.?to.?pole/i.test(b.guy || '') ? ['p2p'] : [], ['mloop', 'mloopM', 'ground', 'riser']); // v2.42.18: + the owner's name, the loop's length // v2.29; v2.37 + pole-to-pole target, grounding, riser
    if (el === 'NAP') return ['napType']; // v2.37
    if (el === 'ODC') return (b || {}).lcp ? ['lcp'] : []; // v2.37 (v2.41: the ODC is a cabinet, not an LCP: an LCP is recorded as a NAP of type LCP; a record that has the field keeps it)
    if (el === 'ODF') return ['odf', 'conn'];
    if (el === 'Closure') return ['clo'];
    if (el === 'Handhole' || el === 'Manhole' || el === 'Service box') return closureHere ? ['clo', 'cloSt'] : []; // v2.42.17: its closure, new or existing (manholes and service boxes too)
    return [];
  }
  /** "Owner PLDT · Clamp 8-9", "New pole 9.14m 7A · Clamp 8-9", "ODF 48F UPC", "Closure 24C New". */
  function boqText(r) {
    const b = (r && r.boq) || {}, parts = [];
    if (b.owner) parts.push(`Owner ${b.owner}${b.ownerName && b.ownerName !== b.owner ? ` (${b.ownerName})` : ''}`); // v2.42.18: + its name
    if (b.height || b.cls) parts.push(`New pole ${[b.height, b.cls].filter(Boolean).join(' ')}`);
    if (b.clamp || b.clampType) parts.push(`Clamp ${[b.clampType, b.clamp].filter(Boolean).join(' ')}`); // v2.39: its type too
    if (b.odf || b.conn) parts.push(`ODF ${[b.odf, b.conn].filter(Boolean).join(' ')}`);
    if (b.clo || b.cloSt) parts.push(`Closure ${[b.clo, b.cloSt].filter(Boolean).join(' ')}`);
    if (b.arm) parts.push(`Arm ${b.arm}`); if (b.guy) parts.push(`Guying ${b.guy}`); if (loopYes(b)) parts.push(`MLoop${+b.mloopM > 0 ? ` ${b.mloopM} m` : ''}`); else if (b.mloop === 'No') parts.push('No loop'); // v2.29 (v2.42.16: an As-Built answers No loop)
    if (b.p2p) { const t = points.find((x) => x.id === b.p2p); parts.push(`Pole-to-pole guy to ${t ? t.poleId || '(no ID)' : '(deleted pole)'}`); } if (groundYes(b)) parts.push('Grounding'); else if (b.ground === 'No') parts.push('No grounding'); if (b.riser) parts.push(postOf(r) ? `Riser on an entrance post (${postOf(r) === 'pipe' ? 'G.I. pipe' : 'built-in conduits'})` : 'Riser'); /* ((beta 7.22, entrance post)) */ if (b.napType) parts.push([b.napType, b.napSz, b.napSt].filter(Boolean).join(' ')); if (b.nap2Type) parts.push([b.nap2Type, b.nap2Sz, b.nap2St].filter(Boolean).join(' ')); if (b.lcp) parts.push(b.lcp); // v2.37 (v2.41: a dummy NAP's size, New / Existing)
    return parts.join(' · ');
  }
  /** Only the fields that apply to the element as saved. */
  function boqPick(b, keys) { const o = {}; keys.forEach((k) => { if (b && b[k]) o[k] = String(b[k]).slice(0, k === 'guy' ? 120 : 40); }); return o; }
  const PP_RE = /^PP-(\d+)$/; // proposed poles: the app numbers them, as there is no painted ID yet
  /** The photo that stands for a record (list, KMZ icon): its element photo, or the first defect photo (v2.13 records have none). */
  const coverPid = (r) => { const p = photosOf(r)[0]; if (p) return p.pid; const d = (r.defs || []).find((x) => x.verifyPid || x.afterPid || x.pid); return d ? d.verifyPid || d.afterPid || d.pid : null; };
  /** (beta 7.78) The photos of its NAPs' power meter tests (record.opm[slot].ph: { port: the photo's id }): kept, sent and deleted with the record as its others are; on no plan, list or photo report. */
  const opmPids = (r) => (r && r.opm && typeof r.opm === 'object' ? Object.values(r.opm).flatMap((h) => (h && h.ph && typeof h.ph === 'object' ? Object.values(h.ph).filter((x) => typeof x === 'string' && x) : [])) : []);
  function allPids(r) {
    const s = photosOf(r).map((p) => p.pid);
    if (r.origPid) s.push(r.origPid); // the unmarked photo of a marked survey photo (v2.15)
    photosOf(r).forEach((p) => { if (p && p.origPid) s.push(p.origPid); }); // ((beta 7.16, Photo marks) and of each other photo marked)
    (r.defs || []).forEach((d) => { if (d.pid) s.push(d.pid); if (d.afterPid) s.push(d.afterPid); if (d.verifyPid) s.push(d.verifyPid); (d.reopened || []).forEach((q) => { if (q.pid) s.push(q.pid); (q.x || []).forEach((y) => { if (y.pid) s.push(y.pid); }); });
      ['xpids', 'xafter', 'xverify'].forEach((k) => (d[k] || []).forEach((y) => { if (y && y.pid) s.push(y.pid); })); }); // beta 3.5: the other photos of each stage
    s.push(...opmPids(r)); return s;
  }
  /** beta 3.5: a defect's photos at one stage (found, after, verify): the main one, then the others. */
  const defPh = (d, st) => { const m = st === 'after' ? d.afterPid : st === 'verify' ? d.verifyPid : d.pid, x = d[st === 'after' ? 'xafter' : st === 'verify' ? 'xverify' : 'xpids'] || [];
    return (m ? [{ pid: m, label: '' }] : []).concat(x.filter((y) => y && y.pid)); };
  /** (beta 7.66, B8.2) Whether a stored photo is shown by a record other than exceptId, or is a link's photo: then it is never changed in place. */
  const phShared = (pid, exceptId) => Object.values(S.phLinks || {}).includes(pid) || points.some((r) => r.id !== exceptId && allPids(r).includes(pid));
  /** (beta 7.66, B6.2) The task a photo of the record open comes from, as its tag says ("As-Plan"): another task's record that keeps it; '' for its own. */
  function phFromTask(pid) {
    if (!ed || !pid) return '';
    const r = points.find((q) => q.project !== ed.project && q.id !== ed.id && allPids(q).includes(pid)); if (!r) return '';
    const PF = window.GeProjFold, T = PF && PF.TASK[PF.taskKind(pmeta(r.project))]; return T ? T[1] : '';
  }
  /** (B8.5) A task's photos, each once (a link counted as the photo it shows): its records', its CEF plans' and its splicing's. */
  let phIdx = null, phIdxAt = 0;
  function phOfTask(n) {
    if (!phIdx || Date.now() - phIdxAt > 1500) { phIdx = new Map(); phIdxAt = Date.now(); for (const r of points) { let o = phIdx.get(r.project); if (!o) phIdx.set(r.project, (o = [])); o.push(...allPids(r)); } }
    const L = S.phLinks || {}, o = new Set();
    for (const pid of [...(phIdx.get(n) || []), ...(cefHooks.pids ? cefHooks.pids(n) : []), ...(splHooks.pids ? splHooks.pids(n) : [])]) o.add(L[pid] || pid);
    return o;
  }
  /** (B8.5) The photos of tasks T: each kept once (its MB), and those two or more of them use (what keeping them once saves). */
  async function phStats(T) {
    const use = new Map(); for (const n of T) for (const x of phOfTask(n)) use.set(x, (use.get(x) || 0) + 1);
    const sz = (v) => (v && v.__ab ? v.__ab.byteLength : v instanceof Blob ? v.size : 0);
    let kept = 0, keptB = 0, re = 0, reB = 0;
    for (const [pid, k] of use) { const raw = await tx('photos', 'readonly', (st) => st.get(pid)).catch(() => null); if (!raw || !(raw.clean || raw.thumb)) continue; const b = sz(raw.clean) + sz(raw.thumb); kept++; keptB += b; if (k > 1) { re++; reB += b * (k - 1); } }
    return { kept, keptB, re, reB };
  }
  /** Delete stored photos that no record (other than the excluded ones) still uses — PAT and FAT share photos. */
  async function deletePhotosIfUnused(pids, excludeIds) {
    const used = new Set();
    points.forEach((r) => { if (!excludeIds.has(r.id)) allPids(r).forEach((p) => used.add(p)); });
    for (const pid of new Set(pids)) if (!used.has(pid)) await dbDel('photos', pid);
  }
  function attachText(r) {
    const size = boqText(r) ? [`Size: ${boqText(r)}`] : []; // v2.26
    if (elemOf(r) === 'Pole') return [`MLoop: ${r.mloop ? 'Yes' : 'No'}`, `NAP: ${r.nap ? `Yes${r.napId ? ` (${r.napId})` : ' (no ID)'}${r.nap2 ? ` + ${(r.boq || {}).nap2Type || '2nd box'}${r.nap2Id ? ` (${r.nap2Id})` : ''}` : ''}` : 'No'}`, `Closure: ${r.closure ? `Yes${r.closureId ? ` (${r.closureId})` : ' (no ID)'}` : 'No'}`, ...size];
    if (elemOf(r) === 'ODF') return [`${r.odf || 'New'} ODF`, ...size];
    return size;
  }
  /** Next ID in the current project only, so numbering never carries over: CC-/WP-/SP- per pole type, FDU_ for ODFs.
      With nothing to count from, only the prefix is filled in and the number is typed or scanned. */
  function suggestId(element, type) {
    // v2.19: in PAT, cleanup and FAT the ID is optional, so no number is guessed: only the prefix is offered (saved as is, the record gets D-0001…)
    if (ed && ed.acc) return !element || element === 'Pole' ? `${typePrefix(type) || typePrefix(S.lastType) || 'CC'}-` : element === 'ODF' ? 'FDU_' : '';
    const recs = points.filter((p) => p.project === S.project && (!ed || p.id !== ed.id));
    if (JN[element]) return jnNextId(element, recs); // beta 6.9: PO-0001, CO-0001 (the next in the project)
    const latest = (list) => list.reduce((m, p) => (p.created > m.created ? p : m));
    if ((!element || element === 'Pole') && ed && !ed.acc && ed.status === 'Proposed') {
      if (ed.noPP) return ''; // (beta 7.9, Add Pin) a pole added with Add Pin: no PP- number given (an ID typed, or the generic number at Save)
      const n = recs.filter((p) => PP_RE.test(p.poleId || '')).reduce((m, p) => Math.max(m, +PP_RE.exec(p.poleId)[1]), 0);
      return `PP-${String(n + 1).padStart(4, '0')}`;
    }
    if (!element || element === 'Pole') {
      const pre = typePrefix(type) || typePrefix(S.lastType) || 'CC';
      return `${pre}-`; // beta 4.1: only the prefix; the number is typed or scanned, never guessed from the last pole
    }
    if (element === 'ODF') {
      const same = recs.filter((p) => elemOf(p) === 'ODF' && ODF_ID_RE.test(p.poleId || ''));
      if (!same.length) return 'FDU_';
      const n = ODF_ID_RE.exec(latest(same).poleId)[1];
      return `FDU_${String(+n + 1).padStart(n.length, '0')}`;
    }
    const pts = recs.filter((p) => elemOf(p) === element);
    if (!isAcc() && SV_ELEMENTS.includes(element)) { // survey: NAP-, CL-, HH-, ODC- and the number; a site keeps its own name
      if (element === 'Site') return ''; // v2.42.4: (MIN2463 suggested MIN2464, a made-up site ID)
      const nx = pts.length ? C.nextPoleId(latest(pts).poleId) : '';
      return nx || (SV_PREFIX[element] ? `${SV_PREFIX[element]}-` : '');
    }
    return pts.length ? C.nextPoleId(latest(pts).poleId) : '';
  }
  /* Hide (poles on no cable, at Export): while an export runs (xScope), the records left out of the exports are not in projPoints(), so
     every list, count, number, route, BOQ and drawing the export makes leaves them out. null otherwise (the map, Route, Share, Backup). */
  var xOmit = null, xOmitDraw = false;
  const projPoints = () => points.filter((p) => p.project === S.project && !(xOmit && xOmit.has(p.id))).sort((a, b) => (a.created < b.created ? -1 : 1));
  function haversine(a, b) {
    const R = 6371008.8, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`);
  /** Time, place and person for one photo, recorded at the moment it is taken. */
  const photoMeta = (gps, at) => ({ at: at || new Date().toISOString(), lat: gps ? gps.lat : null, lon: gps ? gps.lon : null,
    acc: gps && Number.isFinite(gps.acc) ? gps.acc : null, by: byLine() });
  /** "Name · Company" of the person using this phone, recorded on photos, records and punchlist items. */
  function byLine() { return S.user && S.user.name ? `${S.user.name}${S.user.company ? ' · ' + S.user.company : ''}` : (S.userName || ''); }
  /** Task category of a project: Survey, PAT or FAT. */
  const taskCat = (name) => (isAcc(name) ? (pmeta(name).stage || 'PAT') : 'Survey');
  /* (beta 7.69, navigation 7) The owner: the badge said SURVEY for an As-Plan, an As-Built, an Audit and a CEF-Plan alike. A survey task's badge says which it
     is, an As-Built's in the green the splicing page gives it; PAT, CLEANUP and FAT as they were. { t: its words, c: its classes }. */
  const SV_BADGE = { 'As-plan': 'AS-PLAN', 'As-built': 'AS-BUILT', Audit: 'AUDIT', 'CEF-plan': 'CEF-PLAN' };
  const taskBadge = (name) => { const c = taskCat(name), p = pmeta(name).purpose || 'As-plan'; return c === 'Survey' ? { t: SV_BADGE[p] || 'AS-PLAN', c: `badge cat survey${p === 'As-built' ? ' built' : ''}` } : { t: c.toUpperCase(), c: `badge cat ${c.toLowerCase()}` }; };
  /* v2.16: a completed PAT is a closed record. Nothing in it is added, changed or removed; its items are tagged as fixed in
     the defect cleanup and the FAT, where what came from the PAT keeps its ID, place and items. Only the company list's
     admin (or a phone without a company list) can reopen a completed PAT; (stage 11, small) any user can delete it, as any completed project.
     Surveys stay editable after completion. */
  const patClosed = (name) => taskCat(name) === 'PAT' && !!pmeta(name).completedAt;
  const canReopenPat = () => !S.team || isAdmin();
  /** Remember who worked on the current project (printed on the reports). */
  function notePerson() {
    if (!S.user || !S.user.name) return;
    const m = { ...pmeta() }; m.people = { ...(m.people || {}) };
    m.people[byLine()] = { name: S.user.name, company: S.user.company || '', mobile: S.user.mobile || '', email: S.user.email || '' };
    S.meta = S.meta || {}; S.meta[S.project] = m; persist();
  }
  const fmtTime = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const stamp8 = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };

