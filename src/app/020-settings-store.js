  /* ================= settings ================= */
  const DEF_CHECK = {
    'Pole': ['No pole tag / Pole ID not visible', 'Pole leaning or unstable', 'Missing or loose guy wire', 'Missing hardware (dead-end / suspension clamp)', 'Insufficient cable clearance'],
    'Cable / strand': ['Cable sagging', 'No cable tag', 'Cable damaged or exposed', 'Improper lashing / spacing', 'Excess cable not coiled'],
    'MLoop': ['MLoop missing', 'MLoop not properly coiled or secured', 'MLoop length not per design', 'No MLoop bracket'],
    'NAP': ['NAP label missing or wrong', 'NAP cover not closed / unsealed', 'NAP improperly mounted', 'Unused ports without dust cap', 'Drop entry not sealed'],
    'Closure': ['Closure label missing or wrong', 'Closure not properly sealed', 'Closure improperly mounted', 'Cable entry not sealed'],
    'ODF': ['Port labeling missing', 'Patch cords not properly routed', 'Missing dust caps', 'ODF not secured / no grounding'],
    'ODC': ['ODC label missing', 'Door or lock damaged', 'Splitter / port labeling missing', 'No grounding', 'Improper cable management'],
    'Rack': ['Rack label missing', 'Improper cable management', 'No grounding', 'Equipment not secured'],
    'Other': [],
  };
  const ELEMENTS = ['Pole', 'ODF', 'ODC', 'Rack'];
  /* Survey points (v2.13): the poles and the network elements an As-plan, As-built or Audit survey records, each its own pin
     with one photo. A POI (point of insertion) is a closure on a pole, or a handhole with a closure inside. */
  const SV_ELEMENTS = ['Pole', 'Site', 'ODC', 'ODF', 'NAP', 'Closure', 'Handhole', 'Manhole', 'Service box']; // v2.37: + manhole, service box
  const SV_PREFIX = { ODC: 'ODC', NAP: 'NAP', Closure: 'CL', Handhole: 'HH', Manhole: 'MH', 'Service box': 'SB', 'Pull-off': 'PO', 'Cross-over': 'CO' }; // (beta 6.9: + pull-off, cross-over)
  const SV_COLORS = { Pole: '#e8590c', Site: '#9c36b5', ODC: '#2b8a3e', ODF: '#1971c2', NAP: '#f08c00', Closure: '#c2255c', Handhole: '#495057', Manhole: '#5c5f66', 'Service box': '#868e96', 'Pull-off': '#c92a2a', 'Cross-over': '#c92a2a' };
  const SV_SHORT = { Site: 'SITE', ODC: 'ODC', ODF: 'ODF', NAP: 'NAP', Closure: 'CL', Handhole: 'HH', Manhole: 'MH', 'Service box': 'SB', 'Pull-off': 'PO', 'Cross-over': 'CO' };
  const ROUTE_ELS = ['Pole', 'Handhole', 'Manhole', 'Service box', 'Site', 'ODC', 'ODF', 'Pull-off', 'Cross-over']; // NAP and closure pins sit on a pole: they are not route points (beta 6.9: a pull-off or cross-over is: the cable goes through it)
  /* beta 6.9 (the owner): a pull-off (3 poles) or a cross-over (4 poles), "used if the corner has no pole thereby allowing our fiber not to
     traverse on houses or buildings": a point the cable goes through, held by an extended messenger to each of its poles (rec.att, the
     pole ids). Not a pole: no pole number, no pole clamps, no pole in the BOQ. n: its poles; word: as the plan writes it. */
  const JN = { 'Pull-off': { n: 3, pre: 'PO', word: 'PULL-OFF', name: 'pull-off', Name: 'Pull-off' }, 'Cross-over': { n: 4, pre: 'CO', word: 'CROSS-OVER', name: 'cross-over', Name: 'Cross-over' } };
  const isJn = (r) => !!r && !!JN[r.element || 'Pole'];
  /* Location integrity: the pin may move at most PIN_LIMIT_M from where the photo was taken, and in acceptance
     projects every photo must be live (in-app camera, fresh GPS) and taken within PIN_LIMIT_M of the element. */
  const PIN_LIMIT_M = 1000, MAX_PHOTO_AGE_MS = 2 * 60000, STORE_MAX_PX = 2048; // photos are kept at 2048 px; exports may shrink copies
  /* Pole types are fixed; each has its Pole ID prefix (CC-0001). ODF IDs are FDU_<number>. */
  /* Pole types and their ID prefixes: built in, added by the admin (policy, for every phone) or by the user (this phone). */
  const BUILTIN_TYPES = [{ n: 'Concrete', p: 'CC' }, { n: 'Wood', p: 'WP' }, { n: 'Steel', p: 'SP' }, { n: 'Globe', p: 'GT' }, { n: 'Bayantel', p: 'BT' }];
  const PAD4 = ['CC', 'WP', 'SP']; // survey numbering: CC-0001; owner tags (GT-, BT-, PLDT- …) keep the number as painted
  const ODF_ID_RE = /^FDU_(\d+)$/;
  function poleTypes() {
    const out = [], seenP = new Set(), seenN = new Set();
    const pl = sheetPrefixes() || ((typeof pol === 'function' && S && S.team && S.team.pol && Array.isArray(S.team.pol.poleTypes)) ? S.team.pol.poleTypes : []); // ((beta 7.59, lists) the online sheet's Lists tab first)
    for (const t of BUILTIN_TYPES.concat(pl, (S && S.myTypes) || [])) {
      const p = String(t.p || '').toUpperCase(), n = String(t.n || p).trim().slice(0, 30);
      if (!/^[A-Z]{2,6}$/.test(p) || p === 'FDU' || seenP.has(p) || seenN.has(n.toLowerCase())) continue;
      seenP.add(p); seenN.add(n.toLowerCase()); out.push({ n, p, own: !BUILTIN_TYPES.some((b) => b.p === p) && !pl.some((x) => String(x.p).toUpperCase() === p) });
    }
    return out;
  }
  const typeNames = () => poleTypes().map((t) => t.n);
  /** v2.27: a proposed pole (As-Plan) is always a Globe pole (GT); a new pole in the As-Built starts as one. */
  const globeType = () => (poleTypes().find((t) => t.p === 'GT') || { n: 'Globe' }).n;
  const typePrefix = (name) => { const t = poleTypes().find((x) => x.n === name); return t ? t.p : ''; };
  const prefixType = (pre) => { const t = poleTypes().find((x) => x.p === pre); return t ? t.n : ''; };
  /* ((beta 7.57, the Dec 14 scan, C5) a custom pole type (Settings › Pole types, or the company's) is known on the phones that have it only: on another phone
     its poles had no prefix, so their marks, owner and plan rows differed. A pole of such a type keeps its prefix (typeP) when it is saved, and a project's
     custom types go with it (pmeta().poleTypes: [{ n, p }], one of DRW_PRJ, kept up to date by typesKeep when it is packed). recPre: a record's prefix:
     its own, else the project's list, else this phone's types (as before). */
  const typeOwnPre = (name) => (!name || BUILTIN_TYPES.some((b) => b.n === name) ? '' : typePrefix(name));
  function recTypeP(r, was) { if (!r) return r; const keep = was && was.typeP && was.poleType === r.poleType ? was.typeP : '', t = (r.element || 'Pole') === 'Pole' ? keep || typeOwnPre(r.poleType) : ''; if (t) r.typeP = t; else delete r.typeP; return r; }
  const recPre = (p) => { if (!p) return ''; if (p.typeP) return String(p.typeP); const L = p.poleType && S.meta && S.meta[p.project] && Array.isArray(S.meta[p.project].poleTypes) ? S.meta[p.project].poleTypes : null, x = L ? L.find((y) => y && y.n === p.poleType) : null; return x && x.p ? String(x.p) : typePrefix(p.poleType); };
  const prefixAlt = () => poleTypes().map((t) => t.p).sort((a, b) => b.length - a.length).join('|');
  const poleIdRe = () => new RegExp(`^(${prefixAlt()})-(\\d+)$`);
  const polePartRe = () => new RegExp(`^(${prefixAlt()})-?(\\d*)$`);
  /** v2.18: a pole number with one or two characters that could not be read, written X (CC-04X0652). */
  const poleIdXRe = () => new RegExp(`^(${prefixAlt()})-(?=(?:[0-9]*X){1,2}[0-9]*$)(?=(?:X*[0-9]){3})[0-9X]+$`);
  const padNum = (pre, n, len) => (PAD4.includes(pre) ? String(n).padStart(Math.max(4, len || 0), '0') : String(n).padStart(len || 0, '0'));
  /** "PLDT PLDT pole" lines -> [{p, n}] (2–6 letter prefix, optional name). */
  function parseTypeLines(text) {
    const out = [];
    for (const line of String(text || '').split('\n')) {
      const m = /^\s*([A-Za-z]{2,6})(?![A-Za-z])[\s,:-]*(.*)$/.exec(line); if (!m) continue;
      const p = m[1].toUpperCase(); if (p === 'FDU' || out.some((t) => t.p === p)) continue;
      out.push({ p, n: (m[2] || '').trim().slice(0, 30) || p });
    }
    return out.slice(0, 20);
  }
  const typeLines = (list) => (list || []).map((t) => (t.n && t.n !== t.p ? `${t.p} ${t.n}` : t.p)).join('\n');
  function refreshTypes() { if (window.PoleCore && window.PoleCore.setPolePrefixes) window.PoleCore.setPolePrefixes(poleTypes().map((t) => t.p)); }
  /** (beta 7.59, lists) The online sheet's Lists tab, read from this company list's own sheet (kept on the phone: offline, the lists read last), or null. */
  function sheetLists() { const c = S && S.cloud, L = c && c.lists; return L && typeof L === 'object' && S.team && S.team.src && c.src === S.team.src.url ? L : null; }
  /** (beta 7.59, lists) The extra pole prefixes of the Lists tab ("PLDT PLDT pole": the prefix, 2 to 6 letters, then a name; the built-in
      ones and FDU are not read; at most 20), else null (the company list's, as before). */
  function sheetPrefixes() {
    const L = sheetLists(), a = L && Array.isArray(L.prefix) ? L.prefix : null; if (!a || !a.length) return null;
    const out = parseTypeLines(a.join('\n')).filter((t) => !BUILTIN_TYPES.some((b) => b.p === t.p)); return out.length ? out : null;
  }
  /** (beta 7.59, lists) A category name of the deficiency checklist, compared without case, spaces or punctuation, singular or plural. */
  function catNorm(t) { const x = String(t == null ? '' : t).toLowerCase().replace(/[^a-z0-9]+/g, ''); return /(ss|sh|ch|x)es$/.test(x) ? x.slice(0, -2) : /[^s]s$/.test(x) ? x.slice(0, -1) : x; }
  /** (beta 7.59, lists) The deficiency checklist: each category the Lists tab has defects for ("Deficiency: <category>") takes the
      sheet's defects; the others keep the company list's, else the built-in ones; a category only the sheet has comes after them
      (20 categories at most). */
  function defChecklist() {
    const base = pol().defects || DEF_CHECK, L = sheetLists(), D = L && L.defects && typeof L.defects === 'object' ? L.defects : null; if (!D) return base;
    const out = { ...base }, keys = Object.keys(base);
    Object.entries(D).forEach(([cat, items]) => {
      if (!Array.isArray(items) || !items.length) return;
      const k = keys.find((x) => catNorm(x) === catNorm(cat)); if (k) out[k] = items; else if (Object.keys(out).length < 20) out[cat] = items;
    });
    return out;
  }
  /** (beta 7.59, lists) Where a category of the deficiency checklist comes from: 'sheet', 'company' or 'built'. */
  function defSrc(cat) {
    const L = sheetLists(), D = L && L.defects && typeof L.defects === 'object' ? L.defects : {};
    if (Object.entries(D).some(([c, a]) => Array.isArray(a) && a.length && catNorm(c) === catNorm(cat))) return 'sheet';
    const P = S.team && S.team.pol && S.team.pol.defects;
    return P && Array.isArray(P[cat]) && JSON.stringify(P[cat]) !== JSON.stringify(DEF_CHECK[cat] || null) ? 'company' : 'built';
  }
  const CATS_FOR = { Pole: ['Pole', 'Cable / strand', 'MLoop', 'NAP', 'Closure', 'Other'], ODF: ['ODF', 'Other'], ODC: ['ODC', 'Cable / strand', 'Other'], Rack: ['Rack', 'ODF', 'Other'] };
  /** v2.21: the defect categories offered for an element: its own, then any category the admin added to the checklist (for every
      element), then Other. */
  function catsFor(el) {
    const base = CATS_FOR[el] || ['Other'], known = new Set(Object.values(CATS_FOR).flat().concat(Object.keys(DEF_CHECK)));
    const extra = Object.keys(defChecklist()).filter((k) => !known.has(k)); // ((beta 7.59, lists) the online sheet's categories too)
    return base.filter((c) => c !== 'Other').concat(extra, base.includes('Other') ? ['Other'] : []);
  }
  const PHOTO_LABELS = ['Overview', 'Pole tag', 'MLoop', 'NAP', 'Closure', 'Cable', 'ODF', 'ODC', 'Rack', 'Detail'];
  const STATUS_TEXT = { OK: 'No deficiency', Open: 'Open deficiency', Rectified: 'Rectified', Verified: 'Verified' };
  const STATUS_COLORS = { OK: '#2b8a3e', Open: '#c92a2a', Rectified: '#1971c2', Verified: '#0b7285' };
  const SEV_CODE = { Major: 'MD', Minor: 'D', Note: 'N' };
  /* Policies are set by the admin and travel inside the signed company list (S.team.pol), so every phone works to the
     same checklist, form wording, field standards and photo rule. Without a list the defaults below apply. */
  const POL_DEF = { owner: '', form: {}, defects: null, maxSpan: 200, angleDeg: 15, autoGap: 120, quality: 'strict', inspTypes: ['Physical'], poleTypes: [] };
  function pol() {
    const r = S.rules13 && S.team && S.team.src && S.rules13.src === S.team.src.url ? S.rules13.v : null, p0 = (S.team && S.team.pol) || {}, p = r ? { ...p0, ...r } : p0; // (beta 7.85, settings 4.3) the rules kept in the sheet of this list, else the signed list's, else the built-in ones
    return { ...POL_DEF, ...p, form: { ...(p.form || {}) }, defects: p.defects || DEF_CHECK, inspTypes: p.inspTypes || POL_DEF.inspTypes };
  }
  const formText = () => window.PoleForms.formText(pol().form);
  /* (beta 7.16, Permissions) the features the admin allows or blocks per user (the owner: "Per user, the admin allows or blocks features:
     e.g. which exports, the CEF plan, Drawing editing, client templates, team admin ... By default, they are only allow to do the survey
     and kmz export (includes project share and team mailbox)"): k (the key, as the list and the online sheet's tab keep it), n (its name
     on the screens and the sheet's column), d (what it covers), on (what a user not listed has), c (its letter in the list: capital =
     allowed, small = blocked). Survey is always allowed. The rest of it: "what each user may do", after the online sheet's code. */
  const PERM_F = [
    { k: 'survey', n: 'Survey', d: 'records, the map, photos, backup and restore', on: true, always: true },
    { k: 'kmz', n: 'KMZ export', d: 'the Google Earth map (KMZ, also handed on to the cleanup and the FAT), project share, the team mailbox', on: true, c: 'K' },
    { k: 'plan', n: 'Plan drawing', d: 'the plan for AutoCAD (DXF), its PDF, the One PDF, the splicing details', on: false, c: 'P' },
    { k: 'exp', n: 'Other exports', d: 'material list (BOQ), photo ZIP, photo report, route and spans, pole list (RTA), completion report, deficiency lists, punchlist, progress of the fixes, photos for training', on: false, c: 'X' },
    { k: 'cef', n: 'CEF plan', d: 'the CEF plan: its editor and its files', on: false, c: 'C' },
    { k: 'edit', n: 'Drawing editing', d: 'Edit on the Drawing (and Edit route there); View stays', on: false, c: 'E' },
    { k: 'tpl', n: 'Client templates', d: 'a client\u2019s own plan template', on: false, c: 'T', gone: true }, // ((stage 11, templates) no longer a choice: the admin makes and publishes the templates; kept so the list and the sheet's column read as before, not shown)
    { k: 'admin', n: 'Team admin', d: 'invite coworkers; the company list\u2019s Admin settings (with the admin PIN)', on: false, c: 'A' }];
  const PERM_SET = PERM_F.filter((f) => !f.always); // (the features the admin sets)
  /** (beta 7.85) A feature with a chip. Team admin gives nobody Invite any more where the sheet knows roles (its script v2.43.13): no chip, what is stored stays. */
  const permShown = (x) => !x.gone && !(x.k === 'admin' && sheetV13());
  /** A user's entry in the list ("PxK|DEMO CONTRACTOR": Plan drawing allowed, Other exports blocked, KMZ export allowed; their company):
      { f: { plan: true, exp: false, kmz: true }, c }. Anything else: nothing set. */
  function permDecode(v) {
    const m = /^([A-Za-z]{0,7})(?:\|(.{0,100}))?$/.exec(String(v == null ? '' : v)), f = {};
    if (m) for (const ch of m[1]) { const x = PERM_SET.find((y) => y.c === ch.toUpperCase()); if (x) f[x.k] = ch === x.c; }
    return { f, c: m && m[2] ? m[2] : '' };
  }
  /** The list's entry of a user: only what differs from a user not listed, then their company. '' when nothing differs. */
  function permEncode(f, c) { const s = PERM_SET.filter((x) => typeof f[x.k] === 'boolean' && f[x.k] !== x.on).map((x) => (f[x.k] ? x.c : x.c.toLowerCase())).join(''); return s ? `${s}${c ? `|${String(c).slice(0, 100)}` : ''}` : ''; }
  /** The list's permissions are well formed (else they are not used; the list itself is kept). */
  function permValid(p) {
    if (!p || typeof p !== 'object' || (p.on != null && typeof p.on !== 'boolean') || (p.at != null && !(typeof p.at === 'string' && p.at.length <= 40))) return false;
    return p.u == null || (typeof p.u === 'object' && !Array.isArray(p.u) && Object.keys(p.u).length <= 500 && Object.entries(p.u).every(([e, v]) => e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && typeof v === 'string' && /^[KPXCETAkpxceta]{0,7}(\|[^|]{0,100})?$/.test(v)));
  }
  /** Staff of the admin company add deficiencies and verify; everyone else (contractors) can only rectify. */
  /** Company names compared without case, punctuation or Inc./Corp./Co./Ltd. endings (the same rule as the sheet script). */
  function normCo(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(inc|incorporated|corp|corporation|co|company|ltd|limited|opc|llc)\b/g, ' ').replace(/\s+/g, ''); }
  /** One sheet cell may name several vendors: "NOKIA , HUAXIN". */
  const coList = (v) => String(v || '').split(/\s*(?:[,;/&+\n]|\band\b)\s*/i).map(normCo).filter(Boolean);
  /** Staff of the list's admin company (chosen with the admin PIN). Names compare as in normCo, the same as the PIN check. */
  /** Admin users: when the admin lists their emails, only those people may use the admin company (and its PIN). */
  /** v2.28: the jobs of an admin user (Admin users tab of the sheet, or the email line in Administration): which completed
      tasks they approve on site. acc = PAT, defect cleanup and FAT; the survey purposes by name. */
  function jobKeys(text) {
    const t = String(text || '').toUpperCase(), k = new Set();
    if (/ALL|ADMIN/.test(t)) ['acc', 'As-plan', 'Audit', 'As-built'].forEach((x) => k.add(x));
    if (/PAT|FAT|INSPECT|CLEAN|ACCEPT/.test(t)) k.add('acc');
    if (/PLAN/.test(t)) k.add('As-plan'); if (/AUDIT/.test(t)) k.add('Audit'); if (/BUILT/.test(t)) k.add('As-built');
    return [...k];
  }
  const JOB_NAME = { acc: 'PAT/FAT inspector', 'As-plan': 'As-Plan approver', Audit: 'Audit approver', 'As-built': 'As-Built approver' };
  /** v2.42.18: this phone's admin user verified by the online sheet (a code emailed from its Admin users tab), while it is on that
      sheet's row: its jobs come from there. null otherwise. */
  const sheetMeRaw = (e) => (S.adminMe && S.adminMe.e === e && S.team && S.team.src && S.adminMe.src === S.team.src.url ? S.adminMe : null);
  const sheetMe = (e) => { const m = sheetMeRaw(String(e || '').trim().toLowerCase()); return m && !m.gone ? m : null; };
  const adminUserOk = (email) => {
    const L = pol().adminUsers || [], e = String(email != null ? email : (S.user && S.user.email) || '').trim().toLowerCase(), me = sheetMeRaw(e);
    if (me && me.gone) return false; // v2.42.18: its row was deleted from the sheet's Admin users tab
    return !L.length || L.includes(e) || !!me;
  };
  const isInspector = () => { const o = pol().owner; return !o || !S.user || (normCo(S.user.company) === normCo(o) && (S.admPass || S.rules13 ? sheetV13() ? !!admPass() : adminUserOk() : adminUserOk())); }; // ((beta 7.85) a listed email that was only typed is no admin where the sheet knows passes)
  /** Who records PAT defects and accepts fixes at FAT (v2.10): the vendor's users too, by default (the Globe representative
      signs the printed form). The admin can keep it to the admin company (Manage → Field standards). */
  const canRecord = () => pol().vendorRecords !== false || isInspector();
  const DEF = {
    project: '', projects: [], // v2.15: no default project; the user creates one before the first photo
    stamp: true, maxPx: 2048, myTypes: [],
    zone: 51, sym: 1, txt: 1.5, base: 'street', lastPoleId: '', lastType: 'Concrete', view: null, areas: [],
    meta: {}, defects: JSON.parse(JSON.stringify(DEF_CHECK)), userName: '',
    listSort: 'new', listGroup: true,
    quality: 'strict', readId: false, idOrient: 'h', maxSpan: 200, angleDeg: 15, autoGap: 120, user: null, team: null,
    exp: { maxPx: 2048, quality: 0.88, stamp: true, stampFields: ['id', 'coords', 'addr', 'utm', 'time', 'by', 'project'], naming: 'id', /* (beta 6.4: + addr, the address) */ stampOnPlan: true, /* beta 7.6 / 2.45.8: Same stamp on the plan's photos (geoOnPlan); on by default since beta 7.86 (the owner) */
      kmzBalloonPx: 800, kmzIconPx: 64, kmzRoute: true, kmzStamp: true, pdfPhotoSize: 'M', pdfAnnexA: true, pdfAnnexB: true, pdfDates: 'blank', xlsTable: true, xlsPhotos: true, kmzData: true,
      dxfPhotos: true, dxfPhotoW: 6, focPct: 10, pmiLoops: true, dxfClampType: true, dxfMarks: 'photo', dxfNoMarkBy: {}, dxfSets: ['sel'], dxfPdf: false, dxfCef: true, dxfBoqGrid: true, dxfRows: null, dxfRowSel: 0, dxfLabels: 'std', dxfRoads: true, dxfHouses: false }, /* beta 6.7 (UX step 4; critic): dxfRoads kept (Plan style › Plan file), on as before */ // v2.42.14: dxfRows (the drawings of an export); dxfMarks, dxfNoMarkBy, dxfSets: before, read once
    saveBase: 'DOCUMENTS', saveFolder: 'G-eSAA', saveByProject: true,
    sig: { design: '', project: '', head: '', cse: '', cseAuto: '' }, // v2.42.12: the names in the plan's title blocks (cseAuto: the last CSE Lead the online sheet gave)
  };
  /* beta 6.7 (UX step 3, 4; the owner: Tidy is the company standard; the RTA/JPA legend is not part of it): the company standard look of
     the plan, the one place it is set. Export › Plan drawing › Look and Plan style's card say Company standard ✓ or what differs; Use
     company standard sets these keys only. PL_NEW_ON_STD: a new install (nothing saved yet) starts on it (its Pole labels: Tidy); a phone
     that had the app keeps what it had (Standard where it never chose). false: new installs stay on Standard (DEF.exp). */
  const PL_STD = { dxfLabels: 'tidy', rtaOn: true, photoSize: 18, photoStamp: 'addr', dxfClampType: true, boxLoops: false, dxfBoqGrid: true };
  const PL_NEW_ON_STD = true;
  /* 2.45.1 / beta 6.9 (the owner: "Please add on Plan style under Cable [fiber]: Span Length allowances editable by user and default is
     10%"): the span length allowance, extra cable on each span for sag and wastage (Plan style › Cables), kept in S.exp.focPct as the
     Simple drawing's "Extra cable on each span (FOC %)" was, so a saved value carries over (never set: 10). 0 to 50 %, whole. Each span's
     allowance is in whole metres: its length as the plan writes it (whole metres) × % / 100, rounded (Math.round: 2.5 m → 3 m), each run.
     Added to the cable (FOC) lengths only: the plan's PMI and each sheet's BOQ table, the Excel BOQ's survey quantities, the Route and
     spans Excel, the CEF plan's UG cable; never to the span lengths written on the plan, nor to messenger, conduit, trench, HDD or poles.
     At 0 % every figure is as before. (The Simple drawing writes span × (1 + % / 100) along each span, as before.)
     beta 7.5 / 2.45.7 (the owner: "On the span length allowance it should also apply to the plan.. boq, pmi and plan spanning length must
     be one and the same"): the span lengths written on the plan (Standard and Tidy, its PDF) and on the Drawing screen are now each span's
     length WITH its allowance (planW: whole metres + allowM: 31 m at 10 % is written 34m), the same figure the PMI, each sheet's BOQ, the
     Excel BOQ and the Route and spans Excel count for it, so the plan's written spans add up to them. At 0 % as before. The map (the
     survey) still shows the measured length. The UG civil works (PROPOSED HDD, the trenches, MAXCELL inner duct, the conduit rows) count
     the span as written too unless ALLOW_CIVIL is false (civW: the one place it is applied). */
  const allowPct = () => { const v = S && S.exp && S.exp.focPct != null && S.exp.focPct !== '' ? +S.exp.focPct : NaN; return Number.isFinite(v) ? Math.max(0, Math.min(50, Math.round(v))) : 10; };
  const allowM = (L, pct) => Math.round((+L || 0) * (pct == null ? allowPct() : +pct || 0) / 100); // (L: whole metres, as written)
  const planW = (len, pct) => { const w = Math.round(+len || 0); return w + allowM(w, pct); }; // beta 7.5 / 2.45.7: a span's length as the plan writes it (whole metres + its allowance)
  /* beta 7.5 / 2.45.7: the owner decides whether trench / HDD / conduit lengths take the allowance. true: the UG civil rows (PROPOSED HDD,
     OPEN / SHALLOW / MICRO TRENCH, MAXCELL INNER DUCT, PROPOSED CONDUIT) count each UG span as the plan writes it, with its allowance, so the
     plan, the BOQ and the PMI show the same numbers everywhere; false: its measured length (whole metres), without the allowance. */
  const ALLOW_CIVIL = true;
  const civW = (len, pct) => (ALLOW_CIVIL ? planW(len, pct) : Math.round(+len || 0)); // (the UG civil length of a span: given to the plan as span.lenC)
  /* (beta 7.16, Span allowance) the owner: "Span length allowance: per span allowance in terms of % or meters". The project's allowance in % (as
     above) or in whole metres a span (Plan style › Cables: S.exp.focMode 'm', S.exp.focM, 0 to 50 m; never set: 3 m), and a span's own over it
     (its link's fifth field, al: { p } %, or { m } metres, 0 to 50; set in the route's span details, kept with the route: Undo, the backup and
     Share carry it as the span's cable), shown where its length is. Each span's allowance is in whole metres (allowSp): its own, else the
     project's; for each run, as before. Every figure takes each span's own (planWs, civWs: the plan's span lengths and UG civil lengths, the
     PMI, each sheet's BOQ, the Excel BOQ, the Route and spans Excel), so they agree. In % with no span of its own: every figure as before. The
     CEF plan and the Simple drawing keep the % (they have no spans of the route). */
  const allowMode = () => (S && S.exp && S.exp.focMode === 'm' ? 'm' : 'pct');
  const allowMet = () => { const v = S && S.exp && S.exp.focM != null && S.exp.focM !== '' ? +S.exp.focM : NaN; return Number.isFinite(v) ? Math.max(0, Math.min(50, Math.round(v))) : 3; };
  const alNum = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, Math.min(50, Math.round(+v))));
  /** A span's own allowance as kept ({ m } metres or { p } %), or null (none: the project's). */
  const alNorm = (a) => { if (!a || typeof a !== 'object') return null; const m = alNum(a.m), p = alNum(a.p); return m != null ? { m } : p != null ? { p } : null; };
  const alProj = () => (allowMode() === 'm' ? { m: allowMet() } : { p: allowPct() }); // (the project's: Plan style › Cables)
  const alOf = (sp) => alNorm(sp && sp.al) || alProj(); // (a span's: its own, else the project's)
  const alSay = (a) => (a.m != null ? `${a.m} m` : `${a.p} %`); // ('3 m', '10 %')
  /** A span's allowance in whole metres (each run): its own metres, or its % of its length in whole metres (allowM), else the project's. */
  const allowSp = (sp) => { const a = alOf(sp); return a.m != null ? a.m : allowM(Math.round(+(sp && sp.len) || 0), a.p); };
  const planWs = (sp) => Math.round(+(sp && sp.len) || 0) + allowSp(sp); // (its length as the plan writes it: planW with its own allowance)
  const civWs = (sp) => (ALLOW_CIVIL ? planWs(sp) : Math.round(+(sp && sp.len) || 0)); // (its UG civil length: civW with its own allowance)
  /** The allowance said for a set of spans: the project's ('10 %', '3 m a span'), and how many have their own ('; 2 spans their own'); the same words as before in % with none. */
  const alTxt = (spans) => { const a = alProj(), n = (spans || []).filter((sp) => alNorm(sp && sp.al)).length; return `${a.m != null ? `${a.m} m a span` : `${a.p} %`}${n ? `; ${n} span${n === 1 ? '' : 's'} ${n === 1 ? 'its' : 'their'} own` : ''}`; };
  /** Whether any span has an allowance: the project's (not 0) or its own (not 0). */
  const alAny = (spans) => { const a = alProj(); return (a.m != null ? a.m > 0 : a.p > 0) || (spans || []).some((sp) => { const o = alNorm(sp && sp.al); return !!o && (o.m != null ? o.m > 0 : o.p > 0); }); };
  /** In % with no span of its own (R: a route's spans): every figure and word as before. */
  const alPO = (R) => allowMode() !== 'm' && !((R && R.spans) || []).some((sp) => alNorm(sp && sp.al));
  const S_NEW =(() => { try { return !localStorage.getItem(`${STORE}.settings`); } catch (e) { return true; } })(); // beta 6.7 (UX step 4): nothing saved yet
  /* ================= (beta 7.83, the owner's gap N4) the place for cables and plans, when it is full =================
     The settings text (S: the settings and the details of every project, their cables, plans and splicing) is kept in localStorage, which holds about 5 million characters whatever the device has. What did not fit was only
     said, and gone at the next start. Now the whole text goes into the larger storage instead (packs, OVK), a moment after each change and at once when the app is hidden, with a mark of the text localStorage still has
     (base); localStorage keeps its last good text and is never emptied, so an older version opens as before. At the start (ovBoot, before anything is read or written: until then persist only remembers) a copy whose
     mark fits is taken: the app loads once more with it (handed over in window.name, as the text may be larger than any other place that is read at once), so that everything starts from it. Another mark: both were
     changed (an older version used in between): asked. The text fits again: kept in localStorage, the copy goes. */
  const SKEY = `${STORE}.settings`, OVK = '~set:over', OV_NAME = 'gesaa-over:', OV_LIM = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Safari\//.test(navigator.userAgent) && !/Chrom|Android/.test(navigator.userAgent)) ? 2621440 : 5242880; // (characters; Safari's is a guess: a save that really failed is what counts)
  const OV0 = (() => { try { const n = window.name; if (typeof n !== 'string' || !n.startsWith(OV_NAME)) return null; window.name = ''; const i = n.indexOf('|'); return { base: n.slice(OV_NAME.length, i), text: n.slice(i + 1) }; } catch (e) { return null; } })();
  const OV = { wait: true, want: false, on: false, base: '', t: null, run: null, said: 0, bad: 0, seen: 0 }, lsText = () => { try { return localStorage.getItem(SKEY) || ''; } catch (e) { return ''; } };
  let S = (() => { try { return Object.assign({}, DEF, JSON.parse((OV0 && OV0.text) || localStorage.getItem(`${STORE}.settings`) || '{}')); } catch (e) { return { ...DEF }; } })();
  if (S.pane && S.pane.gcap) delete S.pane.gcap; // (beta 7.67, the owner: "on computer setup, the default is Globe not capture") a computer opens in the Globe view; the Capture view is for as long as the app is open
  applyHand();
  let persistWarned = 0, pointsLost = false; // v2.42.4: pointsLost: the records did not load at start
  let persistHook = null; // ((beta 7.24, Drawing edits shared) drwStamp: each Drawing edit dated as it is kept)
  const SP = { on: false, panes: [], front: 'map', used: [], f: {}, project: '', skip: null, sig: '', base: {}, t: 0, busy: false, touch: 0 }; // (beta 7.82) the views shown side by side (splitOn)
  const persist = () => {
    if (SP.on) splitSoon(); // (beta 7.82) the other views follow
    if (WIN.state() === 'ask') { WIN.later(); return true; } if (!WIN.can()) return false; // ((beta 7.83, gap N3) another window is at work, or not known yet)
    if (OV.wait) { OV.want = true; return true; } // ((beta 7.83, gap N4) the start has not looked for a safety copy yet)
    if (persistHook) try { persistHook(); } catch (e) { /* (never in the way of keeping the settings) */ }
    const t = JSON.stringify(S);
    try { localStorage.setItem(SKEY, t); if (OV.on) ovOff(); else ovNear(); return true; } catch (e) { // storage full or blocked (v2.42.4: said, at most once a minute; it was silent; (beta 7.83, gap N4) kept in the larger storage)
      if (!OV.on) { OV.on = true; OV.base = ovMark(lsText()); setTimeout(() => { try { LOG.error('persist.fail', errInfo(e)); } catch (x) { /* early */ } }, 0); }
      if (!OV.t) OV.t = setTimeout(ovWrite, 400); return false; // ((beta 7.83) false: not in localStorage; persistSure: kept somewhere for sure)
    }
  };
  const ovMark = (t) => `${t.length}:${strHash(t)}`;
  /** The whole text into the larger storage, now (one write at a time; the newest text). Whether it is kept there. */
  async function ovWrite() {
    clearTimeout(OV.t); OV.t = null; while (OV.run) await OV.run; if (!OV.on) return true; if (!WIN.can()) return false; let ok = false;
    OV.run = (async () => { try { const text = JSON.stringify(S); await tx('packs', 'readwrite', (s) => s.put({ k: OVK, base: OV.base, at: new Date().toISOString(), text })); ok = true; } catch (e) { LOG.error('persist.over.fail', errInfo(e)); } })(); await OV.run; OV.run = null;
    if (ok && Date.now() - OV.said > 600000) { OV.said = Date.now(); LOG.warn('persist.over', { len: lsText().length }); toast('The place for cables and plans is full. Your work is kept in a safety copy on this device. Delete a project you no longer need: it stays 7 days in Recently deleted.', 9000); }
    if (!ok && Date.now() - OV.bad > 60000) { OV.bad = Date.now(); toast(`This ${DEV} did not keep your last changes. Keep the app open, and share this project now.`, 10000); }
    return ok;
  }
  /** Kept for sure, in localStorage or in the safety copy: before anything is taken away that it must say. */
  const persistSure = async () => persist() || (WIN.can() && OV.on && await ovWrite());
  function ovOff() { OV.on = false; clearTimeout(OV.t); OV.t = null; LOG.info('persist.over.off', {}); (async () => { while (OV.run) await OV.run; if (!OV.on) await dbDel('packs', OVK); })().catch(() => {}); }
  /** How much of localStorage is used, in %, of all its characters: 100 only when a save really did not fit. */
  function ovPct() { if (OV.on) return 100; let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } } catch (e) { return 0; } return Math.min(99, Math.round(n / OV_LIM * 100)); }
  /** From 80 % it is said, once a day (looked at 20 s apart at most). */
  function ovNear() { const day = new Date().toDateString(); if (S.ovDay === day || Date.now() - OV.seen < 20000) return; OV.seen = Date.now(); const p = ovPct(); if (p < 80) return; S.ovDay = day; persist(); setTimeout(() => toast(`Cables and plans: ${p}% of their place is used. See Settings \u203a Storage.`, 8000), 0); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && OV.on && OV.t) ovWrite(); }); window.addEventListener('pagehide', () => { if (OV.on && OV.t) ovWrite(); });
  /** At the start: a safety copy looked for, and taken. False: the app loads again with it. */
  async function ovBoot() {
    let r = null; try { r = await withTimeout(tx('packs', 'readonly', (s) => s.get(OVK)), 12000, 'slow'); } catch (e) { LOG.warn('persist.over.read', errInfo(e)); }
    if (OV0) { OV.on = true; OV.base = OV0.base; OV.want = true; }
    else if (r && typeof r.text === 'string') {
      const mark = ovMark(lsText()); let take = r.base === mark;
      if (!take && ovMark(r.text) !== mark) take = await ask('Take back your last changes?', `Your last changes (${dateOnly(r.at)}) did not fit in the place for cables and plans, and were kept apart. Since then this ${DEV}\u2019s projects were changed too, in an older version of the app. Only one of the two can stay.`, [{ label: 'Keep what is here now', value: false }, { label: 'Take the ones kept apart', value: true, primary: true }]);
      if (!take) await dbDel('packs', OVK).catch(() => {});
      else {
        LOG.info('persist.over.take', { len: r.text.length }); let n = 0; try { n = +sessionStorage.getItem('gesaa.over') || 0; sessionStorage.setItem('gesaa.over', String(Date.now())); } catch (e) { /* none */ }
        if (Date.now() - n > 20000) { try { window.name = `${OV_NAME}${mark}|${r.text}`; history.replaceState(null, '', URL0); location.reload(); return false; } catch (e) { window.name = ''; } }
        S = Object.assign({}, DEF, JSON.parse(r.text)); OV.on = true; OV.base = mark; OV.want = true; // (a browser that does not hand it over: taken here)
      }
    }
    try { if (OV0) sessionStorage.removeItem('gesaa.over'); } catch (e) { /* none */ } OV.wait = false; if (OV.want) { OV.want = false; persist(); } return true;
  }
  // v1.7: fixed pole types, strict photo check, 200 m maximum span, satellite imagery no longer kept on the phone
  delete S.types;
  if (!Array.isArray(S.myTypes)) S.myTypes = [];
  setTimeout(refreshTypes, 0);
  if (!BUILTIN_TYPES.some((t) => t.n === S.lastType) && !(S.myTypes || []).some((t) => t.n === S.lastType)) S.lastType = 'Concrete';
  if (S.quality !== 'normal') S.quality = 'strict';
  if (!S.v17) { S.v17 = 1; S.quality = 'strict'; S.maxSpan = 200; S.dropSatTiles = true; }
  S.exp = { ...DEF.exp, ...(S.exp || {}) };
  if (S_NEW && PL_NEW_ON_STD) S.exp.dxfLabels = PL_STD.dxfLabels; // beta 6.7 (UX step 4): a new install on the company standard
  if (S_NEW) S.plNotice = 1; // beta 6.7 (UX step 4): it never had Plan settings and Drawing style: no "now one screen" note
  if (!S_NEW && S.textScale == null) S.textScale = 0.9; // (B7) a new install starts at Normal (1.0); a phone updated from an earlier version keeps the Small it showed
  // beta 6.4: the Address stamp field (road, barangay, city from the road pack): on for those who had every field on (as they came); a
  // choice of one's own (some fields off) is kept as it was, Address off: it is one tap away in Settings and Export
  if (!S.v786st) { S.v786st = 1; if (!S.lookOn) S.exp.stampOnPlan = true; if (S.lookMine && S.lookMine.exp) S.lookMine.exp.stampOnPlan = true; } // (beta 7.86, the owner: "make a default turned ON") once, this phone's own; a project with its own Plan style keeps its own
  if (!S.v64addr) { const f = S.exp.stampFields; if (Array.isArray(f) && !f.includes('addr') && ['id', 'coords', 'utm', 'time', 'by', 'project'].every((k) => f.includes(k))) S.exp.stampFields = DEF.exp.stampFields.slice(); S.v64addr = 1; }
  S.sig = { ...DEF.sig, ...(S.sig && typeof S.sig === 'object' ? S.sig : {}) };
  if (S.stamp === false && !S.v20) S.exp.stamp = false;
  if (S.maxPx && !S.v20) S.exp.maxPx = S.maxPx;
  S.v20 = 1;
  if (!S.v757ref) { // ((beta 7.57, the Dec 14 scan, C12) a reference whose file name was over 120 characters: kept whole by Projects › KMZ, cut to 120 where it came with a
    // project, so the pick (its name and time) did not match on the other phone and the picked items were not on its plan. Names cut to 120 and the picks with them, once)
    const cut = (x) => String(x || '').slice(0, 120), norm = (r) => { const i = String(r || '').lastIndexOf('|'); return i < 0 ? String(r || '') : `${cut(r.slice(0, i))}${r.slice(i)}`; };
    Object.values(S.refs || {}).forEach((r) => { if (r && typeof r === 'object' && String(r.name || '').length > 120) r.name = cut(r.name); });
    Object.values(S.meta || {}).forEach((m) => { if (m && m.refPick && typeof m.refPick.ref === 'string') m.refPick = { ...m.refPick, ref: norm(m.refPick.ref) }; });
    S.v757ref = 1;
  }
  notesMoveAll(); // (beta 7.16, Fixes) the Drawing's notes out of the remarks' key (a project kept by beta 7.12 to 7.15)
  persist();

