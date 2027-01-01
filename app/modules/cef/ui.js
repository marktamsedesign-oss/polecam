/* ---------- the sketch editor ----------
   G-eSAA: made from the CEF-Plan demo's 60_ui.js (version 17) by tools/make_ui.py. The drawing engine (30_core.js, 40_iso.js, 50_export.js) is
   used as it is. What differs from the demo: the sketch is kept in the project (not in the browser), photos come from the camera of the
   app, the logos come from the app, export goes through the app's save and share, and an accepted task is view-only. */
const $ = s => document.querySelector(s);
const DW = (() => { try { return (window.GESAA_DEV || window.parent.GESAA_DEV).kind; } catch (e) { return 'phone'; } })(); // (beta 7.68) phone, tablet or computer (index.html)
const SVG = { top: $('#svgTop'), iso: $('#svgIso'), sheets: $('#svgSheets') }, panel = $('#panel');
const VB = {}, needFit = { top: true, iso: true, sheets: true };
/* ROOT is the whole plan. S is the sketch being worked on: the site itself, or the inside of one of its cabins (inId). focus: the cabinet whose rack is open. */
let ROOT = null, inId = null, focus = null, focusTurn = 0, backView = null;
let pen = false, penStart = null, penN = 0, joinSeen = null, cloHist = -1;
let penHow = 'auto';
/* (14 Nov) More than one cable. cabN: the cable that is drawn or edited now (0: the first, S.route; the others are in S.more). */
let cabN = 0;
const RT = () => { const L = cables(S); if (!(cabN >= 0 && cabN < L.length)) cabN = 0; return L[cabN]; };
const RTc = c => cables(S)[c || 0] || S.route;
const penReset = () => { penStart = null; penN = 0; penRaw = null; penRawH = []; };
function cabGo(k) { const L = cables(S); cabN = k >= 0 && k < L.length ? k : 0; penReset(); if (sel && sel.k === 'pt') sel = null; }
/* a new cable with nothing drawn yet; it takes the cable types of the one before */
function cabNew() {
  const L = cables(S), em = L.findIndex((R, k) => k > 0 && !cableDrawn(R)); if (em > 0) { cabGo(em); return RT(); }      /* one that is still empty is used first */
  if (!Array.isArray(S.more)) S.more = []; let n = S.more.length + 2, id; do { id = 'c' + n++; } while (S.more.some(q => q && q.id === id));
  const P = RT(), R = { id, ae: { pts: [], cable: P.ae.cable }, ug: { pts: [], legs: [], cable: P.ug.cable }, note: '' }; S.more.push(R); cabGo(cables(S).indexOf(R)); return R;
}
/* cables with nothing drawn are dropped (the first always stays) */
function cabTidy() { if (!Array.isArray(S.more)) return; const was = RT(); S.more = S.more.filter(q => cableDrawn(q)); if (!S.more.length) delete S.more; cabN = Math.max(0, cables(S).indexOf(was)); }
/* the cable is taken off the plan. The first one is emptied and the next one, if any, takes its place. */
function cabDel(k) {
  const L = cables(S), R = L[k]; if (!R) return; const ck = cableKey(S, k);
  if (k > 0) { S.more = S.more.filter(q => q !== R); if (!S.more.length) delete S.more; for (const key of Object.keys(S.lab)) if (ck && key.endsWith(ck)) delete S.lab[key]; }
  else if (L.length > 1) { const nx = L[1], nk = cableKey(S, 1); S.route.ae = nx.ae; S.route.ug = nx.ug; S.route.note = nx.note || ''; S.more = S.more.filter(q => q !== nx); if (!S.more.length) delete S.more;
    for (const key of Object.keys(S.lab)) { if (/^(ae|ug|note|clo|len(ae|ug)\d+(_\d+)?|loop\d+)$/.test(key)) delete S.lab[key]; }
    for (const key of Object.keys(S.lab)) if (nk && key.endsWith(nk)) { S.lab[key.slice(0, -nk.length)] = S.lab[key]; delete S.lab[key]; } }      /* its labels keep their places under the keys of the first cable */
  else { S.route.ae.pts = []; S.route.ug.pts = []; S.route.ug.legs = []; }
  cabGo(Math.min(k, cables(S).length - 1));
}
      /* beta 4.2 (19:25): how the FOC tool reads the line: 'auto' by what it runs along, 'ae' all aerial, 'ug' all underground */
const runOpt = { conduit: { st: 'E', n: 2, dia: 114.3 }, encase: { st: 'E', n: 2, dia: 114.3 }, trench: { conc: true, deep: 'open' }, ladder: { st: 'E', mount: '' } };      /* what the next conduit, trench or ladder is drawn as (2.45.1 / beta 6.9: a ladder standing, or on the wall) */
const SHALLOW_DP = 0.6;
function newRunO(kind, pts) { const r = newRun(kind, pts), o = runOpt[kind]; if (kind === 'ladder' && o && o.mount === 'wall') r.mount = 'wall'; if (!o || S.room) return r; if (o.st && kind !== 'trench') r.st = o.st; if (kind !== 'ladder' && kind !== 'trench') { r.n = o.n; r.dia = o.dia; } if (kind === 'conduit') r.w = o.dia / 1000; if (kind === 'trench') { r.conc = o.conc !== false; r.dp = o.deep === 'shallow' ? SHALLOW_DP : UGD; } return r; }
let placeT = null, palOpen = false, moreOpen = false, warnOpen = false;      /* beta 4.2: the item being placed by a tap; the tray of items; what is unfolded in the Route tab */      /* beta 4.2: one line for the whole FOC route; whether AE and UG already met (the closure is asked for once) */
let cabDraw = false, isoCab = null;      /* beta 4.2: drawing the cable inside an opened cabinet; the front of its rack on the drawing */
let S, IMG = {}, sel = null, mode = 'select', tab = 'site', view = 'top', active = 'top', draft = [], placing = null;
let runKind = 'ladder', fib = 'ae', autoAlign = true, live = null, isoT = 0;
const SNAPS = ['rpole', 'epole', 'odf', 'odc', 'hh', 'clo', 'dnap', 'sbox', 'enc', 'exit', 'port'];
let isoHits = [], isoSc = null, dragNote = '', topLabs = [], isoLabs = [];
let dump = '', dl = null, dlReady = false, busy = false, msg = null, hist = [], fut = [] /* ((beta 7.22, command line) what Undo took back, for Redo) */, lastPush = { k: '', t: 0 }, topTh = 0.3, saveNote = '', cursor = '', photoNote = '';

/* ---------- G-eSAA: the app this page runs in ----------
   HOST is the app's side of the editor (app.js, window.__cefHost). APP is what the app gave at the start: who exports (PREPARED BY), who
   accepted the task (CHECKED BY), the company and the project line of the title block, the line under the frame, and whether the plan
   can only be looked at. VIEW: why it is view-only ('' when it can be changed). SNAP: the plan as it was opened, for a view-only plan. */
const HOST = (() => { try { return window.parent !== window && window.parent.__cefHost ? window.parent.__cefHost : null; } catch (e) { return null; } })();
let APP = { by: '', checkedBy: '', org: '', link: '', footer: '', ver: 'G-eSAA', lock: false, fix: null, viewOnly: '', gps: false, canLogo: false, guide: true }, VIEW = '', SNAP = '', LAST = '', READY = false;
const VIEW_OK = ['sel', 'room-in', 'focus-in', 'back', 'go-route', 'go-tab', 'guide-off', 'export-zip', 'export-pdf', 'export-dxf', 'open-tab', 'lab-item', 'sign-edit', 'cab-go', 'to-splice'];
const DEMO_LINE = 'G-eSAA CEF-PLAN DEMO - GENERIC FRAME, NOT THE OFFICIAL TEMPLATE';
/* the sketch as the sheets take it: PREPARED BY is the person who exports, the company and the project line come from the app */
/* beta 4.2 (22:24): the three names of the title block. APP.sign: { by, chk, apr }, typed in the editor and kept by the app on this phone, for every CEF plan
   (as the names on the sheet of the As-Plan drawing). One that is left empty: PREPARED BY is the person who exports, CHECKED BY the coordinator who accepted
   the task, APPROVED BY stays blank for a signature. */
function signOf() { const g = APP.sign || {}, t = v => String(v == null ? '' : v).trim(); return { by: t(g.by) || APP.by || '', chk: t(g.chk) || APP.checkedBy || '', apr: t(g.apr) }; }
function signSave() { try { if (HOST && HOST.setSign) HOST.setSign(Object.assign({}, APP.sign)); else localStorage.setItem('cef-sign', JSON.stringify(APP.sign)); } catch (e) { } }
/* beta 7.6 / 2.45.8 (the owner: "PROJECT NAME is missing on the cover page… vs project details"): the Project Name of the app's Project details
   (APP.link) wins over the plan's own Project text, which a plan made in or copied from another project kept; with none there, the plan's own
   text as before. APP.serial: Project details' Serial Number, on the cover and in the title block when it is known (until beta 7.21).
   (beta 7.21, CEF site details) the owner (1 Dec): "under CEF, can this part of CEF plan information regarding sites be reduce to site details
   only? remove the serial number of the project since it is not related to the site... allow it do be edit also on the CEF site details if
   needed including the Project name w/ initial value from the project details." The sheets print the CEF's own site details: its Project
   name (linkOf: the project's, APP.link, until one is typed in Site details, site.own.link), its site name and ID, and its Serial / reference
   (site.serial, typed in Site details: blank unless typed). The project's serial number is no longer given to the editor nor printed. */
function appSketch(S0) { const X = Object.assign({}, S0), g = signOf(); X.site = Object.assign({}, S0.site, { by: g.by, chk: g.chk, apr: g.apr, org: APP.org || S0.site.org || '', link: linkOf(S0.site), serial: String(S0.site.serial == null ? '' : S0.site.serial).trim(), ...(APP.planKind ? { planKind: APP.planKind } : {}) }); return X; }
/* the sheets of the engine, with the app's own line under the frame instead of the demo's, and CHECKED BY filled in */
function appSheets(X, opt, sd) {      /* (beta 7.15, CEF template) sd: the project's CEF template read (CefTpl.seed): the sheets laid out for its drawing area */
  const sh = sd ? tplSheets(X, sd, opt) : buildSheets(X, opt), foot = footLine();
  for (const s of sh) {
    for (const p of s.prims) if (p.k === 'tx') { if (p.s === DEMO_LINE) p.s = foot; else if (p.s.indexOf('NOT IN THIS SET: THE VICINITY MAP') === 0) p.s = 'NOT IN THIS SET: THE VICINITY MAP.'; }
  }
  return sh;
}
const sheetsNow = () => appSheets(appSketch(ROOT));
/* (14 Nov) the DXF of the export. Kept on the phone (APP.dxf), not in the plan: det, ph: the details pages and the photo pages are in the DXF (both off to
   start with; the PDF always has every page); old: the DXF of beta 4.2, with no layout tabs. */
const dxfSet = () => { const d = APP.dxf && typeof APP.dxf === 'object' ? APP.dxf : {}; return { det: !!d.det, ph: !!d.ph, old: !!d.old }; };
const dxfSheets = X => { const d = dxfSet(); return appSheets(X, { details: d.det, photos: d.ph }); };
/* the size in pixels of every picture file that goes with the DXF: a photo as the app keeps it (that file goes into the ZIP), a logo as it is here */
async function picDims(X) {
  const D = {}; let hd = null; try { if (HOST && HOST.photoDims) hd = await HOST.photoDims(X.photos.map(p => p.id)); } catch (e) { hd = null; }
  X.photos.forEach((p, i) => { const q = hd && hd[p.id]; D[picFile(i + 1)] = q && q[0] > 0 && q[1] > 0 ? [q[0], q[1]] : [num(p.w, 0), num(p.h, 0)]; });
  for (const k in LOGO) D['logos/' + k + '_logo.png'] = [LOGO[k].w, LOGO[k].h];
  return D;
}
async function dxfText(X, tp) {      /* (beta 7.15, CEF template) tp: the project's CEF template (tplNow): the DXF on it, unless the DXF of beta 4.2 is asked for (it has no layouts) */
  const d = dxfSet();
  if (tp && !d.old) { const r = tplTry(() => tplDxf(X, tp, { details: d.det, photos: d.ph })); if (r) { const dims = await picDims(X), t = tplTry(() => CefTpl.write(r.sheets, r.sd, tp.T, { dims, fields: r.fields, logos: tplLogos() })); if (t) { TPLON.dxf = true; tplLost(); return t; } } }
  return sheetsDXF(dxfSheets(X), d.old ? { old: true } : { dims: await picDims(X) }); }
/* ---------- (beta 7.15, CEF template) the CEF plan on the project's CEF template ----------
   The owner: "dxf for asplan and cef must be based from a template dxf … By changing the template dxf, the app can now accomodate plan creation
   from different clients using its template." A project with a client's CEF template (the app's Plan style › Template) has its CEF sheets on
   that client's sheet: the DXF made on the template (50_export.js: tplSheets, CefTpl), the PDF that DXF printed by the app (dxfpdf.js, the
   As-Plan's printer). The template comes from the app when the files are made, not when the plan is opened (one can be megabytes). None: the
   app's own frame, as before. One that cannot be used: the app's frame, and the note says why (TPLX).
   (templates, company CEF template) The app hands every CEF plan a template now: the project's client template's (kind 'client'), else the
   company CEF template ('company'), else the app's generic one ('generic', modules/cef/cef-template-generic.dxf), with a note when the
   company's could not be had (tp.note). The app's own frame is left only for the DXF of the older kind (no layouts), an editor without the
   app, and a template that cannot be used. */
let TPLX = '', TPLON = { dxf: false, pdf: false }, TPLLOST = [];      /* why the template could not be used; which files of this export are on it; ((beta 7.57, CEF sheet texts, E3) the texts changed on the Sheets it has no place for) */
const tplLost = () => { const L = (CefTpl.write.last && CefTpl.write.last.lost) || []; for (const w of L) if (!TPLLOST.includes(w)) TPLLOST.push(w); };
/* (beta 7.57, part E, item E20) the pictures of this export's PDF that are not in it (a photo not on this phone, a picture or a logo that could not
   be read or converted), by their file names: said in the note and in the README (they were left out without a word) */
let PICMISS = [];
const picMiss = L => { for (const w of L || []) { const n = String(w).replace(/^.*[\\/]/, '').slice(0, 80); if (n && !PICMISS.includes(n)) PICMISS.push(n); } };
const picSaid = () => { const L = PICMISS; return L.length ? ' ' + (L.length === 1 ? 'A picture is' : L.length + ' pictures are') + ` not in the PDF (not on this ${DW}, or it could not be read): ` + L.slice(0, 4).join(', ') + (L.length > 4 ? ' and ' + (L.length - 4) + ' more' : '') + '.' : ''; };
const picReadme = t => (PICMISS.length ? t + `\r\nPICTURES NOT IN THE PDF\r\n  Not on this ${DW}, or they could not be read: ` + PICMISS.join(', ') + '.\r\n' : t);
async function ownPdf(sheets, X) { const b = await toPDF(sheets, allImg(), X); picMiss(toPDF.last && toPDF.last.missing); return b; }      /* the app's own frame */
const footLine = () => String(APP.footer || APP.ver || 'G-eSAA').replace(/[\x00-\x1F\x7F]+/g, ' ').slice(0, 220);      /* ((beta 7.57, CEF characters) its letters kept: PEÑA was "PE-A"; the PDF and the DXF print them) */
async function tplNow() {
  TPLX = ''; TPLON = { dxf: false, pdf: false }; TPLLOST = []; PICMISS = []; if (!HOST || !HOST.cefTpl) return null;
  let T = null, whose = 'The CEF template';
  try {
    const t = await HOST.cefTpl(APP.job || '');
    T = HOST.dxfLib ? await HOST.dxfLib() : null; if (!T || !T.Doc) throw new Error('the drawing library did not load');
    if (!t || typeof t.text !== 'string' || !t.text) return await tplGeneric(T, '');      /* ((templates, company CEF template) none from the app: the generic one) */
    const tp = { name: String(t.name || '').slice(0, 80), text: t.text, look: t.look && typeof t.look === 'object' ? t.look : null, vals: t.fields && typeof t.fields === 'object' ? t.fields : null, T, foot: footLine(),
      kind: ['company', 'generic'].includes(t.kind) ? t.kind : 'client', note: String(t.note || '').slice(0, 200), test: !!t.test };      /* ((templates, company CEF template) whose template it is; (stage 11, templates) test: the admin's testing template: _TEST in the files' names) */
    whose = tp.kind === 'company' ? 'The company CEF template' : tp.kind === 'client' ? 'The client\'s template' : whose;
    tp.sd = CefTpl.seed(tp.text, T, tp.look, { name: tp.name, foot: tp.foot, vals: tp.vals });      /* (read now: a template the CEF cannot be printed on is said before anything is made) */
    return tp;
  } catch (e) {
    TPLX = String((e && e.message) || e).slice(0, 160);
    if (!T || whose === 'The CEF template' && /generic/i.test(TPLX)) return null;
    try { return await tplGeneric(T, whose + ' could not be used (' + TPLX + '): on the app\'s generic CEF template.'); } catch (e2) { return null; }      /* ((templates, company CEF template) the generic one, and why) */
  }
}
/* (templates, company CEF template) the app's generic CEF template (modules/cef/cef-template-generic.dxf, beside this page), read once */
let GENERIC = null;
async function tplGeneric(T, note) {
  if (!GENERIC) { const r = await fetch('cef-template-generic.dxf', { cache: 'force-cache' }); if (!r.ok) throw new Error('the generic CEF template could not be read'); GENERIC = await r.text(); }
  const tp = { name: 'G-eSAA generic CEF template', text: GENERIC, look: null, vals: null, T, foot: footLine(), kind: 'generic', note: String(note || '').slice(0, 240) };
  tp.sd = CefTpl.seed(tp.text, T, null, { name: tp.name, foot: tp.foot, vals: null }); return tp;
}
const tplTry = f => { try { return f(); } catch (e) { TPLX = String((e && e.message) || e).slice(0, 160); return null; } };
/* the sheets on the template (a fresh reading of it each time: the DXF is made on it), and what fills its fields */
function tplDxf(X, tp, opt) { const sd = tp.sd || CefTpl.seed(tp.text, tp.T, tp.look, { name: tp.name, foot: tp.foot, vals: tp.vals }); tp.sd = null; return { sd, sheets: appSheets(X, opt, sd), fields: tb => cefFields(X, tb, { foot: tp.foot, vals: tp.vals }) }; }
/* the PDF on the template: its DXF with every page, printed by the app with the photos and logos; null when it could not be made */
async function tplPdf(X, tp) {
  if (!HOST || !HOST.cefPdf) return null; const r = tplTry(() => tplDxf(X, tp, {})); if (!r) return null;
  try {
    const dims = await picDims(X), text = CefTpl.write(r.sheets, r.sd, tp.T, { dims, fields: r.fields, logos: tplLogos() }), AI = allImg(), images = {}, nod = []; tplLost();
    for (const sh of r.sheets) if (!(sh.name === 'COVER' && r.sd.cover)) for (const im of sh.images) { const d = dims[im.file]; if (!(d && d[0] > 0 && d[1] > 0)) nod.push(im.file); }      /* ((beta 7.57, E20) a picture of no known size: the DXF has its frame and name only) */
    for (const sh of r.sheets) for (const im of sh.images) { const src = AI[im.id]; if (src) images[im.file.replace(/^.*\//, '')] = b64bytes(src); }
    for (const k in LOGO) if (LOGO[k] && LOGO[k].src) images[k + '_logo.png'] = b64bytes(LOGO[k].src);      /* (beta 7.15, CEF template kit) the logos in the template's logo boxes */
    const pdf = await HOST.cefPdf(text, { images, title: 'CEF plan ' + (X.site.name || '') + (X.site.id ? ' ' + X.site.id : '') });
    if (!pdf || !pdf.length) return null; TPLON.pdf = true; picMiss(nod); picMiss(pdf.report && pdf.report.missing); return { pdf: new Uint8Array(pdf), sheets: r.sheets };      /* ((beta 7.57, E20) and the printer's report: the pictures it had not) */      /* (the app's bytes copied into this page's own) */
  } catch (e) { TPLX = String((e && e.message) || e).slice(0, 160); return null; }
}
/* (beta 7.15, CEF template kit) the app's logos (as the ZIP has them, logos/…) for the template's logo boxes (CEF-LOGO-CLIENT, CEF-LOGO-VENDOR) */
const tplLogos = () => { const o = {}; for (const k in LOGO) if (LOGO[k] && LOGO[k].w > 0 && LOGO[k].h > 0) o[k] = { file: 'logos/' + k + '_logo.png', px: LOGO[k].w, py: LOGO[k].h }; return o; };
/* the README says the sheets are on the client's template ((templates, company CEF template) or the company's, or the app's generic one) */
const tplWhose = (tp, short) => tp.kind === 'generic' ? 'the app\'s generic CEF template' : (tp.kind === 'company' ? 'the company CEF template' : short ? 'the client\'s template' : 'the client\'s CEF template') + (tp.name ? ' ' + tp.name : '');
const tplReadme = (t, tp) => (tp ? t.replace('\r\nFILES\r\n', '\r\nTEMPLATE\r\n  The sheets are on ' + tplWhose(tp) + ': its frame and title block (filled for each sheet), its text styles, layers and symbols. The DXF is a copy of the template with a layout for each sheet.\r\n\r\nFILES\r\n').replace(' (an A3 page that shows that sheet)', ' (the template\'s sheet, showing that page)').replace('Sheet scales at A3:', 'Sheet scales on the template\'s sheet:') : t);
/* what the note says of the template, for the files of an export (kind: pdf, dxf or zip) */
function tplSaid(tp, kind) {
  if (!tp) return TPLX ? ' The CEF template could not be used (' + TPLX + '): the sheets are on the app\'s own frame.' : '';
  const want = kind === 'pdf' ? ['pdf'] : kind === 'dxf' ? ['dxf'] : ['dxf', 'pdf'], old = dxfSet().old, bad = want.filter(k => !TPLON[k] && !(k === 'dxf' && old)), nm = tp.name ? ' ' + tp.name : '';
  const note = tp.note ? ' ' + tp.note : '', olds = old && want.includes('dxf') ? ' The DXF of the older kind has no layouts: it is on the app\'s own frame.' : '';
  if (bad.length) return ' The ' + bad.map(k => k.toUpperCase()).join(' and ') + ' could not be made on ' + tplWhose(tp, true) + (TPLX ? ' (' + TPLX + ')' : '') + ': on the app\'s own frame.' + note;
  const L = TPLLOST, lost = L.length ? ' ' + (L.length === 1 ? 'A text' : L.length + ' texts') + ' you changed on the Sheets ' + (L.length === 1 ? 'has' : 'have') + ' no place on this template, so ' + (L.length === 1 ? 'it is' : 'they are') + ' as the template writes ' + (L.length === 1 ? 'it' : 'them') + ': ' + L.slice(0, 4).join(', ') + (L.length > 4 ? ' and ' + (L.length - 4) + ' more' : '') + '.' : '';      /* ((beta 7.57, CEF sheet texts, E3) never left out silently) */
  return (tp.kind === 'client' ? ' On the client\'s template' + nm + '.' : tp.kind === 'company' ? ' On the company CEF template' + nm + '.' : '') + olds + note + lost;      /* ((templates, company CEF template) the generic one: nothing to say) */
}
function dxfBox() {
  const d = dxfSet(), sw = (k, on, t, s) => '<label class="swr"><input type="checkbox" data-k="dxf.' + k + '"' + (on ? ' checked' : '') + '><span><b>' + t + '</b><small>' + s + '</small></span></label>';
  return '<h3>Pages of the DXF</h3><p class="hint" style="margin-top:0">Always in it: cover page, contents, legend, isometric and top view. The PDF has every page.</p>' + sw('det', d.det, 'Details pages', 'The inside of a cabin and the open cabinets (ODC)') + sw('ph', d.ph, 'Photo pages', 'The site photos, six to a page')
    + sw('lay', !d.old, 'A layout tab for each sheet', 'As in the As-Plan DXF: a tab for the cover page, the top view, the isometric and the others, with the photos and logos attached. Off: the DXF as before this version (no tabs, a frame with the file name where a picture goes).');
}

/* the README of the export, in the app's words */
/* (14 Nov) the README says what the DXF of this export holds: its pages, and whether it has layout tabs */
function dxfSaid(t) {
  const d = dxfSet(), out = [d.det ? '' : 'the details pages', d.ph ? '' : 'the photo pages'].filter(Boolean);
  t = t.replace(', then the details and photo pages when they were asked for at the export.', out.length ? '. ' + (out.length === 2 ? 'The details pages and the photo pages are' : out[0].charAt(0).toUpperCase() + out[0].slice(1) + ' are') + ' not in this DXF (the PDF has every page): turn them on under Check and export, Pages of the DXF.' : ', then the details pages and the photo pages.');
  if (d.old) t = t.replace(' Each sheet also has a layout tab of its own (an A3 page that shows that sheet).', ' This DXF is of the older kind, with no layout tabs (A layout tab for each sheet is turned off under Check and export).').replace('  The photos and the logos are linked pictures: keep the photos and logos folders beside the DXF, as they are in this ZIP. A picture whose file is missing shows its file name.', '  Where a picture goes, the DXF has a frame with the name of its file.');
  return t;
}
function appReadme(t) {
  t = dxfSaid(t);
  { const ng = (ROOT.photos || []).filter(p => p.from === 'gallery').length; if (ng) t = t.replace('LIMITS OF THIS DEMO', 'PHOTOS FROM THE GALLERY\r\n  ' + ng + ' of the ' + ROOT.photos.length + ' photo' + (ROOT.photos.length === 1 ? ' was' : 's were') + ` added from the gallery of the ${DW}, not taken with the camera of the app (no GPS or live check).\r\n\r\nLIMITS OF THIS DEMO`); }
  const e = HOST && HOST.exporter ? HOST.exporter() : {}, who = ['Exported by: ' + (e.name || ''), 'Mobile: ' + (e.mobile || ''), 'Email: ' + (e.email || ''), 'Company: ' + (e.company || ''), 'App: ' + (APP.ver || 'G-eSAA')].join('\r\n');
  return t.replace('CEF PLAN - EXPORT FROM THE G-eSAA CEF-PLAN DEMO', 'CEF PLAN - EXPORT FROM G-eSAA\r\n' + who).replace('Open it again in the demo from the Export tab.', 'Open it again in G-eSAA: CEF plan, Check and export, Open a saved sketch.')
    .replace('LIMITS OF THIS DEMO', (Object.keys(LOGO).length ? 'logos/  ' + Object.keys(LOGO).map(k => k + '_logo.png').join(', ') + ': the pictures of the logo boxes of the sheets.\r\n' : '') + 'exported_by.txt\r\n  Who exported these files.\r\n\r\nLIMITS').replace('  The sheet frame is generic. It is not the official CEF template.\r\n', '');
}
/* the PDF says which app made it and who exported it */
async function appPdf(bytes) { try { const d = await PDFLib.PDFDocument.load(bytes); d.setCreator(APP.ver || 'G-eSAA'); d.setProducer((APP.ver || 'G-eSAA') + ' (pdf-lib)'); if (APP.by) d.setAuthor(APP.by); if (APP.footer) d.setSubject(APP.footer); return await d.save(); } catch (e) { return bytes; } }
const b64bytes = src => { const s = atob(String(src).slice(String(src).indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
/* what comes from the project is written into the sketch: the site name, its ID and its coordinates */
/* (beta 7.40, CEF site label) the project's Site name, PLA ID and Serial Number (APP.proj: Project details, as the plan drawings' title takes them) kept with the
   plan (site.prj) for its site label, written each time the plan is opened from its project: one the project does not have is left out. Not printed on the cover
   or in the title block (beta 7.21: those print the CEF's own site details). */
function applyProj() { const p = APP.proj; if (!ROOT || !p || typeof p !== 'object') return; const t = v => String(v == null ? '' : v).trim().slice(0, 120), o = {}; for (const k of ['name', 'pla', 'ser']) if (t(p[k])) o[k] = t(p[k]); if (Object.keys(o).length) ROOT.site.prj = o; else delete ROOT.site.prj; }
function applyFixed() { const f = APP.fix;
  /* (beta 7.79, the owner's gap 34) emptied by hand in Project details (f.off): what the plan had taken from the project is let go (app.js cefTook: the same rule); one typed here stays */
  if (f && f.off && ROOT && ROOT.site) { const si = ROOT.site, own0 = siteOwn(si), prj = si.prj || {}; for (const k of ['name', 'id']) { const v = String(si[k] == null ? '' : si[k]), w = String(prj[k === 'id' ? 'pla' : k] || ''); if (f.off[k] && !own0[k] && v && (w ? w === v : APP.lock)) si[k] = ''; } }
  applyProj(); if (!f || !ROOT) return; const own = siteOwn(ROOT.site);
  if (APP.lock) for (const k of ['name', 'id']) if (own[k] && String(ROOT.site[k] == null ? '' : ROOT.site[k]) === String(f[k] == null ? '' : f[k])) delete own[k];      /* (stage 11, small) the project's again (e.g. it was renamed to it): it follows the project from now on */
  if (own.link && String(ROOT.site.link == null ? '' : ROOT.site.link) === String(APP.link == null ? '' : APP.link)) delete own.link;      /* (beta 7.21, CEF site details) the project name too, under a site pin or not */
  if (ROOT.site.own && !Object.keys(own).length) delete ROOT.site.own;
  for (const k of ['name', 'id', 'lat', 'lon']) if (f[k] != null && f[k] !== '' && (APP.lock || ROOT.site[k] == null || ROOT.site[k] === '') && !(APP.lock && own[k])) ROOT.site[k] = f[k]; if (APP.lock) ROOT.site.anchor = 'tower';
  /* (stage 36, item 129) a site pin with a SITE NAME / ID of its own (f.rec) and no ID there: the project's PLA ID the plan had taken as its site ID (not typed
     here) is let go, as the project's site name was (f.prj: the project's) */
  if (APP.lock && f.prj) for (const k of ['name', 'id']) if (!own[k] && (f[k] == null || f[k] === '') && f.prj[k] && String(ROOT.site[k] == null ? '' : ROOT.site[k]) === String(f.prj[k])) ROOT.site[k] = ''; }
/* (stage 11, small) the owner: "the CEF plan shows the site details (name and ID) for the CEF project details.. CEF details can be the same as the
   project but can also be different so allow user to edit this details and adjust the drawing details export to pdf or plan. Soon this CEF will be
   the homing details required for the splicing details." The CEF plan's own site name and ID are site.name and site.id, as always: every sheet, the
   PDF, both kinds of DXF, the KML and the file names print them. Opened from a site pin (APP.lock) they are the project's to start with and follow
   it, as before; one typed here that differs from the project's is marked in site.own ({ name: 1, id: 1 }) and kept when the plan opens again.
   Same as the project (data-a site-same) puts the project's back. The coordinates stay the site pin's. A plan never edited has no site.own. */
const siteOwn = si => (si && si.own && typeof si.own === 'object' && !Array.isArray(si.own) ? si.own : {});
/* (beta 7.21, CEF site details) the CEF's Project name: site.link, the plan's own, where Site details marks it (site.own.link: typed there and not
   the project's; under a site pin or in a CEF-Plan project alike); else, as since beta 7.6, the project's Project Name (APP.link), and with none
   there the plan's own text. A plan never edited prints the project's, as before. */
const linkOf = si => { const t = v => String(v == null ? '' : v); return siteOwn(si).link ? t(si && si.link) : t(APP.link) || t(si && si.link); };
/* the site name and ID that differ from the project's: an own one under a site pin; else one the project has (a CEF-Plan project's site details);
   (beta 7.21, CEF site details) first the project name, an own one where the project has one */
function siteDiff() { const f = APP.fix, si = ROOT && ROOT.site, own = siteOwn(si), t = v => String(v == null ? '' : v); if (!f || !si) return [];
  return (own.link && t(APP.link) !== '' && t(si.link) !== t(APP.link) ? ['link'] : []).concat(['name', 'id'].filter(k => (APP.lock ? !!own[k] : t(f[k]) !== '') && t(si[k]) !== t(f[k]))); }
/* a site name or ID typed in the form (on the plan, not inside a cabin): under a site pin, marked as the plan's own while it differs from the project's;
   (beta 7.21, CEF site details) the project name (k 'link') so in any plan opened from a project */
function siteOwnSet(k) { if (!APP.fix || S !== ROOT || (k !== 'link' && !APP.lock)) return; const f = k === 'link' ? APP.link : APP.fix[k], own = Object.assign({}, siteOwn(ROOT.site));
  if (String(ROOT.site[k] == null ? '' : ROOT.site[k]) === String(f == null ? '' : f)) delete own[k]; else own[k] = 1;
  if (Object.keys(own).length) ROOT.site.own = own; else delete ROOT.site.own; }
/* the next thing to do, for someone new to it */
function guide() {
  if (VIEW) return { t: VIEW, view: 1 };
  if (!ROOT || S.room || focus || APP.guide === false) return null;
  const R = ROOT, rg = routeGeom(R), st = [
    [!!(R.site.name && R.site.id), 'Fill in the site name and ID, the site size and the gate.', 'site', 'Site'],
    [R.els.some(e => TYPES[e.t].g === 'tower'), 'Add the tower and the equipment that is on the site now.', 'els', 'Elements'],
    [R.els.some(e => e.st === 'P') || R.runs.some(r => r.st === 'P'), 'Add what is proposed: the riser pole, the conduit or trench, the ODF.', 'els', 'Elements'],
    [rg.sum.ae > 0.05 && rg.sum.ugt > 0.05, 'Draw the two cables: AE (aerial) and UG (underground).', 'route', 'Route'],
    [R.photos.length > 0, 'Take the site photos and mark them on the plan.', 'photos', 'Photos']], i = st.findIndex(q => !q[0]);
  if (i < 0) return { n: st.length, of: st.length, done: 1, t: 'All steps done. Look at the Sheets view, then export.', tab: 'export', b: 'Export' };
  return { n: i + 1, of: st.length, t: st[i][1], tab: st[i][2], b: st[i][3] };
}
function drawGuide() {
  const el = $('#guide'), g = guide(); if (!el) return; el.hidden = !g; if (!g) return;
  el.className = 'guide' + (g.view ? ' view' : g.done ? ' done' : '');
  el.innerHTML = g.view ? '<b>View only</b><span>' + esc(g.t) + '</span>' : '<b>' + (g.done ? 'Done' : 'Step ' + g.n + ' of ' + g.of) + '</b><span>' + esc(g.t) + '</span>' + (tab === g.tab ? '' : '<button class="b s" data-a="go-tab" data-tab="' + g.tab + '">' + esc(g.b) + '</button>') + '<button class="b s ic" data-a="guide-off" aria-label="Hide these steps" title="Hide these steps">&times;</button>';
}


function norm(o) {
  const b = blank(), old = !(o.v >= 2), old3 = !(o.v >= 3), r = o.route || {}; o.site = Object.assign(b.site, o.site || {});
  if (!r.ae || !r.ug) {                        /* a sketch from before there were two fibers: its aerial legs become the AE fiber, the rest the UG fiber */
    const pts = Array.isArray(r.pts) ? r.pts : [], legs = Array.isArray(r.legs) ? r.legs : []; let k = 0; while (k < legs.length && legs[k] && legs[k].type === 'aerial') k++;
    const ug = pts.slice(k).map(p => ({ x: p.x, y: p.y })), keep = t => t === 'liquid' || t === 'wall' ? t : 'auto';
    o.route = Object.assign(b.route, { ae: { pts: k ? pts.slice(0, k + 1).map(p => ({ x: p.x, y: p.y, loop: num(p.loop, 0) })) : [], cable: r.cable || b.route.ae.cable }, ug: { pts: ug.length > 1 ? ug : [], legs: ug.length > 1 ? legs.slice(k).map(l => ({ type: keep(l && l.type) })) : [], cable: b.route.ug.cable }, aerialH: num(r.aerialH, 6), endRise: num(r.endRise, 1), note: r.note != null ? r.note : b.route.note });
  } else o.route = Object.assign(b.route, r);
  const R = o.route; R.ae = Object.assign({ pts: [], cable: b.route.ae.cable }, R.ae); R.ug = Object.assign({ pts: [], legs: [], cable: b.route.ug.cable }, R.ug);
  if (!Array.isArray(R.ae.pts)) R.ae.pts = []; if (!Array.isArray(R.ug.pts)) R.ug.pts = []; if (!Array.isArray(R.ug.legs)) R.ug.legs = [];
  while (R.ug.legs.length < Math.max(0, R.ug.pts.length - 1)) R.ug.legs.push({ type: 'auto' }); R.ug.legs.length = Math.max(0, R.ug.pts.length - 1);
  { const seen = {}, M = (Array.isArray(o.more) ? o.more : []).filter(q => q && typeof q === 'object').map((q, i) => {      /* (14 Nov) the other cables of the plan */
      const a = q.ae || {}, u = q.ug || {}, pt = p => p && isFinite(+p.x) && isFinite(+p.y); let id = typeof q.id === 'string' && /^[A-Za-z0-9_-]{1,12}$/.test(q.id) ? q.id : 'c' + (i + 2); while (seen[id]) id += 'x'; seen[id] = 1;
      const pid = p => (typeof p.id === 'string' && p.id ? { id: p.id } : {});      /* ((beta 7.57, E6) a point keeps its id) */
      const r2 = { id, ae: { pts: (Array.isArray(a.pts) ? a.pts : []).filter(pt).map(p => Object.assign({ x: +p.x, y: +p.y, loop: num(p.loop, 0) }, pid(p))), cable: typeof a.cable === 'string' && a.cable ? a.cable : b.route.ae.cable }, ug: { pts: (Array.isArray(u.pts) ? u.pts : []).filter(pt).map(p => Object.assign({ x: +p.x, y: +p.y }, pid(p))), legs: (Array.isArray(u.legs) ? u.legs : []).map(l => ({ type: l && typeof l.type === 'string' ? l.type : 'auto' })), cable: typeof u.cable === 'string' && u.cable ? u.cable : b.route.ug.cable }, note: typeof q.note === 'string' ? q.note : '' };
      while (r2.ug.legs.length < Math.max(0, r2.ug.pts.length - 1)) r2.ug.legs.push({ type: 'auto' }); r2.ug.legs.length = Math.max(0, r2.ug.pts.length - 1); return r2; });
    if (M.length) o.more = M; else delete o.more; }
  if (Array.isArray(o.ladders) && !Array.isArray(o.runs)) o.runs = o.ladders.map(l => Object.assign({ kind: 'ladder', name: '' }, l));   /* sketches saved by the first demo */
  delete o.ladders;
  for (const k of ['gates', 'els', 'runs', 'photos']) if (!Array.isArray(o[k])) o[k] = [];
  if (!o.lab || typeof o.lab !== 'object' || Array.isArray(o.lab)) o.lab = {};
  if (o.labF !== undefined && (!o.labF || typeof o.labF !== 'object' || Array.isArray(o.labF))) delete o.labF;      /* (stage 37, item 138) the format of every name of a kind */
  if (o.cloIds !== undefined) { const c = o.cloIds && typeof o.cloIds === 'object' && !Array.isArray(o.cloIds) ? o.cloIds : {}, k = {}; for (const id in c) if (typeof c[id] === 'string' && c[id].trim()) k[id] = c[id].trim().toUpperCase().slice(0, 40); if (Object.keys(k).length) o.cloIds = k; else delete o.cloIds; }      /* (beta 7.62, L4) the IDs of the closures the CEF adds on its own, by riser pole */
  o.els = o.els.filter(e => e && TYPES[e.t]); o.runs = o.runs.filter(l => l && RUNS[l.kind] && Array.isArray(l.pts) && l.pts.length > 1);
  /* depths: the earlier demos used stand-in values (0.6 m and 1.0 m). The usual depth is now 1.5 m; a depth that was typed in is kept. */
  for (const e of o.els) if (e.t === 'sbox' || e.t === 'hh') { if (e.t === 'sbox' && e.dp == null && num(e.h, 0) > 0.2) e.h = 0.1; if (e.dp == null || (old && Math.abs(num(e.dp, 0) - (e.t === 'hh' ? 1 : 0.6)) < 1e-6)) e.dp = UGD; }
  for (const l of o.runs) if (l.kind !== 'ladder' && (l.dp == null || (old && l.kind === 'trench' && Math.abs(num(l.dp, 0) - 0.6) < 1e-6))) l.dp = UGD;
  for (const e of o.els) { if (e.t === 'cabin' && e.inside && typeof e.inside === 'object' && e.inside.site) { try { e.inside = syncRoom(norm(e.inside), e); } catch (x) { delete e.inside; } } else if (e.inside !== undefined) delete e.inside; }      /* the sketch of the inside of a cabin */
  if (old3) {                                  /* saved before the OSP standard dimensions: what still has the old stand-in value gets the standard one; anything that was typed in is kept */
    const was = (x, v) => Math.abs(num(x, -1) - v) < 1e-6;
    if (was(o.route.aerialH, 6)) o.route.aerialH = STD.msg;
    for (const e of o.els) { if (isPole(e)) { if (was(e.h, 9.14)) e.h = STD.poleUp; if (was(e.w, 0.3)) { e.w = 0.27; e.d = 0.27; } } if (e.t === 'exit' && num(e.w, 0) < 0.2) { e.w = STD.exitW; e.d = STD.exitW; } }
    for (const l of o.runs) if (l.kind === 'conduit' && was(l.w, 0.11)) l.w = STD.hdpe;
  }
  if ((o.v | 0) < 4) {                         /* saved before the conduit of the hand-made plans (114.3 mm PVC): what still has the 50 mm of the earlier demo gets the new size */
    const was = (x, v) => Math.abs(num(x, -1) - v) < 1e-6;
    for (const l of o.runs) if (l.kind === 'conduit' && (was(l.w, 0.05) || was(l.w, 0.11))) l.w = STD.hdpe;
    for (const e of o.els) if (e.t === 'exit' && was(e.w, 0.3)) { e.w = STD.exitW; e.d = STD.exitW; }
  }
  for (const e of o.els) if (e.t === 'sbox' && e.ty != null && !SBOX[e.ty]) delete e.ty;
  if (o.site.own != null) { const w = {}; for (const k of ['name', 'id', 'link']) if (siteOwn(o.site)[k]) w[k] = 1; if (Object.keys(w).length) o.site.own = w; else delete o.site.own; }      /* (stage 11, small) the plan's own site name and ID ((beta 7.21, CEF site details) and project name) */
  if (o.site.serial != null && typeof o.site.serial !== 'string') { if (typeof o.site.serial === 'number') o.site.serial = String(o.site.serial); else delete o.site.serial; }      /* (beta 7.21, CEF site details) its Serial / reference: text */
  if (o.site.names && (typeof o.site.names !== 'object' || Array.isArray(o.site.names))) delete o.site.names; if (o.site.pd && (typeof o.site.pd !== 'object' || Array.isArray(o.site.pd))) delete o.site.pd; if (o.site.txt != null && o.site.txt !== 'auto' && !isFinite(+o.site.txt)) delete o.site.txt;
  seatItems(o);
  if (o.site.below !== 'flat') delete o.site.below; if (o.site.clo !== 'none' && o.site.clo !== 'yes') delete o.site.clo;
  o.site.L = clamp(num(o.site.L, 20), 2, 500); o.site.W = clamp(num(o.site.W, 16), 2, 500); for (const l of o.runs) if (isWallLad(l)) wallFit(o, l);      /* beta 7.2 / 2.45.3: a ladder on the wall, flat on it (one of beta 7.0 comes from where its brackets held it) */
  ptIds(o); try { labMigrate(o); } catch (e) { }      /* (beta 7.57, E6) every point of a cable its id; the names kept by a point's place before, by its id (once) */
  o.v = 4; o.iso = (o.iso | 0) & 3; o.sample = !!o.sample; return o;
}
/* Logos: the vendor's own and the client's. They come from the app: the vendor's is the company logo (set once, shared with the company),
   the client's is the admin's (or the file of the app). Each is made a PNG here, as the export names them .png. */
let LOGO = {};
function syncLogos() { LOGOS = {}; for (const k in LOGO) LOGOS[k] = { w: LOGO[k].w, h: LOGO[k].h }; }


const allImg = () => { const o = Object.assign({}, IMG); for (const k in LOGO) o['logo_' + k] = LOGO[k].src; return o; };
function setLogos(Lg) {
  LOGO = {}; const todo = [];
  for (const k of ['vendor', 'client']) {
    const src = Lg && Lg[k]; if (typeof src !== 'string' || !/^data:image\//.test(src)) continue;
    todo.push(new Promise(res => { const im = new Image(); im.onerror = () => res(); im.onload = () => { try { const q = Math.min(1, 800 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * q)), h = Math.max(1, Math.round(im.naturalHeight * q)), c = document.createElement('canvas'); c.width = w; c.height = h; const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h); LOGO[k] = { src: c.toDataURL('image/png'), w, h }; } catch (e) { } res(); }; im.src = src; }));
  }
  return Promise.all(todo).then(() => { syncLogos(); needFit.sheets = true; });
}

let saveT = 0;
function save() { if (VIEW || !HOST || !ROOT || !READY) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 400); }
function saveNow() { clearTimeout(saveT); saveT = 0; if (VIEW || !HOST || !ROOT || !READY) return; const s = JSON.stringify(ROOT); if (s === LAST) return; try { if (HOST.save(s) !== false) { LAST = s; navRead(); } saveNote = ''; } catch (e) { saveNote = 'none'; } }
function push(k) { const now = Date.now(); if (k && k === lastPush.k && now - lastPush.t < 1500) { lastPush.t = now; return; } hist.push(JSON.stringify(ROOT)); fut = []; if (hist.length > 80) hist.shift(); lastPush = { k: k || '', t: now }; }
/* a whole new plan: the editor goes back to the site */
function setRoot(o) { ROOT = o; S = o; inId = null; sheetCk = null; joinSeen = null; pen = false; penStart = null; penN = 0; if (focus) { focus = null; view = backView || 'top'; } needFit.top = needFit.iso = needFit.sheets = true; }
/* after the plan was put back (undo): S is found again in it */
function relink() {
  const c = inId ? ROOT.els.find(e => e.id === inId && e.t === 'cabin') : null;
  if (c && c.inside) S = c.inside; else { if (inId) needFit.top = needFit.iso = true; inId = null; S = ROOT; }
  if (focus && !ROOT.els.some(e => e.id === focus && e.t === 'odc')) { focus = null; view = backView || 'top'; needFit.top = needFit.iso = true; }
}
const cabinNow = () => inId ? ROOT.els.find(e => e.id === inId) || null : null;
const RW = () => roomWord(cabinNow()), RWc = () => { const w = RW(); return w.charAt(0).toUpperCase() + w.slice(1); };      /* (fix 47) the room that is open: a cabin or a telco room */
const small = () => !!(S.room || focus);            /* a room or one cabinet: a drawing a few metres across */
function undo() { if (VIEW || !hist.length) return; fut.push(JSON.stringify(ROOT)); if (fut.length > 80) fut.shift(); ROOT = norm(JSON.parse(hist.pop())); relink(); joinSeen = null; sel = null; draft = []; live = null; placing = null; if (mode === 'photo') mode = 'select'; lastPush = { k: '', t: 0 }; refresh(true); }
const elById = id => S.els.find(e => e.id === id), runById = id => S.runs.find(e => e.id === id), phById = id => S.photos.find(e => e.id === id);
const wide = () => window.matchMedia('(min-width: 901px)').matches;

/* ---------- views ---------- */
function fitBox(bb, pad) { return { x: bb[0] - pad, y: -bb[3] - pad, w: bb[2] - bb[0] + 2 * pad, h: bb[3] - bb[1] + 2 * pad }; }
function applyVB(n) { const v = VB[n]; if (v) SVG[n].setAttribute('viewBox', r3(v.x) + ' ' + r3(v.y) + ' ' + r3(v.w) + ' ' + r3(v.h)); }
function unit(n) { const m = SVG[n].getScreenCTM(); return m && m.a ? 1 / m.a : (VB[n] ? VB[n].w / Math.max(1, SVG[n].clientWidth) : 0.05); }
function toSvg(n, x, y) { const m = SVG[n].getScreenCTM(); if (!m) return [0, 0]; const p = new DOMPoint(x, y).matrixTransform(m.inverse()); return [p.x, p.y]; }
const shown = n => view === n || (view === 'both' && n !== 'sheets');
const GRID_R = '<defs><pattern id="gr" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="scale(.2)"><path class="g1" d="M1 0V5M2 0V5M3 0V5M4 0V5M0 1H5M0 2H5M0 3H5M0 4H5"/><path class="g5" d="M0 0V5M0 0H5"/></pattern></defs><rect x="-200" y="-200" width="400" height="400" fill="url(#gr)"/>';      /* in a room: 1 m squares, 0.2 m lines */
const GRID = '<defs><pattern id="gr" width="5" height="5" patternUnits="userSpaceOnUse"><path class="g1" d="M1 0V5M2 0V5M3 0V5M4 0V5M0 1H5M0 2H5M0 3H5M0 4H5"/><path class="g5" d="M0 0V5M0 0H5"/></pattern></defs><rect x="-1000" y="-1000" width="2000" height="2000" fill="url(#gr)"/>';
let topFix = 0, topFit = null;      /* topFit: the text size and the zoom when the sketch was last fitted */
/* while the inside of a cabin is sketched: what is outside it, and where a cable ladder or the cable arrives at its walls */
let roomCtx = null;
function ctxNow() { const c = cabinNow(); return roomCtx = S.room && c ? outsideOf(ROOT, c, 3) : null; }
const noGhost = P => P.filter(p => p.lay !== 'gh');
/* 2.45.1 / beta 6.9: the inside of a cabin as it is drawn: with no cable of its own drawn, the cable that the UG fiber of the site makes in it (porthole, ladder, ODF) */
function viaHere() { if (!S.room || !ROOT || ROOT === S) return null; const c = cabinNow(); if (!c) return null; const g = routeGeom(ROOT); for (const p of g.parts) { const w = p.via ? [p.via].concat(p.via.thru || []).find(q => q.cab === c.id) : null; if (w) return w; } return null; }      /* (beta 7.16, CEF drawing: or the way through it, to another cabin) */      /* the way the site's UG fiber comes into this cabin */
function drawS() { if (!S.room || !ROOT || ROOT === S) return S; const c = cabinNow(); if (!c || (((S.route || {}).ug || {}).pts || []).length > 1) return S; const V = viaRoute(ROOT, c); return V ? Object.assign({}, S, { route: V }) : S; }
function drawTop() {
  /* text on the sketch is sized for the screen it is on, so it stays readable on a phone */
  const lo = S.room ? 0.04 : 0.22;
  if (needFit.top || !VB.top || !topFix) { const m = Math.max(S.site.L, S.site.W), base = clamp(m / 62, lo, 1.5); topFix = clamp(10 * m * 1.35 / (SVG.top.clientWidth || 600), base, base * 2.5); }
  const t0 = performance.now();
  const r = buildTop(drawS(), { th: topFix, labels: !namesOff, dims: true, north: true, photos: !S.room, short: (SVG.top.clientWidth || 600) < 760, quick: quickDraw && topMs > 22, ctx: ctxNow(), inside: true }); if (!quickDraw) topMs = performance.now() - t0; topTh = r.th; topLabs = r.labs || []; topPics = r.pics || []; { const c = document.querySelector('#vTop .cap'); if (c) c.textContent = (S.room ? 'Floor of the ' + RW() + ' · sketch here · grey: what is outside' : 'Top view · sketch here') + (r.skipped ? ' · zoom in for ' + r.skipped + ' more name' + (r.skipped === 1 ? '' : 's') : ''); }
  const fit = needFit.top || !VB.top; if (fit) { VB.top = fitBox(primBox(noGhost(r.prims)), S.room ? 1 : 1.2); needFit.top = false; }
  SVG.top.innerHTML = (S.room ? GRID_R : GRID) + '<g id="picsT">' + picImgs(topPics) + '</g><g>' + svgPrims(r.prims) + '</g><g id="ov"></g>'; applyVB('top'); if (fit) topFit = { th: topFix, u: unit('top'), min: clamp(Math.max(S.site.L, S.site.W) / 62, lo, 1.5) * 0.7 }; drawOverlay();
}
let isoFix = null;
function drawIso() {
  /* the model takes about two thirds of the panel and the notes are kept inside the panel's shape.
     A wide panel gets the full wording, in the proportions of the printed sheet. A narrow one (phone, split view) gets short names it can show at a readable size. */
  const only = focus ? { only: focus, turn: focusTurn } : null;
  if (needFit.iso || !VB.iso || !isoFix) {
    const r0 = buildIso(drawS(), Object.assign({ labels: false }, only)), bb = primBox(r0.nctx ? r0.prims.slice(r0.nctx) : r0.prims), cw = SVG.iso.clientWidth || 700, ch = Math.max(200, (SVG.iso.clientHeight || 500) - 34), k = Math.min(cw / ((bb[2] - bb[0]) * 1.5), ch / ((bb[3] - bb[1]) * 1.3)), short = cw < 760;   /* 34 px at the top are the panel's caption */
    isoFix = { th: clamp((short ? clamp(cw / 105, 5.4, 6.8) : clamp((bb[2] - bb[0]) * k / 125, 7, 10)) / k, small() ? 0.012 : 0.1, 4), box: [cw / k * 0.96, ch / k * 0.96], short, cap: 34 / k };
  }
  /* at a fit the notes may use the room the panel has; after that they stay inside what is in view, so an edit never pushes one off the screen */
  const t0 = performance.now(), fit = needFit.iso || !VB.iso || !isoFix.rect, r = buildIso(drawS(), Object.assign({ th: isoFix.th, box: fit ? isoFix.box : null, rect: fit ? null : isoFix.rect, short: isoFix.short, quick: quickDraw && isoMs > 60, screen: 1, labels: !namesOff, ctx3: S.room ? (ctxNow() || {}).lines3 : null }, only));
  if (!quickDraw) isoMs = performance.now() - t0;
  if (fit) { const v = VB.iso = fitBox(r.nctx ? (q => { const m = Math.max(q[2] - q[0], q[3] - q[1]) * 0.22; return [q[0] - m, q[1] - m * 0.5, q[2] + m, q[3] + m * 0.5]; })(primBox(r.prims.slice(r.nctx))) : primBox(noGhost(r.prims)), isoFix.th), p = isoFix.th * 0.5; isoFix.rect = [v.x + p, -(v.y + v.h) + p, v.x + v.w - p, -v.y - p]; v.y -= isoFix.cap; v.h += isoFix.cap; needFit.iso = false; }
  isoHits = r.hits || []; isoSc = r.sc || null; isoCab = r.cab || null; if (!focus) cabDraw = false; isoLabs = r.labs || []; isoPics = r.pics || []; { const c = $('#capIso'); if (c) c.textContent = (focus ? (cabDraw ? 'Cabinet with its door open · tap where the cable turns' : 'Cabinet with its door open · drag an item up or down') : S.room ? 'Inside the ' + RW() + ' · follows the sketch · grey dashes: the ladder and cable outside' : 'Isometric · follows the sketch') + (r.skipped ? ' · zoom in for ' + r.skipped + ' more name' + (r.skipped === 1 ? '' : 's') : ''); }
  SVG.iso.innerHTML = '<g id="picsI">' + picImgs(isoPics) + '</g>' + svgPrims(r.prims) + '<g id="ovI"></g>'; applyVB('iso'); if (fit) { isoFix.th0 = isoFix.th; isoFix.u0 = unit('iso'); } drawIsoOverlay();
}
/* Labels are laid out again when the zoom changes. Zoomed in, the text keeps its size on the screen, so it is smaller against the model
   and more names find room on their items. Zoomed out again, it goes back to the size it had at the fit. */
let zoomT = 0;
function relabel() {
  clearTimeout(zoomT);
  zoomT = setTimeout(() => {
    if (shown('iso') && isoFix && isoFix.u0 && VB.iso) { const t = clamp(isoFix.th0 * unit('iso') / isoFix.u0, Math.min(isoFix.th0, small() ? isoFix.th0 * 0.45 : 0.14), isoFix.th0); if (Math.abs(Math.log(t / isoFix.th)) > 0.12) { isoFix.th = t; drawIso(); } }
    if (shown('top') && topFit && VB.top) { const t = clamp(topFit.th * unit('top') / topFit.u, Math.min(topFit.th, topFit.min), topFit.th); if (Math.abs(Math.log(t / topFix)) > 0.12) { topFix = t; drawTop(); } }
  }, 170);
}
function drawSheets() {
  const sh = sheetsNow(), gap = SPGAP; let o = ''; SHN = sh;      /* (beta 7.41, item 114: kept for picking) */
  sh.forEach((s, i) => {
    o += '<g transform="translate(0 ' + i * (SH.H + gap) + ')"><rect class="sheetbg" x="0" y="' + (-SH.H) + '" width="' + SH.W + '" height="' + SH.H + '"/>';
    { const AI = allImg(); for (const im of s.images) if (AI[im.id]) o += '<image href="' + AI[im.id] + '" x="' + r3(im.x) + '" y="' + r3(-im.y - im.h) + '" width="' + r3(im.w) + '" height="' + r3(im.h) + '" preserveAspectRatio="none"/>'; }
    o += svgPrims(s.prims) + '</g>';
  });
  if (needFit.sheets || !VB.sheets) { VB.sheets = { x: -8, y: -SH.H - 8, w: SH.W + 16, h: SH.H + 16 }; needFit.sheets = false; }
  SVG.sheets.innerHTML = o + '<g id="ovS"></g>'; applyVB('sheets'); spOverlay();
}
function tip(p) { const a = num(p.dir, 0) * D2R, r = 0.95 * topTh * 3.4; return [p.x + Math.sin(a) * r, p.y + Math.cos(a) * r]; }
/* (14 Nov 16:05) where there is none yet: "+ Gate" on the bottom side of a fenced site with no gate, "+ Door" on the front wall of a picked cabin with
   no door, and on the bottom wall of the inside of a cabin with none. A tap adds it there. */
function addSpots() {
  if (VIEW || focus || mode !== 'select' || !S || !S.site) return [];
  const o = 17 * unit('top');      /* (a gate on the fence where it would be, a little inside, clear of the length under it; a door just outside the cabin, which is small) */
  if (S.room) return S.gates.length ? [] : [{ k: 'doornew', p: [S.site.L / 2, o * 0.35], word: 'Door', ic: 'door' }];
  const out = []; if (S.site.kind === 'fenced' && !S.gates.length) out.push({ k: 'gatenew', p: [S.site.L / 2, o * 0.35], word: 'Gate', ic: 'gate' });
  const e = sel && sel.k === 'el' ? elById(sel.id) : null; if (e && e.t === 'cabin' && !cabinDoors(e).length) out.push({ k: 'doornew', id: e.id, p: faceXY(e, 'F', 0, -o), word: 'Door', ic: 'door' });
  return out;
}
function addBubble(q, u) { const w = 70 * u, h = 26 * u, x = q.p[0], y = -q.p[1]; return '<g class="ov-add"><rect x="' + r3(x - w / 2) + '" y="' + r3(y - h / 2) + '" width="' + r3(w) + '" height="' + r3(h) + '" rx="' + r3(h / 2) + '"/><path transform="translate(' + r3(x - w / 2 + 7 * u) + ' ' + r3(y - 8 * u) + ') scale(' + r3(0.8 * u) + ')" d="' + ICON[q.ic] + '"/><text x="' + r3(x + 9 * u) + '" y="' + r3(y) + '" font-size="' + r3(12.5 * u) + '" text-anchor="middle" dominant-baseline="central">+ ' + q.word + '</text></g>'; }
function addNew(q) { if (q.k === 'gatenew') action('gate-add', { dataset: { w: '4' } }); else if (q.k === 'doornew' && q.id) action('cdoor-add', { dataset: { id: q.id } }); else if (q.k === 'doornew') action('gate-add', { dataset: {} }); }
function drawOverlay() {
  const g = SVG.top.querySelector('#ov'); if (!g) return;
  const u = unit('top'), r = 6.5 * u, L = S.site.L, W = S.site.W, fs = r3(13 * u); let o = '';
  const pts = P => P.map(p => r3(p[0]) + ',' + r3(-p[1])).join(' '), hd = (p, c) => '<circle class="ov-h' + (c || '') + '" cx="' + r3(p[0]) + '" cy="' + r3(-p[1]) + '" r="' + r3(r) + '"/>';
  if (sel && sel.k === 'el') {
    const e = elById(sel.id);
    if (e) {
      const P = elPoly(e), b = polyBox(P); o += '<polygon class="ov-sel" points="' + pts(P) + '"/>';
      const sh = !selHid();      /* (15 Nov) a hidden item that is picked: its outline, without handles */
      if (e.t === 'pad' && !S.room && sh) for (const K of padSteps(e)) o += hd(stairAt(e, K), ' dr');      /* beta 4.2 */
      if (pipePole() === e) { const ph = pipeHandle(e), pu = pipeDir(e), po = poleR(e, 0) + GIR, pd = pedOf(e), pc = pd ? pedAt(e, pu).c : [e.x + pu[0] * po, e.y + pu[1] * po]; o += '<path class="ov-g" d="M' + r3(pc[0]) + ' ' + r3(-pc[1]) + 'L' + r3(ph[0]) + ' ' + r3(-ph[1]) + '"/><circle class="ov-sel" cx="' + r3(pc[0]) + '" cy="' + r3(-pc[1]) + '" r="' + r3(Math.max(pd ? Math.hypot(PED.w, PED.d) / 2 + 0.03 : GIR * 1.6, 3 * u)) + '"/>' + hd(ph, ' dr'); }      /* (14 Nov) its G.I. pipe: drag the handle round the pole (fix 47: or its pedestal box, the ring on the box) */
      if (e.t === 'cabin' && !S.room && sh) { for (const q of cabinPorts(e)) o += hd(q.at, ' b'); for (const q of cabinDoors(e)) o += hd(doorAt(e, q), ' dr'); for (const q of cabinAcs(e)) o += hd(q.at, ' ac'); }          /* its porthole, doors and aircon units slide along the walls by these handles */
      if (b[0] > 0.05 && b[0] < L && e.y > 0 && e.y < W) o += '<path class="ov-g" d="M0 ' + r3(-e.y) + 'H' + r3(b[0]) + '"/><text class="ov-t" x="' + r3(b[0] / 2) + '" y="' + r3(-e.y - 4 * u) + '" font-size="' + fs + '" text-anchor="middle">' + f2(b[0]) + '</text>';
      if (b[1] > 0.05 && b[1] < W && e.x > 0 && e.x < L) o += '<path class="ov-g" d="M' + r3(e.x) + ' 0V' + r3(-b[1]) + '"/><text class="ov-t" x="' + r3(e.x + 5 * u) + '" y="' + r3(-b[1] / 2) + '" font-size="' + fs + '">' + f2(b[1]) + '</text>';
    }
  }
  { const c = !focus && mode === 'select' ? entryCab() : null; if (c) { const p = cabPort(S, c, routeGeom(S)).p; o += '<circle class="ov-h p" cx="' + r3(p[0]) + '" cy="' + r3(-p[1]) + '" r="' + r3(Math.min(r, entryR(c) * 0.8)) + '"/>'; } }      /* (19:25) where the cable goes into the picked cabinet */
  if (sel && sel.k === 'run') { const l = runById(sel.id); if (l) { o += '<polyline class="ov-g" points="' + pts(l.pts) + '"/>'; if (!l.hid) for (const p of l.pts) o += hd(p, ' g'); } }
  { const L = cefPicks(); if (L.length > 1) for (const k of L) { const c = cmdOf(k); if (!c.o || (sel && k === sel.k + ':' + sel.id)) continue; o += c.t === 'run' ? '<polyline class="ov-g w" points="' + pts(c.o.pts) + '"/>' : '<polygon class="ov-sel" points="' + pts(elPoly(c.o)) + '"/>'; } }      /* (stage 32, item 91) the others picked with it */
  if (!S.room && !focus && S.site.kind === 'fenced' && mode === 'select') S.gates.forEach((q, i) => { const hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0) / 2; o += hd(hz ? [c, q.side === 'S' ? 0 : W] : [q.side === 'W' ? 0 : L, c], sel && sel.k === 'gate' && sel.i === i ? ' on' : ' dr'); });      /* beta 4.1: the handle of each gate */
  if (S.room && !focus && (!sel || sel.k === 'rdoor') && mode !== 'run' && mode !== 'route') S.gates.forEach(q => { const hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0.9) / 2; o += hd(hz ? [c, q.side === 'S' ? 0 : S.site.W] : [q.side === 'W' ? 0 : S.site.L, c], ' dr'); });      /* the doors of the room, by their handles */
  if (!S.room && (mode === 'run' || mode === 'route')) for (const e of S.els) if (e.t === 'cabin') for (const q of cabinPorts(e)) o += '<circle class="ov-d" cx="' + r3(q.at[0]) + '" cy="' + r3(-q.at[1]) + '" r="' + r3(1.7 * r) + '"/>';      /* where a ladder or the cable goes into a cabin */
  if (mode === 'run' && draft.length) { o += '<polyline class="ov-d" points="' + pts(draft) + '"/>'; for (const p of draft) o += hd(p, ' g'); }
  if (tab === 'route' || mode === 'route' || (sel && sel.k === 'pt')) { RT(); const CB = cables(S); CB.forEach((R0, c) => { for (const f of ['ae', 'ug']) R0[f].pts.forEach((p, i) => { const up = f === 'ae' ? -8 : 17; o += hd([p.x, p.y], sel && sel.k === 'pt' && sel.f === f && sel.i === i && (sel.c || 0) === c ? ' on' : c === cabN ? '' : ' g') + '<text class="ov-n" x="' + r3(p.x + 9 * u) + '" y="' + r3(-p.y + up * u) + '" font-size="' + fs + '">' + (CB.length > 1 ? (c + 1) + '·' : '') + (f === 'ae' ? 'A' : 'U') + (i + 1) + '</text>'; }); }); }
  if (sel && sel.k === 'lab') { const l = topLabs.find(q => q.key === sel.key); if (l) o += '<polygon class="ov-sel" points="' + pts(l.poly) + '"/>' + (l.tip && !VIEW ? hd(l.tip, ' v') : ''); }
  if (sel && sel.k === 'photo') { const p = phById(sel.id); if (p && p.placed) { const t = tip(p); o += '<circle class="ov-sel" cx="' + r3(p.x) + '" cy="' + r3(-p.y) + '" r="' + r3(1.5 * topTh) + '"/><path class="ov-g" d="M' + r3(p.x) + ' ' + r3(-p.y) + 'L' + r3(t[0]) + ' ' + r3(-t[1]) + '"/>' + hd(t, ' v'); } }
  if (sel && sel.k === 'pic' && sel.v === 't' && !livePic) { const q = topPics.find(k => k.id === sel.id); if (q) o += '<polygon class="ov-sel" points="' + pts([[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]) + '"/>' + hd(q.tip, ' v'); }
  if (!S.room && !focus && mode === 'select' && !VIEW) for (const q of topPics) if (tipOut(q) && !(livePic && livePic.v === 't' && livePic.id === q.id) && !(sel && sel.k === 'pic' && sel.v === 't' && sel.id === q.id)) o += '<circle class="ov-h v" cx="' + r3(q.tip[0]) + '" cy="' + r3(-q.tip[1]) + '" r="' + r3(0.7 * r) + '"/>';      /* (19:25) */
  o += picGhost('t', topTh);
  if (live && live.length > 1) o += '<polyline class="ov-s" points="' + pts(live) + '"/>';
  for (const q of addSpots()) o += addBubble(q, u);
  g.innerHTML = o;
}
/* the isometric can be edited too: the selected item is outlined, and a round handle with an up-down arrow changes its height or depth */
const GLAND = { T: 'Through the roof', B: 'Through the base', L: 'Through the left wall', R: 'Through the right wall', K: 'Through the back wall' };      /* beta 4.2: where the cable goes into a cabinet */
function drawIsoOverlay() {
  const g = SVG.iso.querySelector('#ovI'); if (!g) return; const u = unit('iso'), r = 8 * u; let o = '';
  const pts = P => P.map(p => r3(p[0]) + ',' + r3(-p[1])).join(' ');
  const hd = p => { const x = p[0], y = -p[1], a = 0.5 * r, b = 0.26 * r; return '<g class="ov-z"><circle cx="' + r3(x) + '" cy="' + r3(y) + '" r="' + r3(r) + '"/><path d="M' + r3(x) + ' ' + r3(y - a) + 'V' + r3(y + a) + 'M' + r3(x - b) + ' ' + r3(y - a + b) + 'L' + r3(x) + ' ' + r3(y - a) + 'L' + r3(x + b) + ' ' + r3(y - a + b) + 'M' + r3(x - b) + ' ' + r3(y + a - b) + 'L' + r3(x) + ' ' + r3(y + a) + 'L' + r3(x + b) + ' ' + r3(y + a - b) + '"/></g>'; };
  if (sel && sel.k === 'el') { const h = isoHits.find(q => q.k === 'el' && q.id === sel.id); if (h) { o += '<polygon class="ov-sel" points="' + pts(h.poly) + '"/>'; if (h.hp) o += hd(h.hp); if (h.lp) o += '<circle class="ov-h g" cx="' + r3(h.lp[0]) + '" cy="' + r3(-h.lp[1]) + '" r="' + r3(0.8 * r) + '"/>'; } }
  if (sel && sel.k === 'run') { const h = isoHits.find(q => q.k === 'run' && q.id === sel.id); if (h) o += '<polyline class="ov-g w" points="' + pts(h.line) + '"/>' + (h.hp ? hd(h.hp) : ''); }
  if (tab === 'route' || (sel && sel.k === 'pt')) { const h = isoHits.find(q => q.k === 'aer'); if (h) o += hd(h.hp); }
  if (sel && sel.k === 'pic' && sel.v === 'i' && !livePic) { const q = isoPics.find(k => k.id === sel.id); if (q) o += '<polygon class="ov-sel" points="' + pts([[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]) + '"/><circle class="ov-h v" cx="' + r3(q.tip[0]) + '" cy="' + r3(-q.tip[1]) + '" r="' + r3(0.8 * r) + '"/>'; }
  if (!S.room && !focus && mode === 'select' && !VIEW) for (const q of isoPics) if (tipOut(q) && !(livePic && livePic.v === 'i' && livePic.id === q.id) && !(sel && sel.k === 'pic' && sel.v === 'i' && sel.id === q.id)) o += '<circle class="ov-h v" cx="' + r3(q.tip[0]) + '" cy="' + r3(-q.tip[1]) + '" r="' + r3(0.55 * r) + '"/>';      /* (19:25) */
  o += picGhost('i', isoFix ? isoFix.th : 0.3);
  if (sel && sel.k === 'lab') { const l = isoLabs.find(q => q.key === sel.key); if (l) o += '<polygon class="ov-sel" points="' + pts(l.poly) + '"/>' + (l.tip && !VIEW ? '<circle class="ov-h v" cx="' + r3(l.tip[0]) + '" cy="' + r3(-l.tip[1]) + '" r="' + r3(7 * unit('iso')) + '"/>' : ''); }
  { const L = cefPicks(); if (L.length > 1) for (const k of L) { const c = cmdOf(k), h = c.o && !(sel && k === sel.k + ':' + sel.id) ? isoHits.find(q => q.k === c.t && q.id === c.id) : null; if (h) o += c.t === 'run' ? '<polyline class="ov-g w" points="' + pts(h.line) + '"/>' : '<polygon class="ov-sel" points="' + pts(h.poly) + '"/>'; } }      /* (beta 7.41, item 112) the others picked with it, as on the top view */
  if (!focus && !S.room && mode === 'select') { const c = entryCab(), h = c && isoHits.find(q => q.k === 'gland' && q.id === c.id); if (h) o += '<circle class="ov-h p" cx="' + r3(h.hp[0]) + '" cy="' + r3(-h.hp[1]) + '" r="' + r3(0.6 * r) + '"/>'; }      /* (19:25) */
  if (focus && !S.room) { const h = isoHits.find(q => q.k === 'gland'); if (h) o += '<circle class="ov-h p" cx="' + r3(h.hp[0]) + '" cy="' + r3(-h.hp[1]) + '" r="' + r3(0.75 * r) + '"/>'; for (const q of isoHits) if (q.k === 'cpt' || (q.k === 'crise' && !cabDraw)) o += '<circle class="ov-h p" cx="' + r3(q.hp[0]) + '" cy="' + r3(-q.hp[1]) + '" r="' + r3((q.k === 'cpt' ? 0.5 : 0.62) * r) + '"/>'; }      /* beta 4.2: where the cable comes in; the corners drawn for it */
  g.innerHTML = o;
}
/* fast = in the middle of a drag: the isometric is heavier to draw, so it follows a few times a second */
/* beta 4.2: setting the notes out together takes longer than writing them one by one. While an item is dragged on a device where that is felt (topMs, isoMs: how long
   the last full drawing took), the notes with a leader are left out until the finger lifts; lengths and the names on the items stay and follow the drag. */
let quickDraw = false, topMs = 0, isoMs = 0;
function drawViews(fast) { $('#views').dataset.v = view; quickDraw = !!fast; try { if (shown('top')) drawTop(); if (shown('iso') && !(fast && performance.now() - isoT < 130)) { drawIso(); isoT = performance.now(); } } finally { quickDraw = false; } if (shown('sheets')) drawSheets(); }
function setView(v) { if (v === 'both' && !wide()) v = 'top'; if (v !== 'sheets' && sel && sel.k === 'stx') sel = null; if ((v === 'both') !== (view === 'both')) needFit.iso = needFit.top = true; view = v; if (v !== 'both') active = v; else if (active === 'sheets') active = 'top'; refresh(false); }
function needTop() { if (!focus && !shown('top')) setView(wide() ? 'both' : 'top'); }

/* ---------- top bar, mode bar, status ---------- */
function drawChrome() {
  drawStrip(); drawOpts();
  const g = routeGeom(S), cab = cabinNow(), room = !!S.room, odc = focus ? elById(focus) : null;
  $('#who').textContent = [ROOT.site.name, ROOT.site.id].filter(Boolean).join(' · ') + (cab ? '  ›  inside ' + elLabel(ROOT, cab) : odc ? '  ›  ' + elLabel(S, odc) : '');
  { const b = $('#bUndo'), t = $('#tb'); b.disabled = !hist.length; b.hidden = !!VIEW || !!(t && !t.hidden && t.querySelector('[data-a="tool-undo"]:not([hidden])')); }      /* (beta 7.80, interface fix 17) one Undo: the row of tools' own, beside Delete; the top bar's only while that row is not there (the sheets of a cabin's inside, an ODC opened) */
  $('#views').dataset.v = view; $('#bTurn').hidden = view === 'top';
  $('#bBack').hidden = !(cab || odc); $('#bDone').hidden = !!(cab || odc); navShow(); drawGuide();
  $('#segView').hidden = !!focus; $('#tabs').hidden = true; { const dk = document.querySelector('.desk'); if (dk) dk.classList.toggle('slim', !focus && tab === 'home' && !(sel && (sel.k === 'lab' || sel.k === 'stx'))); }      /* (19:25) no tabs; with only the short menu the drawing takes the room */
  for (const b of document.querySelectorAll('#segView button')) { b.setAttribute('aria-selected', b.dataset.v === view); if (b.dataset.v === 'sheets') b.hidden = room; }
  for (const b of document.querySelectorAll('#tabs button')) { const t = b.dataset.tab; b.setAttribute('aria-selected', t === tab); b.hidden = room && (t === 'photos' || t === 'table' || t === 'export'); if (t === 'site') b.textContent = room ? 'Cabin' : 'Site'; if (t === 'route') b.textContent = room ? 'Cable' : 'Route'; }
  const mb = $('#modebar'); let h = '';
  const al = '<button class="b s" data-a="align-toggle" aria-pressed="' + autoAlign + '">Auto-align ' + (autoAlign ? 'on' : 'off') + '</button>';
  if (mode === 'route') { const RC = RT(), nC = cables(S).length, has = cableDrawn(RC);      /* (14 Nov) which cable the line goes to; a new cable starts on its own */
    h = '<span>' + (room ? 'Cable' : pen ? (nC > 1 || has ? 'Cable ' + (cabN + 1) : 'FOC route') : fib.toUpperCase() + ' fiber') + (pen && !room ? (has ? ': goes on from its end' : ': tap where it starts, or drag along its way') : ': drag to draw it, or tap points') + '</span>' + (pen && !room && has ? '<button class="b s p" data-a="cab-new" title="Another cable, not joined to this one">' + ico('plus') + 'New cable</button>' : '') + al + '<button class="b s" data-a="route-undo"' + ((pen && !room ? penStart || penN || RC.ae.pts.length + RC.ug.pts.length : RC[fib].pts.length) ? '' : ' disabled') + '>Remove last</button><button class="b s" data-a="route-done">Done</button>'; }
  else if (mode === 'run') h = '<span>Drag to draw the ' + RUNS[runKind].n.toLowerCase() + ', or tap points' + (draft.length ? ' (' + draft.length + ')' : '') + '</span>' + al + '<button class="b s" data-a="run-done">Done</button>';
  else if (mode === 'place' && placeT) h = '<i class="mi">' + ico(placeT) + ico('ptr') + '</i><span>Tap the plan where it stands</span><button class="b s" data-a="photo-cancel">Cancel</button>';      /* the two icons stay on a phone, where the words of this bar are left out */
  else if (mode === 'photo') h = '<span>Tap on the plan what photo ' + (S.photos.findIndex(p => p.id === placing) + 1) + ' shows</span><button class="b s" data-a="photo-cancel">Not now</button>';
  mb.hidden = !h; mb.innerHTML = h;
  let s = '<span class="h' + (dragNote ? ' dn' : '') + (dragNote && dragNote === sayNow ? ' msg' : '') + '">' + (dragNote ? esc(dragNote) : (mode === 'route' || mode === 'run' ? (window.matchMedia && matchMedia('(pointer: fine)').matches ? 'Drag draws · right-click undoes · right-drag or Shift+drag moves the view' : 'Drag draws · two fingers move the view') : cursor || (mode === 'select' ? (sel && sel.k === 'lab' ? 'Drag the label to move it · it stays with its item' : focus ? 'Tap an item, then drag it up or down · it snaps to the free rack units' : active === 'iso' && view !== 'top' ? 'Tap an item, then drag · round handle: height' : (boxOn ? 'Box: drag a box · left to right: wholly inside · right to left: touched too' : window.matchMedia && matchMedia('(pointer: fine)').matches ? 'Drag on empty space: a box · Space or the middle button + drag: move the view · tap to edit' : 'Drag to move · tap to edit · hold, then drag: a box')) : ''))) + '</span>';
  if (room) { if (g.sum.ugt > 0.05) s += '<span>Cable inside <b>' + f1(g.sum.ugt) + ' m</b></span>'; }
  else if (g.sum.total > 0.05) { const nd = g.parts.filter(p => p.sum.total > 0.05).length; s += '<span>' + (nd > 1 ? nd + ' cables · ' : '') + 'FOC AE <b>' + f1(g.sum.ae) + ' m</b> · UG <b>' + f1(g.sum.ugt) + ' m</b></span>'; }
  { const nw = g.warn.length + g.notes.length + (g.bare || []).length; if (nw && !focus) s += '<button class="w" data-a="go-route">' + nw + ' to check</button>'; }
  $('#status').innerHTML = s; sheetSync();
}

/* ---------- side panel ---------- */
const fid = k => 'f_' + k.replace(/\W/g, '_');
/* (14 Nov 16:05) a number has - and + beside it: a tap is one step, press and hold for more. Coordinates (step any) and what cannot be changed have none.
   The label is tied to the field (for=), so that a tap on its words never presses the -. */
const STEPK = { 'site.L': 0.5, 'site.W': 0.5, 'site.post': 0.5, 'site.bh': 0.5, 'site.towerShow': 1, 'el.th': 1 };
const F = (label, k, v, attrs) => { const at = attrs || 'type="number" step="0.1" inputmode="decimal"', inp = '<input id="' + fid(k) + '" data-k="' + k + '" value="' + esc(v == null ? '' : v) + '" ' + at + '>';
  if (!/type="number"/.test(at) || /disabled|step="any"/.test(at)) return '<label class="f" for="' + fid(k) + '"><span>' + label + '</span>' + inp + '</label>';
  const st = STEPK[k] || parseFloat((at.match(/step="([\d.]+)"/) || [])[1]) || 0.1;
  return '<label class="f" for="' + fid(k) + '"><span>' + label + '</span><span class="stp"><button type="button" class="sb" data-sd="-' + st + '" tabindex="-1" aria-label="Less, by ' + st + '">−</button>' + inp + '<button type="button" class="sb" data-sd="' + st + '" tabindex="-1" aria-label="More, by ' + st + '">+</button></span></label>'; };
/* one step of a - or + of the form: the field is changed as if typed, the drawing follows; the form is laid out again when the finger lifts */
function stepField(t) {
  const i = t.parentNode && t.parentNode.querySelector('input'); if (!i || i.disabled || VIEW) return; const st = parseFloat(t.dataset.sd), cur = parseFloat(i.value);
  let v = Math.round(((isFinite(cur) ? cur : 0) + st) * 100) / 100; if (i.dataset.k === 'site.bearing') v = (v % 360 + 360) % 360;
  if (i.min !== '' && v < +i.min) v = +i.min; if (i.max !== '' && v > +i.max) v = +i.max; i.value = String(v);
  if (applyField(i.dataset.k, i)) { drawViews(); drawChrome(); save(); }
}
const Sel = (label, k, v, opts) => '<label class="f"><span>' + label + '</span><select id="' + fid(k) + '" data-k="' + k + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
const TXT = 'type="text" autocomplete="off"';
/* beta 4.1: a small picture beside the words of a button, so that an item is known at a glance */
const ICON = {"dnap":"M6 2v16M9 5h8v9H9zM11 8h4M11 11h4M6 7h3M6 12h3","map":"M3 5l5-2 4 2 5-2v12l-5 2-4-2-5 2zM8 3v12M12 5v12","t3":"M10 2L3 18M10 2l7 16M5.2 13h9.6M7 9h6M5.2 13L13 9M14.8 13L7 9","t4":"M7 2L4 18M13 2l3 16M7 2h6M5.9 8h8.2M5 13h10M5.9 8l9.1 5M14.1 8L5 13","guy":"M10 2v16M10 4L3 18M10 4l7 14M8 18h4","mono":"M9 18l.5-16h1l.5 16zM6 5h8M7 8h6","tad":"M10 18V8M7.5 8V4.5a2.5 2.5 0 015 0V8zM7 18h6","palm":"M10 18V8M10 8C8 4 4 4 3 6M10 8c2-4 6-4 7-2M10 8C7 6 4 8 4 11M10 8c3-2 6 0 6 3","ezm":"M10 18V3M7 3h6M7 6h6M6 18h8","rtp":"M3 18h14M3 14h14v4M10 14V3M8 5h4","rtt":"M3 18h14M3 14h14v4M10 3l-3 11M10 3l3 11M8.4 9h3.2","cow":"M2 14h13v-3H2zM15 13h3M5 17a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM11 17a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM8 11V2M6 4h4","pad":"M2 12l8-4 8 4-8 4zM2 12v2l8 4 8-4v-2","odc":"M5 3h10v14H5zM10 3v14M8.5 9v2M11.5 9v2","cabin":"M3 8l7-5 7 5v9H3zM8 17v-5h4v5","gen":"M3 6h14v10H3zM6 16v2M14 16v2M6 11l2-2 2 4 2-4 2 2","tank":"M6 6h8a4 4 0 010 8H6a4 4 0 010-8zM7 14v3M13 14v3","box":"M3 7l7-3 7 3v7l-7 3-7-3zM3 7l7 3 7-3M10 10v7","epole":"M10 18V2M5 5h10M7 5v2M13 5v2","hh":"M3 3h14v14H3zM7 7v6M7 10h6M13 7v6","rpole":"M8 18V2M8 4h6v9M12 11l2 2 2-2","odf":"M2 6h16v8H2zM5 10h.01M8 10h.01M11 10h.01M14 10h.01","clo":"M7 3h6v10a3 3 0 01-6 0zM7 6h6M9 16v2M11 16v2","sbox":"M3 3h14v14H3zM12.5 7.5c-3-1.5-5 .5-2.5 2.5s.5 4-2.5 2.5","exit":"M4 18V9a5 5 0 015-5h7M13 2l3 2-3 2","enc":"M2 6h16v8H2zM6 10a1.5 1.5 0 103 0 1.5 1.5 0 00-3 0M11 10a1.5 1.5 0 103 0 1.5 1.5 0 00-3 0","rack":"M5 2h10v16H5zM5 6h10M5 10h10M5 14h10","runit":"M2 7h16v6H2zM5 10h4M14 10h.01","port":"M3 3h14v14H3zM10 13a3 3 0 100-6 3 3 0 000 6z","ac":"M2 5h16v7H2zM5 9h10M6 15v2M10 15v2M14 15v2","ladder":"M5 2v16M15 2v16M5 5h10M5 9h10M5 13h10M5 17h10","conduit":"M2 8h16M2 12h16M2 8v4M18 8v4","encase":"M2 5h16v10H2zM2 9h16M2 11h16","trench":"M2 6h4v8h8V6h4M4 3l2 2M9 3l2 2M14 3l2 2","part":"M2 9h16v2H2z","gate":"M3 17V5M17 17V5M3 7h6v9H3zM11 7h6v9h-6z","door":"M5 17V3h10v14M12 10h.01","eye":"M1.5 10S5 4 10 4s8.5 6 8.5 6-3.5 6-8.5 6S1.5 10 1.5 10zM10 12.6a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2z","eyeoff":"M1.5 10S5 4 10 4s8.5 6 8.5 6-3.5 6-8.5 6S1.5 10 1.5 10zM10 12.6a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2zM3 17L17 3","cam":"M2 6h4l1.5-2h5L14 6h4v10H2zM10 14a3 3 0 100-6 3 3 0 000 6z","img":"M2 4h16v12H2zM2 13l4-4 4 4 3-3 5 5M13.5 8a1 1 0 100-2 1 1 0 000 2z"};
Object.assign(ICON, { troom: 'M2 18V7l8-5 8 5v11zM7 9h6v9H7zM7 12h6M7 15h6', orack: 'M3 6h10v12H3zM7 2h10v12H7zM3 6l4-4M13 6l4-4M13 18l4-4M3 18l4-4', rack2: 'M6 2v15.5M14 2v15.5M5 2.5h10M6 15h8M3 17.5h6M11 17.5h6M8 6.5h4v3H8z', txt: 'M1.5 16l4.2-11h1.1l4.2 11M3.2 12.2h6.1M15 10.6a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0-4.8M17.4 9.6v6.4', ped: 'M5.5 18V8h9v10M4 18h12M7.5 10.5h5v5h-5zM10 2v6' });      /* (fix 47) telco room, open rack, text size, pedestal box (fix 48: the open rack drawn with its four posts; the 2-post rack) */
ICON.vz = 'M2 4h16v12H2zM7 8h6v4H7zM4.5 6.5L7 8M15.5 6.5L13 8M4.5 13.5L7 12M15.5 13.5L13 12';      /* (beta 7.40, CEF view size) the Size button: a drawing growing on its sheet */
const ico = k => ICON[k] ? '<svg class="pi" viewBox="0 0 20 20" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>' : '';
Object.assign(ICON, { turn: 'M15.6 6.4A6.4 6.4 0 1 0 16.4 12M16.6 2.8v4.1h-4.1', copy: 'M7.5 7.5h9v9h-9zM4 12.5V3.5h9', inside: 'M3 17.5h14M5 17.5V2.5h7.5v15M12.5 3.5l3.5 1.5v11l-3.5 1.5M10 10.2h.01', pen: 'M3.5 16.5l1-4 9-9 3 3-9 9zM11.5 5.5l3 3', fitb: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4M7 8h6v4H7z', exp: 'M10 3v9M6.5 8.5L10 12l3.5-3.5M4 14v3h12v-3', doc: 'M5 2h7l4 4v12H5zM12 2v4h4M7.5 11h5M7.5 14h5', dxfi: 'M3 17L17 3v14zM11 17v-2M14 17v-2M8 17v-2', list: 'M7 5h10M7 10h10M7 15h10M3.5 5h.01M3.5 10h.01M3.5 15h.01', tbl: 'M3 4h14v12H3zM3 8h14M3 12h14M8 4v12', back: 'M12 4l-6 6 6 6' });      /* beta 4.2 (19:25) */
let expOpen = false;      /* the small menu of the Export button */
let txtOpen = false, txtAt = null;      /* (fix 47) the card of the Text button: the size of the names; the size when it was opened */
let namesOff = false;      /* (22:24) the Names button of the toolbar: every name hidden on the screen. The sheets and the export keep their names. */
let hidOpen = false, hidN0 = -1, hidS = null;      /* (15 Nov) the card of what is hidden; the count shown last, so that the button pulses when it goes up; the level it was counted on */
const selHid = () => !!sel && (sel.k === 'el' ? hidEl(S, elById(sel.id)) : sel.k === 'run' ? !!(runById(sel.id) || {}).hid : false);      /* (15 Nov) the picked item is hidden: no handles, no nudging */
const labOn = key => !((S.lab || {})[key] || {}).off;
const eyeBtn = key => '<button class="b s ic eyeb" data-a="lab-eye" data-key="' + key + '" aria-pressed="' + (labOn(key) ? 'true' : 'false') + '" aria-label="' + (labOn(key) ? 'Hide its name on the drawing' : 'Show its name on the drawing') + '" title="' + (labOn(key) ? 'Its name is shown on the drawing: tap to hide it' : 'Its name is hidden: tap to show it') + '">' + ico(labOn(key) ? 'eye' : 'eyeoff') + '</button>';
const SIDEW = { S: 'bottom', N: 'top', W: 'left', E: 'right' };
/* beta 4.1: where a new gate or door goes: the middle of the bottom side; when a gate is there, the nearest free stretch along that side, else the next side */
function gateFree(w0) {
  for (const sd of ['S', 'E', 'N', 'W']) { const len = sd === 'S' || sd === 'N' ? S.site.L : S.site.W, ww = Math.min(w0, len), mid = Math.max(0, snap(len / 2 - ww / 2));
    const free = off => !S.gates.some(q => q.side === sd && off < num(q.off, 0) + num(q.w, 0) + 0.3 && num(q.off, 0) < off + ww + 0.3);
    for (let k = 0; k <= Math.ceil(len / 0.5); k++) for (const sg of (k ? [1, -1] : [1])) { const off = snap(mid + sg * k * 0.5); if (off >= 0 && off + ww <= len + 1e-9 && free(off)) return { side: sd, off, w: ww }; }
  }
  return { side: 'S', off: Math.max(0, snap(S.site.L / 2 - Math.min(w0, S.site.L) / 2)), w: Math.min(w0, S.site.L) };
}
/* (14 Nov 16:05) a button of an item's first line: an icon with one short word under it, as the row of tools has */
const IB = (a, icon, word, title, cls, extra) => '<button type="button" class="ib' + (cls ? ' ' + cls : '') + '" data-a="' + a + '"' + (extra || '') + ' title="' + esc(title) + '" aria-label="' + esc(title) + '">' + ico(icon) + '<span>' + word + '</span></button>';
/* (15 Nov) the bar under the first line of the form of a hidden item. ho: the cabinet or rack it is hidden with. (Not a hint, so it is not folded away.) */
const hidBar = ho => '<div class="hidbar">' + ico('eyeoff') + '<span>' + (ho ? 'Hidden with ' + esc(elLabel(S, ho)) + '. Show brings both back.' : 'Hidden: not on the drawings or the sheets. It still counts in the table.') + '</span></div>';
function gateBox(i, q) { const hz = q.side === 'S' || q.side === 'N', door = num(q.w, 0) <= 1.6;
  return '<div class="insp"><div class="insp-h"><b>' + (door ? 'Door' : 'Gate') + ' ' + (i + 1) + '</b><span class="ibs">' + IB('gate-add', 'plus', 'Add', door ? 'Add another door' : 'Add another gate', '', ' data-w="' + (door ? 0.9 : 4) + '"') + IB('del', 'bin', 'Delete', door ? 'Delete this door' : 'Delete this gate', 'd') + '</span></div><div class="row3">' + Sel('Side', 'gate.' + i + '.side', q.side, [['S', 'Bottom'], ['N', 'Top'], ['W', 'Left'], ['E', 'Right']]) + F('From ' + (hz ? 'left' : 'bottom') + ' (m)', 'gate.' + i + '.off', q.off) + F('Width (m)', 'gate.' + i + '.w', q.w) + '<span></span></div><p class="hint">Drag it along the fence on the plan, or move it with the arrow keys. Up to 1.6 m wide it is a door with one leaf; wider, a gate with two.</p></div>'; }
/* (beta 7.40, CEF site label) Site details' Site label: the lines of the label over the tower (the isometric and the top view), each on or off and in its order
   (the arrows), its size (A− A+, as one name's), and a text the user typed for it kept, with the way back to the project's details. A line with no value is left out. */
function tlBox() {
  const on = tlKeys(S), all = on.concat(TL_DEF.filter(k => !on.includes(k))), rec = (S.lab || {}).tid || {}, vis = nameOn(S, 'tid') && !rec.off, seen = {}, mine = siteNamed(S) || !!(APP.lock && APP.fix && APP.fix.rec);      /* ((stage 36, item 129) mine: a site named by its own: the project's PLA ID and serial number are the project's site's) */
  let h = '<div class="lsz"><span>Site label</span><span class="og big"><button type="button" data-a="tl-eye" aria-pressed="' + vis + '" aria-label="' + (vis ? 'Hide the site label' : 'Show the site label') + '" title="' + (vis ? 'On the drawings. Tap to hide it.' : 'Hidden. Tap to show it.') + '">' + ico(vis ? 'eye' : 'eyeoff') + '</button></span>' + labKGroup('tid') + '</div><div class="tls">';
  for (const k of all) { const i = on.indexOf(k), v = tlVal(S, k), nm = TL.find(q => q[0] === k)[1], dup = i >= 0 && v && seen[v]; if (i >= 0 && v && !dup) seen[v] = nm;
    h += '<div class="tlr"><button type="button" class="eye" id="f_site_tl_' + k + '" data-a="tl" data-k="' + k + '" aria-pressed="' + (i >= 0) + '">' + ico(i >= 0 ? 'eye' : 'eyeoff') + esc(nm) + '</button><span class="tlv">' + (!v ? (mine && (k === 'pla' || k === 'ser') ? '<i title="This site has a name or ID of its own: the project\'s PLA ID and serial number are the project\'s own site\'s.">not this site\'s</i>' : '<i>none</i>') : dup ? '<i>= ' + esc(dup) + '</i>' : esc(v)) + '</span>'
      + (i >= 0 ? '<button type="button" class="lib" data-a="tl-mv" data-k="' + k + '" data-d="-1" aria-label="' + esc(nm) + ': one line up" title="One line up"' + (i ? '' : ' disabled') + '>&uarr;</button><button type="button" class="lib" data-a="tl-mv" data-k="' + k + '" data-d="1" aria-label="' + esc(nm) + ': one line down" title="One line down"' + (i < on.length - 1 ? '' : ' disabled') + '>&darr;</button>' : '') + '</div>'; }
  h += '</div>'; if (rec.t) h += '<div class="btns"><span class="sitesame">Your text: ' + esc(String(rec.t).toUpperCase()) + '</span><button class="b s" data-a="tl-proj">Use project details</button></div>';
  return h;
}
function tabSite() {
  const s = S.site, b = num(s.bearing, 0); let h = '';
  if (S.sample) h += '<div class="note">This is the made-up sample site, opened from a sketch file. The sheets say so.</div>';
  else if (!S.els.length) h += '<div class="note">Start here: set the site size, fence and gate. Then go to <b>Elements</b> for the tower and equipment, <b>Route</b> for the fiber, <b>Photos</b>, and <b>Export</b>.</div>';
  const LK = (a, k) => a + (APP.lock && APP.fix && APP.fix[k] != null && APP.fix[k] !== '' ? ' disabled' : '');
  /* (beta 7.21, CEF site details) the CEF's site details together, as its title block and cover print them: the project name, the site name
     and ID, the serial / reference (only when typed). The project name is the plan's own as the site name and ID are (linkOf, siteOwnSet,
     Same as the project); the serial / reference is the plan's alone, blank to start with. Inside a cabin only its own name and ID. */
  h += '<h3>Site</h3>' + (S.room ? '' : '<div class="one">' + F('Project name', 'site.link', S === ROOT ? linkOf(s) : s.link, TXT + ' placeholder="for example MW TO FOC PROJECT"') + '</div>');
  h += '<div class="row">' + F('Site name', 'site.name', s.name, TXT) + F('Site ID', 'site.id', s.id, TXT) + '</div>';      /* (stage 11, small) the plan's own: editable under a site pin too */
  { const df = S === ROOT && !VIEW ? siteDiff() : [], t = v => String(v == null ? '' : v).trim(), LB = { link: 'Project name', name: 'Site name', id: 'Site ID' };
    if (df.length) h += '<div class="btns"><button class="b s" data-a="site-same">Same as the project</button><span class="sitesame">From the project' + (APP.fix.rec && df.some(k => k !== 'link') ? ' (the site\'s record)' : '') + ': ' + esc(df.map(k => LB[k] + ' ' + (t(k === 'link' ? APP.link : APP.fix[k]) || '(none)')).join(' · ')) + '</span></div>'; }      /* (not a hint, so it is not folded away) */
  if (!S.room) h += '<div class="one">' + F('Serial / reference', 'site.serial', s.serial, TXT + ' placeholder="optional"') + '</div>';      /* (the plan's alone: Same as the project leaves it) */
  if (!S.room) h += '<p class="hint">' + (APP.lock && APP.fix && APP.fix.rec ? 'The project name is the project\'s, the site name and ID the site\'s own (its record\'s SITE NAME / ID) to start with: change them here for this CEF plan only. ' : APP.lock ? 'The project name, site name and ID are the project\'s to start with: change them here for this CEF plan only. ' : APP.link ? 'The project name is the project\'s to start with: change it here for this CEF plan only. ' : '') + 'These go on the cover and in the title block of every sheet; the serial / reference only when you type one.</p>';
  if (!S.room) h += tlBox();      /* (beta 7.40, CEF site label) */
  h += '<div class="row">' + F('Latitude (decimal °)', 'site.lat', s.lat, LK('type="number" step="any" inputmode="decimal" placeholder="6.198889"', 'lat')) + F('Longitude (decimal °)', 'site.lon', s.lon, LK('type="number" step="any" inputmode="decimal" placeholder="125.182306"', 'lon')) + '</div>';
  if (APP.lock) h += '<p class="hint">The coordinates come from the site pin of the project. To change them, change the pin.</p>';
  else if (APP.gps && !S.room && !VIEW) h += `<div class="btns"><button class="b s" data-a="gps">Use this ${DW}\'s GPS position</button></div>`;
  h += '<div class="row">' + Sel('Coordinates taken at', 'site.anchor', s.anchor, [['tower', 'Tower centre'], ['sw', 'Bottom-left corner']].concat(s.anchor === 'pt' ? [['pt', 'Site pin, set on the map (' + f1(num(s.ax, 0)) + ', ' + f1(num(s.ay, 0)) + ' m)']] : [])) + F('Top side faces (° from true north)', 'site.bearing', s.bearing, 'type="number" step="1" min="0" max="360" inputmode="decimal"') + '</div>';
  if (HOST && HOST.mapPicture && !S.room && !VIEW) h += '<div class="btns"><button class="b s" data-a="map-place">' + ico('map') + 'Set it on the map…</button></div><p class="hint">The box of the site is laid on the map. Drag it onto the site, turn it by its round handle until its sides lie on the fence (that gives true north without a compass), and pull its sides by the white squares to set its width and depth. Two fingers zoom the map.' + (APP.lock ? ' The site pin stays where the project has it: the box moves round it, and the plan keeps where the pin is in the site.' : '') + '</p>';
  h += '<p class="hint">Stand inside the site and face the side that is at the top of your sketch. Type the compass reading. 0 means the top of the sketch is north' + (b ? '; now it is ' + f1(b) + '°' : '') + '.</p>';
  h += '<h3>Perimeter</h3><div class="one">' + Sel('Site type', 'site.kind', s.kind, [['fenced', 'Fenced ground site'], ['unfenced', 'Unfenced ground site'], ['rooftop', 'Rooftop']]) + '</div>';
  h += '<div class="row">' + F('Width, left to right (m)', 'site.L', s.L) + F('Depth, bottom to top (m)', 'site.W', s.W) + '</div>';
  if (s.kind === 'rooftop') h += '<div class="one">' + F('Building height (m)', 'site.bh', s.bh) + '</div>';
  if (s.kind === 'fenced') {
    h += '<div class="row">' + Sel('Fence', 'site.fence', s.fence, [['chb', 'Concrete (CHB) wall'], ['cyc', 'Cyclone wire'], ['barb', 'Barbed wire']]) + F('Fence height (m)', 'site.fh', s.fh) + '</div>';
    h += '<div class="row">' + F('Post spacing (m)', 'site.post', s.post) + (s.fence === 'barb' ? '<span></span>' : Sel('Barbed wire on top', 'site.wire', num(s.wire, 0) ? 1 : 0, [[1, 'Yes'], [0, 'No']])) + '</div>';
    h += '<div class="one">' + Sel('Fence in the isometric', 'site.cut', s.cut === 'none' ? 'none' : 'near', [['near', 'Leave out the two near sides, to show the site'], ['none', 'Draw the whole fence']]) + '</div>';
    h += '<h3>Gates</h3>';
    S.gates.forEach((q, i) => { const hz = q.side === 'S' || q.side === 'N'; h += '<div class="row3">' + Sel('Side', 'gate.' + i + '.side', q.side, [['S', 'Bottom'], ['N', 'Top'], ['W', 'Left'], ['E', 'Right']]) + F('From ' + (hz ? 'left' : 'bottom') + ' (m)', 'gate.' + i + '.off', q.off) + F('Width (m)', 'gate.' + i + '.w', q.w) + '<button class="b s ic d" data-a="gate-del" data-i="' + i + '" aria-label="Remove gate">×</button></div>'; });
    h += '<div class="btns"><button class="b s" data-a="gate-add">Add a gate</button></div>';
  }
  h += '<details class="fold sfold"' + (siteMore ? ' open' : '') + '><summary>' + ico('more') + 'More: drawing, title block, logos, names</summary>';      /* (14 Nov 16:05) Site details shorter */
  h += '<h3>Drawing</h3><div class="row">' + F('Show towers up to (m)', 'site.towerShow', s.towerShow, 'type="number" step="1" min="3" inputmode="decimal" placeholder="lower half"') + '<span></span></div>';
  h += '<p class="hint">Towers are drawn at their real size. One higher than 15 m is drawn from the ground up to half its height, or up to the height you type above, and its label says how much is shown.</p>';
  h += '<div class="row">' + (APP.org ? '<label class="f"><span>Company (title block)</span><input value="' + esc(APP.org) + '" disabled></label>' : F('Company (title block)', 'site.org', s.org, TXT)) + '<span></span></div>';      /* ((beta 7.21, CEF site details) the project name: with the site's details above) */
  h += signBox();
  if (!S.room) {
    h += '<h3>Logos</h3><div class="row">' + [['vendor', 'Your company'], ['client', 'Client']].map(q => '<div class="f"><span>' + q[1] + '</span><div class="btns">' + (LOGO[q[0]] ? '<img alt="' + q[1] + ' logo" src="' + LOGO[q[0]].src + '" style="height:34px;max-width:96px;object-fit:contain;background:#fff;border-radius:4px;padding:2px">' : '<span class="nologo">none yet</span>') + (q[0] === 'vendor' && APP.canLogo && !VIEW ? '<button class="b s" data-a="logo-set">' + (LOGO.vendor ? 'Change' : 'Add logo') + '</button>' + (LOGO.vendor ? '<button class="b s d" data-a="logo-del">Remove</button>' : '') : '') + '</div></div>').join('') + '</div>';
    h += '<p class="hint">Both go on the cover and in the title block of every sheet. Your company\'s logo is set once and is the same on your company\'s plan drawings' + (APP.canLogo ? '' : ' (' + esc(APP.logoNote || 'set in Settings, Exports') + ')') + '. The client\'s logo is set by the admin, for everyone.</p>';
    h += '<h3>As on the hand-made plans</h3><div class="one">' + Sel('What is buried, in the isometric', 'site.below', s.below === 'flat' ? 'flat' : 'depth', [['depth', 'With its depth: the trench dug open, the rest dashed below the ground'], ['flat', 'At ground level: conduit as a strip, service box flat']]) + '</div>';
    h += '<div class="one">' + Sel('Closure on the riser pole', 'site.clo', s.clo === 'none' ? 'none' : 'auto', [['auto', 'Yes: AE and UG cable meet in it'], ['none', 'Not needed: one cable, up the riser and on']]) + '</div>';
    h += '<p class="hint">The conduit is 2 runs of ' + PVC_MM + ' mm PVC, concrete encased, with 4 x 32 mm sub-ducts, and the G.I. riser pipe is ' + PVC_MM + ' mm, as on the hand-made plans. Lengths and tables always use the real depth.</p>';
  }
  if (!S.room) h += '<h3>Part details on the isometric sheet</h3><div class="eyes">' + PART_DETAILS.map(q => '<button class="eye" id="f_site_pd_' + q[0] + '" data-a="pd" data-k="' + q[0] + '" aria-pressed="' + (pdOn(S, q[0]) ? 'true' : 'false') + '">' + ico(pdOn(S, q[0]) ? 'eye' : 'eyeoff') + esc(q[1]) + '</button>').join('') + '</div><p class="hint">An enlarged drawing of the part with the name of each piece, in a dashed frame beside the isometric. The riser pole detail and the riser pipe detail are left out unless you turn them on here. A detail shows only when the plan has that part.</p>';      /* (22:24) */
  if (!S.room) h += vzSum();      /* (beta 7.40, CEF view size) */
  h += '<h3>Names on the drawing</h3><div class="one">' + Sel('Size of the names', 'site.txt', txAuto(S) ? 'auto' : String(Math.round(txK(S) * 100)), [['auto', 'Automatic'], ['70', 'Small, 1.5 mm on the sheet'], ['85', '1.8 mm'], ['100', 'Standard, 2.2 mm'], ['120', '2.6 mm'], ['140', '3.0 mm'], ['170', 'Large, 3.7 mm']]) + '</div>';
  h += '<p class="hint">Automatic: a name is written at the standard size on its item or beside it. One that finds no room there is written smaller, never under 1.8 mm on the A3 sheet (the usual least size of text on a drawing), If there is still no room it is written right beside the item even across a line of the drawing (the line is broken under the name), and gets a leader with an arrow only when that does not work either. A long name, such as the one of a proposed conduit, goes to clear space in a few lines with a leader and an arrowhead, as on the hand-made plans. A proposed item says PROPOSED; lengths are in green. A size you pick is used for every name.</p>';
  h += '<div class="eyes">' + NAMES.filter(q => q[0] !== 'troom' || S.els.some(isTR)).map(q => '<button class="eye" id="f_site_nm_' + q[0] + '" data-a="nm" data-k="' + q[0] + '" aria-pressed="' + (nameOn(S, q[0]) ? 'true' : 'false') + '">' + ico(nameOn(S, q[0]) ? 'eye' : 'eyeoff') + esc(q[1]) + '</button>').join('') + '</div>';
  { const hid = hidKeys(S, () => routeGeom(S)); if (hid.length) h += '<h3>Names you hid one by one</h3><div class="eyes">' + hid.map(k => '<button class="eye" data-a="lab-eye" data-key="' + esc(k) + '" aria-pressed="false">' + ico('eyeoff') + esc((labInfo(k).cur || labInfo(k).def || labInfo(k).name || k)) + '</button>').join('') + '</div>'; }      /* (15 Nov) a heading, not a hint, so it is not folded away; names left behind by a deleted item are not listed */
  h += '<p class="hint">The plan is about the fiber, so the names of the tower site itself are left out unless you turn them on. The items are still drawn. The eye beside the label of an item hides that one name. The site name and ID are written beside the top of the tower, in bold and larger than the other names; tap them to drag or retype.</p>';
  return h + '</details>';
}
/* what a rack or cabinet holds, in words */
const rackSays = h => { const K = rackOf(h), n = rackItems(S, h).length; return elLabel(S, h) + ', ' + (bayN(h) > 1 ? bayN(h) + ' racks of ' + K.n + ' rack units' : K.n + ' rack units') + (n ? ', ' + n + ' item' + (n === 1 ? '' : 's') + ' in it' : ', empty'); };
/* what the porthole of the room lines up with outside */
function portHint(e) {
  const C = ctxNow(), M = C ? C.marks : [], mk = M.find(q => Math.hypot(q.x - e.x, q.y - e.y) < 0.12), what = q => q.kind === 'ladder' ? 'cable ladder' : 'cable';
  let h = '<p class="hint">The porthole sits on the wall nearest to where you drag it. The cabin on the site plan shows it on the same wall.</p>';
  if (mk) { const want = r2(mk.z + 0.1), off = mk.kind === 'ladder' && mk.z > 0.3 && Math.abs(want - num(e.z, 0)) > 0.03; h += '<div class="note">In line with the ' + what(mk) + ' outside, which arrives ' + f2(mk.z) + ' m above the floor.' + (off ? ' The porthole is at ' + f2(num(e.z, 0)) + ' m.' : '') + '</div>' + (off ? '<div class="btns"><button class="b s" data-a="port-level" data-z="' + want + '">Put the porthole at the height of that ladder</button></div>' : ''); }
  else if (M.length) h += '<div class="warn">Not in line with what arrives outside. A grey arrow on the wall marks where the ' + what(M[0]) + ' outside meets the cabin. Drag the porthole to it and it snaps there.</div>';
  else h += '<p class="hint">Nothing arrives at this cabin from outside yet. On the site, draw the cable ladder or the UG fiber to the cabin wall: it will show here in grey, with an arrow on the wall.</p>';
  return h;
}
/* what the app draws by the OSP standard for this element */
function stdHint(e) {
  const t = e.t === 'dnap' ? 'The ODF on a pole, for a small cell or an easy macro. Drop it by a pole: it goes onto that side of the pole and moves with it. A UG fiber that ends on the pole goes up the riser into its bottom; an AE fiber that ends there comes down the pole into it. Its size, its box and its height are a start: type the real ones.' + (napPole(S, e) ? '' : ' <b>It is not on a pole yet.</b>')
    : e.t === 'rpole' ? 'By the standard: the pole stands ' + f2(STD.poleUp) + ' m above the ground and ' + f1(STD.poleIn) + ' m in it, in a concrete encasement (' + f2(STD.encUp) + ' m above ground, ' + f2(STD.encDn) + ' m below). The G.I. pipe comes up through the encasement and lies against the pole, held by stainless straps; above it the U-guard up to the cable. The closure stands above the loop holder. The pipe stands on the side where the trench, conduit or cable meets the pole; to move it, drag its handle on the plan, or tap Turn over the drawing.'
    : e.t === 'clo' ? 'On a pole it stands upright, ' + f0(STD.gap * 1000) + ' mm above the loop holder. The loop is ' + f0(STD.loopD * 1000) + ' mm across and sits ' + f0(STD.gap * 1000) + ' mm above the wire. Give the pole a loop in the Cable form (the FOC icon).'
    : e.t === 'exit' ? (exitBare(e) ? 'The two ' + PVC_MM + ' mm conduits only, no concrete: they come up out of the ground, up the wall as high as its Height. The cable leaves its conduit at the mouth; the spare one is closed with a blank duct plug.' : 'A concrete block with the two ' + PVC_MM + ' mm pipes that come up in it. The cable is in one of them; the spare one is closed with a blank duct plug.')
    : e.t === 'sbox' ? (SBOX[e.ty] ? 'Type ' + e.ty + ': ' + SBOX[e.ty].inn + ' mm inside. Drawn at the size of its frame, ' + f2(SBOX[e.ty].w) + ' x ' + f2(SBOX[e.ty].d) + ' m, and ' + f2(SBOX[e.ty].dp) + ' m deep.' : 'Pick a type of the standard (A1, A2, B1, B2) and the box takes its size and depth.') : '';
  return t ? '<p class="hint">' + t + '</p>' : '';
}
function inspector(e) {
  const T = tyOf(e), b = polyBox(elPoly(e)), L = S.site.L, W = S.site.W, sq = ['t3', 't4', 'guy', 'rtt'].includes(e.t), sd = S.room ? 'wall' : 'side', host = rackHost(S, e);
  if (host) {                                             /* an item in a rack: where it is in the rack is what matters */
    const K = rackOf(host), q = rackSlots(S, host).find(k => k.e === e) || { u: 1, ru: units(e) };
    const hv = hidEl(S, e), ho = hv && host.hid ? host : null;      /* (15 Nov) hidden, by itself or with its rack: Show at the top (it shows the rack too) */
    let h = '<div class="insp"><div class="insp-h"><b>' + esc(T.n) + '</b><span class="ibs">' + (host.t === 'odc' && !focus && !S.room ? IB('focus-in', 'rack', 'Rack', 'Open the rack of ' + elLabel(S, host), 'pri', ' data-id="' + host.id + '"') : '')
      + (hv ? IB('it-eye', 'eye', 'Show', ho ? 'Hidden with ' + elLabel(S, ho) + '. Tap to show both again.' : 'Hidden on the drawings and the sheets. Tap to show it again.', 'pri', ' data-kind="el" data-id="' + e.id + '"') : IB('dup', 'copy', 'Copy', 'Copy it')) + IB('del', 'bin', 'Delete', 'Delete it', 'd') + '</span></div>' + (hv ? hidBar(ho) : '');
    h += '<div class="row">' + '<div class="lbleye">' + F('Label on the drawing', 'el.name', e.name, TXT + ' placeholder="' + esc((T.cn || T.s).toUpperCase()) + '"') + eyeBtn(e.id) + '</div>' + Sel('Status', 'el.st', e.st, [['E', 'Existing'], ['P', 'Proposed']]) + '</div>';
    if (e.t === 'odf') h += '<div class="row">' + F('Size (fibres)', 'el.size', e.size, TXT) + '<span></span></div>';
    if (bayN(host) > 1) h += '<div class="row">' + Sel('In rack', 'el.bay', String(bayOf(host, e)), Array.from({ length: bayN(host) }, (_, k) => [String(k), 'Rack ' + (k + 1)])) + '<span></span></div>';      /* (14 Nov 17:00) */
    /* (22:24) the rack units are folded away: an ODF takes the height of its size by itself, and it is dragged up or down in the opened cabinet */
    h += '<details class="fold rk"' + (rackOpen ? ' open' : '') + '><summary>' + ico('more') + 'Rack units · ' + uText(q) + '</summary><div class="row">' + F('Rack unit, from the bottom', 'el.u', q.u, 'type="number" step="1" min="1" max="' + K.n + '" inputmode="numeric"') + F('Height (rack units)' + (e.t === 'odf' && !ruTyped(e) ? ' · by its size' : ''), 'el.ru', q.ru, 'type="number" step="1" min="1" max="30" inputmode="numeric"') + '</div></details>';
    return h + '<p class="hint">In ' + esc(rackSays(host)) + '. It takes ' + uText(q) + (bayN(host) > 1 ? ' of rack ' + (q.bay + 1) : '') + '. In the isometric, tap it and drag it up or down: it snaps to the free units.' + (focus ? '' : ' Drag it on the plan to take it out or to put it in another rack.') + '</p></div>';
  }
  let h = '<div class="insp"><div class="insp-h"><b>' + esc(T.n) + '</b><span class="ibs">' + (e.t === 'odc' && !S.room ? IB('focus-in', 'rack', 'Rack', 'Open the rack of the cabinet', 'pri') : '') + (e.t === 'cabin' && !S.room ? IB('room-in', 'inside', 'Inside', 'Open the inside of the ' + roomWord(e), 'pri') : '')
    + (e.hid ? IB('it-eye', 'eye', 'Show', 'Hidden on the drawings and the sheets. Tap to show it again.', 'pri', ' data-kind="el" data-id="' + e.id + '"') : IB('rot', 'turn', 'Turn', 'Turn it 90°') + IB('dup', 'copy', 'Copy', 'Copy it')) + IB('del', 'bin', 'Delete', 'Delete it', 'd') + '</span></div>' + (e.hid ? hidBar(null) : '');      /* (15 Nov) a hidden item: Show in place of Turn and Copy */
  if (!S.room && (e.t === 'clo' || (isPole(e) && routeGeom(S).joins.some(q => q.auto && q.pole === e)))) h += toSplice(e.t === 'clo' ? '' : e.id, e.t === 'clo' ? e.id : '');      /* (beta 7.69, navigation 3) the riser closure (on its pole: the one the app adds) in the splicing details */
  if (e.t === 'cabin' && !S.room) h += '<div class="one">' + Sel('Kind', 'el.tr', e.tr ? '1' : '0', [['0', 'Cabin'], ['1', 'Telco room (in-building solution)']]) + '</div>';      /* (fix 47) */
  if (e.t === 'cabin' && !S.room) { const I = e.inside, n = I ? I.els.filter(q => q.t !== 'port' && q.t !== 'ac').length : 0; h += ('<p class="hint">' + (n ? 'Inside: ' + n + ' item' + (n === 1 ? '' : 's') + (routeGeom(I).sum.ugt > 0.05 ? ', ' + f1(routeGeom(I).sum.ugt) + ' m of cable' : '') + '. ' : '') + '<b>Inside</b>, at the top, opens the floor of the cabin to sketch: racks, the ODF at its rack units, the porthole and the indoor cable ladder. The app draws the inside view and puts it on the Details sheet. On the site plan and in the isometric the racks and the ODF show dashed, as seen through the cabin.</p><p class="hint"><b>Porthole:</b> the round blue handle on the wall of the cabin. Drag it along the walls; it snaps to the end of a cable ladder or of the UG fiber. A cable ladder drawn to the cabin stops at its wall, and what is sketched inside shows in grey.</p>').replace(/\bcabin\b/g, roomWord(e)); }
  if (e.t === 'cabin' && !S.room) h += cabinParts(e);      /* its doors and aircon units */
  if (e.t === 'odc' && !S.room) h += '<div class="one">' + Sel('Racks inside', 'el.bays', String(bayN(e)), [['1', 'One rack'], ['2', 'Two racks, side by side'], ['3', 'Three racks, side by side']]) + '</div>';      /* (14 Nov 17:00) */
  if (e.t === 'odc' && !S.room) { const sz = odcSize(e); h += '<div class="one">' + Sel(bayN(e) > 1 ? 'Size of the cabinet, ' + bayN(e) + ' racks' : 'Size of the cabinet', 'el.osize', sz, ODC_SIZES.map(q => [q[0], q[1] + ' · ' + f2(q[2] * bayN(e)) + ' × ' + f2(q[3]) + ' × ' + f2(q[4]) + ' m']).concat(sz ? [] : [['', 'Own size: the width, depth and height below']])) + '</div>'; }      /* beta 4.2 */
  if (e.t === 'odc' && !S.room) h += '<p class="hint">' + esc(rackSays(e)) + '. <b>Rack</b>, at the top, opens it: the cabinet with its door open, to set the rack units of its ODF. A cabinet that holds something goes on the Details sheet.</p>';
  if (e.t === 'rack') h += '<div class="one">' + Sel('Kind of rack', 'el.open', is2P(e) ? '2' : e.open ? '1' : '0', [['0', 'Closed cabinet, with doors'], ['1', 'Open rack (4-post): frame and posts only'], ['2', '2-post rack: two posts on floor feet']]) + '</div>';      /* (fix 47) (fix 48: the 2-post rack) */
  if (e.t === 'rack') h += '<p class="hint">' + esc(rackSays(e)) + '. ' + (is2P(e) ? 'Its front is the front of the posts, where the equipment is bolted.' : 'Its front is the side with the double line.') + ' Add an ODF or rack equipment: it goes into a rack by itself.</p>';
  h += '<div class="row">' + '<div class="lbleye">' + F('Label on the drawing', 'el.name', e.name, TXT + ' placeholder="' + esc(elLabel(S, Object.assign({}, e, { name: '' }))) + '"') + eyeBtn(e.id) + '</div>' + Sel('Status', 'el.st', e.st, [['E', 'Existing'], ['P', 'Proposed']]) + '</div>';
  if (pedCan(e)) { h += '<div class="one">' + Sel('Riser on', 'el.post', postOf(e) || '', [['', 'The pole (standard)'], ['C', 'Concrete service entrance post, built-in conduits'], ['G', 'Concrete service entrance post, G.I. pipe on its face']]) + '</div>';      /* (beta 7.22, entrance post) the building owner's post in place of the riser pole */
    if (postOf(e)) h += '<div class="one">' + Sel(postOf(e) === 'G' ? 'G.I. pipes, side by side' : 'Built-in conduits', 'el.pipes', String(postN(e)), [1, 2, 3, 4, 5, 6].map(n => [String(n), String(n)])) + '</div><p class="hint">A concrete service entrance post, provided by the building owner in place of the riser pole: ' + (postOf(e) === 'G' ? '50 mm G.I. pipe strapped up its face, a weatherhead at the top' : 'the cable goes up inside it and out at its top') + '. No U-guard, no concrete encasement. Existing or proposed: its Status; its width and height below.</p>'; }
  if (pedCan(e) && !postOf(e)) h += '<div class="one">' + Sel('Where the UG cable comes up', 'el.ped', pedOf(e) || '', [['', 'G.I. riser pipe (standard)'], ['P', 'Pedestal box, proposed'], ['E', 'Pedestal box, existing']]) + '</div>';      /* (fix 47) */
  if (e.t === 'exit') h += '<div class="one">' + Sel('Exit conduit', 'el.conc', exitBare(e) ? '0' : '1', [['1', 'Concrete encasement'], ['0', 'Conduits only, no concrete']]) + '</div>';      /* (beta 7.16, CEF drawing) */
  h += '<div class="row">' + F('From left ' + sd + ' (m)', 'el.gl', f2(b[0])) + F('From right ' + sd + ' (m)', 'el.gr', f2(L - b[2])) + '</div><div class="row">' + F('From bottom ' + sd + ' (m)', 'el.gb', f2(b[1])) + F('From top ' + sd + ' (m)', 'el.gt', f2(W - b[3])) + '</div>';
  h += '<div class="row">' + (postOf(e) ? F('Post width (m)', 'el.w', e.w) : T.rd ? F('Diameter (m)', 'el.w', e.w) : sq ? F(e.t === 'guy' ? 'Mast face width (m)' : 'Base width, leg to leg (m)', 'el.w', e.w) : F('Width (m)', 'el.w', e.w) + (e.t === 'port' ? '' : F('Depth (m)', 'el.d', e.d)));
  h += T.g === 'tower' ? F('Tower height (m)', 'el.th', e.th) : F('Height (m)', 'el.h', e.h); const stairsH = e.t === 'pad' && !S.room ? padStairs(e) : '';      /* beta 4.2 */
  if (e.t === 'pad' && !S.room) h += '<div class="full">' + Sel('Exit pipe built in', 'el.xp', String(clamp(Math.round(num(e.xp, 0)), 0, 2)), [['0', 'None'], ['1', 'One 114.3 mm pipe'], ['2', 'Two 114.3 mm pipes, one spare']]) + '</div>';      /* (14 Nov 17:00) the whole width, so that its words show on a phone */
  if (e.t === 'guy') h += F('Guy anchors, from mast (m)', 'el.ar', e.ar);
  if (hasLad(e)) h += Sel('Ladder on the tower', 'el.lad', e.lad == null || e.lad === '' ? 'auto' : String(e.lad), [['auto', 'Where the cable ladder arrives']].concat(towerHull(e).map((q, i) => [String(i), 'Side ' + (i + 1)]), [['none', 'No ladder']]));
  if (e.t === 'odf') h += F('Size', 'el.size', e.size, TXT);
  if (e.t === 'dnap') h += F('Size', 'el.size', e.size, TXT + ' placeholder="for example 12C"');      /* (14 Nov 17:00) */
  if (e.t === 'sbox') h += Sel('Type', 'el.ty', e.ty || '', [['', 'Own size']].concat(Object.keys(SBOX).map(k => [k, k + ': ' + (k[0] === 'A' ? 'vertical' : 'horizontal') + ', conduit ' + f0(SBOX[k].cd * 1000) + ' mm deep'])));
  if (e.dp != null) h += F('Depth below ground (m)', 'el.dp', e.dp);
  if (e.z != null) h += F(e.t === 'port' ? 'Its middle above the floor (m)' : e.t === 'ac' ? 'Its bottom above the floor (m)' : e.t === 'dnap' ? 'Its bottom above the ground (m)' : 'Height above ground (m)', 'el.z', e.z);
  if (!T.rd && e.t !== 'port' && e.t !== 'ac') h += F('Turned (°)', 'el.rot', e.rot, 'type="number" step="5" inputmode="decimal"');
  return h + '</div>' + stairsH + (e.t === 'pad' && !S.room ? '<p class="hint">' + (num(e.xp, 0) > 0 ? '<b>Exit pipe built in:</b> a UG cable that comes to the cabinet on this pad stays in the ground and comes up through the pipe in the pad, into the base of the cabinet. No riser pipe is needed there.' : 'Has the pad its own exit pipe? Set <b>Exit pipe built in</b> and the UG cable comes up through the pad.') + '</p>' : '') + stdHint(e) + (e.t === 'ac' ? '<p class="hint">The outdoor unit stands outside the wall nearest to where you drag it. The cabin on the site plan shows it on the same wall. Delete it to have none.</p>' : '') + (hasLad(e) ? '<p class="hint">The tower has one ladder. A cable ladder that reaches the tower joins it. To put it somewhere else, pick a side here, or drag the green handle at its foot in the isometric.</p>' : '') + (e.t === 'port' ? portHint(e) : '') + (inRack(e) ? '<p class="hint">It is not in a rack. Drag it onto a rack' + (S.room ? '' : ' or an outdoor cabinet') + ' on the plan and it goes in.</p>' : '') + '</div>';
}
function tabEls(only) {
  const e = sel && sel.k === 'el' ? elById(sel.id) : null, ld = sel && sel.k === 'run' ? runById(sel.id) : null, gt = !S.room && sel && sel.k === 'gate' ? S.gates[sel.i] : null; let h = '';
  if (e) h += inspector(e);
  else if (gt) h += gateBox(sel.i, gt);
  else if (ld) {
    const K = RUNS[ld.kind];
    h += '<div class="insp"><div class="insp-h"><b>' + esc(K.n) + '</b><span class="ibs">' + (ld.hid ? IB('it-eye', 'eye', 'Show', 'Hidden on the drawings and the sheets. Tap to show it again.', 'pri', ' data-kind="run" data-id="' + ld.id + '"') : IB('run-more', 'pen', 'Draw', 'Draw more of it')) + IB('del', 'bin', 'Delete', 'Delete it', 'd') + '</span></div>' + (ld.hid ? hidBar(null) : '');      /* (15 Nov) */
    h += '<div class="row">' + Sel('Kind', 'run.kind', ld.kind, (S.room ? ['ladder', 'part'] : Object.keys(RUNS).filter(k => !RUNS[k].room)).map(k => [k, RUNS[k].n])) + Sel('Status', 'run.st', ld.st, [['E', 'Existing'], ['P', 'Proposed']]) + '</div>';
    h += '<div class="row">' + '<div class="lbleye">' + F('Label on the drawing', 'run.name', ld.name, TXT + ' placeholder="' + esc(K.cap) + '"') + eyeBtn(ld.id) + '</div>' + F(ld.kind === 'conduit' ? 'Size of one pipe (m)' : ld.kind === 'part' ? 'Thickness (m)' : 'Width (m)', 'run.w', ld.w, 'type="number" step="0.01" inputmode="decimal"') + '</div>';
    if (ld.kind === 'ladder') h += '<div class="row">' + Sel('Mounting', 'run.mount', isWallLad(ld) ? 'wall' : '', [['', 'Standing'], ['wall', 'On the wall']]) + '<span></span></div>';      /* 2.45.1 / beta 6.9 */
    if (ld.kind !== 'part') h += '<div class="row">' + (ld.kind === 'trench' ? F('Depth of the excavation (m)', 'run.dp', ld.dp == null ? UGD : ld.dp) + '<span></span>' : ld.kind === 'ladder' ? F(S.room || isWallLad(ld) ? 'Height above the floor (m)' : ladBase(S, ld) > 0.005 ? 'Height above the base pad (m)' : 'Height above ground (m)', 'run.z', ld.z) + '<span></span>' : F('Height above ground (m), 0 = buried', 'run.z', ld.z) + (buried(ld) ? F('Depth below ground (m)', 'run.dp', ld.dp == null ? UGD : ld.dp) : '<span></span>')) + '</div>';
    h += '<p class="hint">Length ' + f1(runLen(ld)) + ' m. Drag its points on the plan.' + (ld.kind === 'part' ? ' A wall from floor to ceiling. An end dragged near a wall of the cabin goes onto it. The cable is not stopped by it.' : ld.kind === 'ladder' ? (isWallLad(ld) ? ' On the wall: the same ladder turned flat onto the nearest wall, its rails one above the other (at its height above the floor and ' + f2(num(ld.w, RUNS.ladder.w)) + ' m higher), its rungs upright, held by clips; its outer face ' + f2(LADWALL.off + LADWALL.d / 2) + ' m off the wall (beta 7.2 / 2.45.3).' : '') + (S.room ? ' The cable lies on the ladder at the ladder\'s own height. ' + (isWallLad(ld) ? '' : 'Indoors the ladder hangs from the ceiling. ') + 'Start it on the porthole and end it over the rack.' : ' The UG fiber lies on a ladder at the ladder\'s own height. A ladder that reaches a lattice tower joins the tower\'s own ladder. One that ends on the porthole of a cabin carries the cable to it.') : ' The UG fiber that is drawn along it runs in it, at its depth.' + (ld.kind === 'conduit' ? ' It is drawn as two pipes, green on top of black, as the standard has it (2 runs of 50 mm HDPE); the cable goes in the black one.' : '')) + '</p></div>';
  }
  else if (S.room) h += '<p class="hint">What is in the room. To add an item, tap the + icon over the drawing, then tap the plan where it stands. An ODF or rack equipment goes into a rack by itself; drag it up or down in the isometric to set its rack units. The porthole and an aircon unit go to the wall nearest to where you drag them; the aircon stands outside it. Doors are set in the form of the ' + RW() + ' (Menu, then ' + RWc() + ').</p>';
  else h += '<p class="hint">What is on the plan. Tap a row to edit that item; the eye hides it on the drawings and the sheets, or shows it again; the bin deletes it. To add an item, tap the + icon over the drawing, then tap the plan where it stands. Tap anything on the plan or on the isometric to edit it. Items that belong together snap together: an ODF into its cabinet, a closure onto a pole or into a hand hole, a hand hole or service box onto a conduit, trench or underground cable. Every name on the drawing is a label you can drag and retype: tap it, or tap it a second time when it is written on its item.</p>';
  if (only && (e || gt || ld)) return h;      /* (19:25) what is picked: its form alone */
  /* (14 Nov) the buttons that add an item are gone from here: they were the same as the + icon over the drawing */
  { const nh = hidCount(S);
    const acts = (kind, q, nm) => { if (VIEW) return ''; const hv = kind === 'el' ? hidEl(S, q) : !!q.hid, hs = kind === 'el' && hv ? rackHost(S, q) : null, ho = hs && hs.hid ? hs : null;      /* (15 Nov) an item hidden with its rack: the eye shows the rack, and it with it */
      return '<button type="button" class="lib" data-a="it-eye" data-kind="' + kind + '" data-id="' + q.id + '" aria-pressed="' + (hv ? 'false' : 'true') + '" aria-label="' + (hv ? 'Show ' : 'Hide ') + esc(nm) + '" title="' + (ho ? 'Hidden with ' + esc(elLabel(S, ho)) + '. Tap to show it again.' : hv ? 'Hidden: not on the drawings or the sheets. Tap to show it again.' : 'Shown. Tap to hide it on the drawings and the sheets.') + '">' + ico(hv ? 'eyeoff' : 'eye') + '</button><button type="button" class="lib d" data-a="it-del" data-kind="' + kind + '" data-id="' + q.id + '" aria-label="Delete ' + esc(nm) + '" title="Delete it. Undo brings it back.">' + ico('bin') + '</button>'; };
    h += '<h3>On the plan (' + (S.els.length + S.runs.length) + ')' + (nh ? ' · ' + nh + ' hidden' : '') + '</h3>';
    for (const q of S.els) { const nm = q.name || tyOf(q).n; h += '<div class="lirow' + (hidEl(S, q) ? ' hid' : '') + '"><button class="li" data-a="sel" data-kind="el" data-id="' + q.id + '"' + (e === q ? ' aria-current="true"' : '') + '><i class="dot ' + (q.st === 'P' ? 'P' : TYPES[q.t].g === 'tower' ? 'T' : '') + '"></i><b>' + esc(nm) + '</b><span>' + (rackHost(S, q) ? uText(rackSlots(S, rackHost(S, q)).find(k => k.e === q) || { u: 1, ru: 1 }) : f1(q.x) + ', ' + f1(q.y)) + '</span></button>' + acts('el', q, nm) + '</div>'; }
    for (const q of S.runs) { const nm = q.name || RUNS[q.kind].n; h += '<div class="lirow' + (q.hid ? ' hid' : '') + '"><button class="li" data-a="sel" data-kind="run" data-id="' + q.id + '"' + (ld === q ? ' aria-current="true"' : '') + '><i class="dot ' + (q.st === 'P' ? 'P' : q.kind === 'ladder' ? 'L' : '') + '"></i><b>' + esc(nm) + '</b><span>' + f1(runLen(q)) + ' m</span></button>' + acts('run', q, nm) + '</div>'; }
    if (!S.els.length && !S.runs.length) h += '<p class="hint">Nothing yet. Tap the + icon over the drawing, pick an item, then tap the plan where it stands.</p>'; }
  return h;
}
function tabRoute() {
  const R = RT(), g = routeGeom(S), CB = cables(S), P = g.parts[cabN] || g.parts[0], s = P.sum, many = CB.length > 1;
  let h = '<p class="hint">Two fibers make one cable run. <b>AE</b> comes in on poles from outside and ends on the riser pole. <b>UG</b> starts on that pole, goes down the riser pipe, runs in the trench or conduit and on the cable ladder, and ends on the ODF. They meet in the closure on the pole. A plan can hold more than one cable: each is drawn on its own.</p>';
  if (many || cableDrawn(R)) {      /* (14 Nov) the cables of the plan */
    h += '<div class="cabs" role="group" aria-label="The cables of the plan">' + CB.map((q, k) => '<button type="button" class="b s" data-a="cab-go" data-k="' + k + '" aria-pressed="' + (k === cabN ? 'true' : 'false') + '">Cable ' + (k + 1) + '<small>' + esc(cableDrawn(q) ? [q.ae.pts.length > 1 ? 'AE' : '', q.ug.pts.length > 1 ? 'UG ' + f1(g.parts[k].sum.ugt) + ' m' : ''].filter(Boolean).join(' · ') : 'not drawn') + '</small></button>').join('') + (VIEW ? '' : '<button type="button" class="b s" data-a="cab-new">' + ico('plus') + 'New cable</button>') + '</div>';
    if (many) h += '<p class="hint">Cable ' + (cabN + 1) + ' is picked: what follows is its form, and the FOC tool goes on with it. <b>New cable</b> starts one that is not joined to another.</p>'; }
  if (!VIEW) { const has = R.ae.pts.length + R.ug.pts.length > 0, on = pen && mode === 'route';      /* beta 4.2: one line for both fibers */
    h += '<div class="btns">' + (on ? '<button class="b p" data-a="route-done">' + ico('ok') + 'Done</button><button class="b" data-a="route-undo"' + (penStart || penN || has ? '' : ' disabled') + '>' + ico('undo') + 'Undo</button>' : '<button class="b p" data-a="route-pen">' + ico('foc') + (has ? 'Draw more' : many ? 'Draw cable ' + (cabN + 1) : 'Draw the FOC') + '</button>') + (has ? '<button class="b" data-a="route-new">' + ico('bin') + 'Start again</button>' : '') + (many ? '<button class="b d" data-a="cab-del">' + ico('bin') + 'Delete cable ' + (cabN + 1) + '</button>' : '') + '</div>';
    h += '<p class="hint"><b>One line for both fibers.</b> Start where the cable comes from, pass the riser pole and end on the ODF: drag along the way, or tap the points. The app takes in the poles, hand holes and exit conduits the line passes. <b>Auto:</b> what runs along a trench, a conduit or a cable ladder is underground (UG), from the riser pole on; what comes before is aerial (AE); with nothing drawn under it, all of it is aerial. <b>AE</b> or <b>UG</b> over the drawing: what you draw next is that cable, whatever it runs along. A right-click, or Undo last, takes the last piece off.</p>'; }
  for (const n of g.notes) h += '<div class="warn">' + esc(n) + '</div>';
  for (const b of g.bare || []) h += '<div class="warn">The UG cable comes out of the ground ' + f1(b.at[0]) + ' m from the left and ' + f1(b.at[1]) + ' m from the bottom, and no exit conduit is drawn there. If there is one on site: Add, Exit conduit, and put it there.' + (S.els.some(e => e.t === 'pad' && (inPoly(b.at, elPoly(e)) || elPoly(e).some((q, i, P) => distSeg(b.at, q, P[(i + 1) % P.length]) < 0.3))) ? ' If the base pad there has its exit pipe built in: pick the pad and set <b>Exit pipe built in</b>; the cable then comes up through the pad.' : '') + '</div>';      /* (19:25: the app no longer makes one up) */
  for (const w of g.warn) h += '<div class="warn">UG leg ' + (w.leg + 1) + ' runs through ' + esc(w.names.join(', ')) + '. Move a point or change the run.</div>';
  if (P.via) h += '<div class="note">The UG fiber goes ' + esc(viaSay(P.via)) + '. Inside: ' + f1([P.via].concat(P.via.thru || []).reduce((t, w) => t + w.len, 0)) + ' m.</div>';      /* (beta 7.16, CEF drawing: in every cabin it goes through) */      /* 2.45.1 / beta 6.9 */
  if (P.join && P.join.pole) h += '<div class="note">AE and UG meet on the riser pole. The closure stands on the pole above the loop holder, its cable ports ' + f1(P.join.z) + ' m above the ground' + (P.join.auto ? ' (the app drew it)' : '') + '. The UG cable comes up the G.I. pipe and the U-guard to it.</div>';
  for (const f of ['ae', 'ug']) {
    const Q = R[f], n = Q.pts.length, on = mode === 'route' && fib === f && !pen;
    h += '<h3>' + (many ? 'Cable ' + (cabN + 1) + ' · ' : '') + (f === 'ae' ? 'AE fiber (aerial)' : 'UG fiber (underground)') + '</h3><div class="btns">';
    h += on ? '<button class="b p" data-a="route-done">Done drawing</button><button class="b" data-a="route-undo"' + (n ? '' : ' disabled') + '>Remove last point</button>' : '<button class="b p" data-a="route-draw" data-f="' + f + '">' + (n ? 'Add more points' : 'Draw the ' + f.toUpperCase() + ' fiber') + '</button><button class="b" data-a="route-clear" data-f="' + f + '"' + (n ? '' : ' disabled') + '>Clear</button>';
    h += '</div><p class="hint">' + (f === 'ae' ? 'Start outside the site, where the cable comes from. Tap each pole. Finish on the riser pole. The arrow and the note go at the outside end.' : 'Start on the riser pole. Tap along the trench or conduit, then along the ladder, and finish on the ODF. Into a cabin: tap the exit conduit, the porthole, the cable ladder and the rack, or only the rack: the fiber comes up the exit conduit at the wall, goes through the porthole, runs along the ladder at its height and goes into the ODF at its rack units. Through one cabin into another: tap the portholes and ladders on the way, or only the ODF: it goes in by one porthole, along the ladder inside, out by another, along the ladder between the cabins, and on. Each cable goes through a porthole by a hole of its own. The fiber follows what it is drawn on: it lies in the trench at its depth and on the ladder at its height, corners and all. Two conduits or trenches that meet in a hand hole or service box carry it through both. A point snaps onto an ODF, also one inside a cabin, and onto a closure: the cable goes into a closure at its entrance.') + '</p>';
    h += '<div class="row">' + Sel('Cable', 'route.' + f + '.cable', Q.cable, CABLES.map(c => [c, c])) + (f === 'ae' ? F('Aerial cable height (m)', 'route.aerialH', S.route.aerialH) : F('Rise into an ODF that is not in a rack (m)', 'route.endRise', S.route.endRise)) + '</div>';
    if (f === 'ae') h += '<div class="one">' + F('Note at the outside end', 'route.note', R.note, TXT) + '</div>';
    Q.pts.forEach((p, i) => {
      h += '<div class="leg"><span class="n">' + (i + 1) + '</span>' + (f === 'ae' ? '<select data-k="pt.' + i + '.loop" aria-label="Loop at AE point ' + (i + 1) + '">' + (cloOnPole(S, P, [p.x, p.y]) ? [[0, 'Loop at the closure: ' + f2(cloLoopLen(R)) + ' m, on its holder'], [-1, 'No loop here']] : [[0, 'No loop here']]).concat([10, 15, 20, 30, 50].map(v => [v, v + ' m loop here'])).map(q => '<option value="' + q[0] + '"' + (num(p.loop, 0) === q[0] ? ' selected' : '') + '>' + q[1] + '</option>').join('') + '</select>' : '<small>' + f1(p.x) + ' m from left, ' + f1(p.y) + ' m from bottom</small>') + '<span></span><button class="b s ic d" data-a="pt-del" data-f="' + f + '" data-i="' + i + '" aria-label="Remove ' + f.toUpperCase() + ' point ' + (i + 1) + '">×</button></div>';
      if (i + 1 < n) {
        const parts = P.legs.filter(l => l.f === f && l.i === i), len = parts.reduce((a, l) => a + r1w(l.len), 0);      /* beta 6.6: as the plan writes each piece */
        if (f === 'ae') h += '<div class="leg"><span class="bar2"></span><small>Aerial, pole to pole</small><span class="len">' + f1(len) + ' m</span><span></span></div>';
        else { const t = (Q.legs[i] || {}).type || 'auto', now = Array.from(new Set(parts.map(l => LEG[l.type].n.toLowerCase()))).join(', '); h += '<div class="leg"><span class="bar2"></span><select data-k="leg.' + i + '" aria-label="Run of UG leg ' + (i + 1) + '"><option value="auto"' + (t === 'auto' ? ' selected' : '') + '>App decides: ' + esc(now || 'new conduit') + '</option>' + Object.keys(LEG).filter(k => k !== 'aerial').map(k => '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + LEG[k].n + '</option>').join('') + '</select><span class="len">' + f1(len) + ' m</span><span></span></div>'; }
      }
    });
  }
  if (s.total > 0.05) {
    const row = (a, v) => v > 0.05 ? '<tr><td>' + a + '</td><td class="r">' + f1(v) + ' m</td></tr>' : '', tot = (a, v) => '<tr class="tot"><td>' + a + '</td><td class="r">' + f1(v) + ' m</td></tr>';
    h += '<h3>Cable length' + (many ? ' · cable ' + (cabN + 1) : '') + '</h3><table class="t">' + row('AE, pole to pole', s.aerial) + row('AE loops (' + s.nloop + ')', s.loop) + (s.ae > 0.05 ? tot('Total FOC AE', s.ae) : '') + ['ug', 'xug', 'ladder', 'open', 'liquid', 'wall'].map(k => row('UG: ' + LEG[k].n.toLowerCase(), s[k])).join('') + row('UG: up and down (riser, exit conduit, drops)', s.vert) + row('UG: inside the cabin, porthole to ODF', s.inside) + row('UG: span length allowance (' + ALLOW_PCT + ' %, the app\'s Plan style › Cables)', s.allow) + (s.ugt > 0.05 ? tot('Total FOC UG', s.ugt) : '') + '</table>';      /* (2.45.1 / beta 6.9: + the allowance) */
    h += '<p class="hint">The app adds the up-and-down parts itself: up the riser pipe to the closure, out of the ground at an exit conduit, down into the cabinet. Buried runs are measured at their depth.</p>';
  }
  if (many && g.sum.total > 0.05) h += '<p class="hint"><b>All ' + g.parts.filter(q => q.sum.total > 0.05).length + ' cables:</b> FOC AE ' + f1(g.sum.ae) + ' m · FOC UG ' + f1(g.sum.ugt) + ' m.</p>';
  return h;
}
function tabPhotos() {
  let h = '<p class="hint">Take a site picture with the camera of the app, or add pictures from the gallery, then <b>tap on the plan what it shows</b>. The app marks it there and puts the picture beside both drawings, its arrow on the tap. Drag a picture, or the tip of its arrow, to adjust. The eye buttons take a picture off a drawing.</p>' + (VIEW ? '' : '<div class="btns"><button class="b p" data-a="photo-take">' + ico('cam') + 'Take a photo</button>' + (HOST && HOST.addPicture ? '<button class="b s" data-a="photo-pick">' + ico('img') + 'From the gallery</button>' : '') + '</div>');
  if (photoNote) h += '<div class="warn">' + esc(photoNote) + '</div>';

  S.photos.forEach((p, i) => {
    const tb = Math.round(((num(p.dir, 0) + num(S.site.bearing, 0)) % 360 + 360) % 360);
    h += '<div class="ph">' + (IMG[p.id] ? '<img src="' + IMG[p.id] + '" alt="Photo ' + (i + 1) + '">' : `<div class="noimg">picture not on this ${DW}</div>`) + '<div><div class="n">Photo ' + (i + 1) + (p.placed ? '' : ' · not on the plan yet') + '</div><div class="one">' + F('Caption', 'photo.' + p.id + '.cap', p.cap, TXT + ' placeholder="What it shows"') + '</div>';
    h += '<div class="one">' + F('Title on the drawing', 'photo.' + p.id + '.title', p.title != null ? p.title : 'PHOTO ' + (i + 1), TXT + ' placeholder="no title"') + '</div>';      /* beta 4.2: it can be changed, or cleared for none */
    if (p.placed) h += '<div class="one">' + F('Camera faced (° from true north)', 'photo.' + p.id + '.dir', tb, 'type="number" step="5" min="0" max="360" inputmode="decimal"') + '</div>';
    if (p.from === 'gallery') h += '<div class="n" style="font-weight:400">From the gallery</div>';
    h += '<div class="btns"><button class="b s" data-a="photo-place" data-id="' + p.id + '">' + (p.placed ? 'Point it again' : 'Point it on the plan') + '</button><button class="b s d" data-a="photo-del" data-id="' + p.id + '">Remove</button></div>';
    h += '<div class="btns"><button class="b s" data-a="pic-on" data-v="t" data-id="' + p.id + '" aria-pressed="' + (p.ct ? 'true' : 'false') + '">' + ico(p.ct ? 'eye' : 'eyeoff') + 'On the top view</button><button class="b s" data-a="pic-on" data-v="i" data-id="' + p.id + '" aria-pressed="' + (p.ci ? 'true' : 'false') + '">' + ico(p.ci ? 'eye' : 'eyeoff') + 'On the isometric</button>' + (p.placed ? '<button class="b s" data-a="pin-on" data-id="' + p.id + '" aria-pressed="' + (p.pin === false ? 'false' : 'true') + '">' + ico(p.pin === false ? 'eyeoff' : 'eye') + 'Its number on the plan</button>' : '') + '</div>';
    if (p.ct || p.ci) h += '<div class="one">' + Sel('Size of the picture on the drawing', 'photo.' + p.id + '.pw', String(picSz(p)), [['20', 'Small'], ['30', 'Medium'], ['42', 'Large']]) + '</div>';
    h += '</div></div>';
  });
  return h;
}
function tabTable() {
  let h = '<p class="hint">This table fills itself from the sketch. It goes on the isometric sheet.</p><table class="t"><tr><th>No.</th><th>List of activity</th><th>Type</th><th>Qty</th><th>Length</th></tr>';
  cefTable(S).forEach((r, i) => { h += '<tr><td>' + (i + 1) + '</td><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="r">' + esc(r[2]) + '</td><td class="r">' + esc(r[3]) + '</td></tr>'; });
  /* (stage 36, item 133) the owner, on the lines under this table (CABLE n UG FOC = … m RUN + … m UP AND DOWN …): "remove". The rows keep their lengths; how a UG
     length is made up is in the Route tab's Cable length, and that the AE cable is counted in the As-Plan is said in the hint below (stage 35 took them off the sheets). */
  return h + '</table><p class="hint" style="margin-top:10px">How it counts: AE and UG are two cables, each with its own length.' + (routeGeom(S).sum.ae > 0.05 ? ' The AE cable is counted in the As-Plan, not in this table.' : '') + ' An ODF inside a cabin is counted with the others, and cable drawn inside a cabin is part of the UG length.' + (ALLOW_PCT ? ' The UG length has the span length allowance of the app, ' + ALLOW_PCT + ' % (Plan style › Cables), added once to each UG cable.' : '') + ' Each proposed riser pole brings one concrete encasement. The closure where the two cables meet is counted even when the app drew it. G.I. riser pipe is the pipe up the pole, from the ground to the closure. Loop holders are the loops on the AE fiber; loops in hand holes and service boxes are taken as given and are not drawn. Exit conduits are the ones you placed plus the ones the app adds where the UG cable comes out of the ground. Open trench conduit is the UG fiber in new conduit, plus any proposed conduit, encasement or trench drawn where the fiber does not run.</p>';      /* (2.45.1 / beta 6.9: the allowance said) */
}
function checks() {
  const c = [], s = S.site, g = geo(S), rg = routeGeom(S), np = S.photos.filter(p => !p.placed).length;
  c.push(s.name && s.id ? [1, 'Site name and ID are filled in.'] : [0, 'Site name or ID is empty. That box of the title block will be blank.']);
  c.push(g ? [1, 'Coordinates are set, taken at the ' + g.at.toLowerCase() + '.'] : [0, 'No coordinates. The ZIP will have no KML.']);
  if (g && g.fallback) c.push([0, 'No tower on the plan, so the coordinates are taken at the bottom-left corner.']);
  c.push(S.els.some(e => TYPES[e.t].g === 'tower') ? [1, 'A tower is on the plan.'] : [0, 'No tower on the plan.']);
  { const nd = rg.parts.filter(p => p.sum.total > 0.05).length, w = nd > 1 ? ' (' + nd + ' cables)' : '';      /* (14 Nov) */
    c.push(rg.sum.ae > 0.05 ? [1, 'AE fiber drawn: ' + f1(rg.sum.ae) + ' m with loops' + w + '.'] : [0, 'No AE fiber drawn.']);
    c.push(rg.sum.ugt > 0.05 ? [1, 'UG fiber drawn: ' + f1(rg.sum.ugm) + ' m' + w + '.'] : [0, 'No UG fiber drawn.']); }      /* (2.45.1 / beta 6.9: as drawn, without the allowance) */
  for (const n of rg.notes) c.push([0, n]);
  for (const w of rg.warn) c.push([0, 'UG leg ' + (w.leg + 1) + ' runs through ' + w.names.join(', ') + '.']);
  if (cables(S).some(q => q.ug.pts.length > 1) && !S.els.some(e => e.t === 'odf' || (e.t === 'cabin' && e.inside && e.inside.els.some(q => q.t === 'odf')))) c.push([0, 'No ODF on the plan for the UG fiber to end on.']);
  { const d = details(S); c.push(d.length ? [1, 'Details sheet: ' + d.map(q => q.title.toLowerCase()).join('; ') + '.'] : [0, 'No details sheet: no cabin has anything sketched inside, and no outdoor cabinet holds an ODF.']); }
  c.push(S.photos.length ? [np ? 0 : 1, S.photos.length + ' photo' + (S.photos.length === 1 ? '' : 's') + (np ? ', ' + np + ' not marked on the plan.' : ', all marked on the plan.')] : [0, 'No photos added.']);
  { const H = hidList(false), ni = H.rows.filter(r => r.g === 'it').length, nn = H.rows.filter(r => r.g === 'nm').length;      /* (14 Nov; 15 Nov: names too, and the way back is the orange eye button) */
    if (ni || nn) c.push([0, [ni ? ni + (ni === 1 ? ' item' : ' items') : '', nn ? nn + (nn === 1 ? ' name' : ' names') : ''].filter(Boolean).join(' and ') + ' hidden: not on the sheets' + (ni ? '. Hidden items still count in the table' : '') + '. Tap the orange eye over the drawing to show ' + (ni + nn === 1 ? 'it' : 'them') + ' again.']); }
  if (S.sample) c.push([0, 'This is still the sample site. The sheets will say so.']);
  return c;
}
function tabExport() {
  const libs = typeof PDFLib !== 'undefined', can = dlReady && dl && libs && !busy, e = HOST && HOST.exporter ? HOST.exporter() : {};
  let h = '<h3>Before you export</h3><ul class="chk">' + checks().map(c => '<li' + (c[0] ? '' : ' class="w"') + '>' + esc(c[1]) + '</li>').join('') + '</ul>';
  /* beta 6.7 (UX step 3): the same three as the toolbar's Export: PDF · AutoCAD (DXF) · Both (ZIP) (were Save PDF only, Save DXF only, Save ZIP) */
  h += '<div class="btns"><button class="b" data-a="export-pdf"' + (can ? '' : ' disabled') + '>PDF</button><button class="b" data-a="export-dxf"' + (dlReady && dl && !busy ? '' : ' disabled') + '>AutoCAD (DXF)</button><button class="b p" data-a="export-zip"' + (can ? '' : ' disabled') + '>Both (ZIP)<small style="display:block;font-weight:500">DXF + PDF + KML + photos</small></button></div>';
  if (!libs) h += '<div class="warn">The PDF tool of the app did not load. Close the CEF plan and open it again.</div>';
  if (msg) h += '<div class="' + msg.c + '" role="status">' + esc(msg.t) + '</div>';
  h += '<p class="hint">Exported by ' + esc([e.name, e.mobile, e.email].filter(Boolean).join(' · ') || 'you') + '. It is written on every sheet and in the files.</p>';
  h += signBox();
  h += dxfBox();
  h += '<h3>In the ZIP</h3><table class="t"><tr><td>DXF</td><td>The sheets side by side on the Model tab (1 unit = 1 m), a layout tab for each sheet, the photos and logos attached.</td></tr><tr><td>PDF</td><td>Every sheet on A3, with the photos.</td></tr><tr><td>KML</td><td>To check the place in Google Earth.</td></tr><tr><td>Photos</td><td>Numbered as on the plan.</td></tr><tr><td>Logos</td><td>The pictures of the two logo boxes.</td></tr><tr><td>Sketch file</td><td>To open the sketch here again.</td></tr></table>';
  h += '<p class="hint" style="margin-top:8px">Check the Sheets view first to see what you will get.</p>';
  if (!VIEW) h += '<h3>Open a saved sketch</h3><div class="btns"><label class="b filebtn">Choose a sketch file (.json)<input type="file" accept=".json,application/json" data-k="open" hidden></label></div><p class="hint">It replaces the sketch on the screen. Undo brings yours back.</p>';
  return h;
}
/* beta 4.2 (22:24): the names on the sheet, as on the As-Plan drawing: one line with the three names, and Change opens the three fields */
let signOpen = false;
function signBox() {
  const g = APP.sign || {}, d = signOf(), L = [['by', 'Prepared by', APP.by || 'The person who exports'], ['chk', 'Checked by', APP.checkedBy || 'Blank, to sign by hand'], ['apr', 'Approved by', 'Blank, to sign by hand']];
  let h = '<h3>Names on the sheet</h3><div class="signl">' + L.map(q => '<span><small>' + q[1] + '</small><b>' + (d[q[0]] ? esc(d[q[0]]) : '<i>blank</i>') + '</b></span>').join('') + '<button type="button" class="b s" data-a="sign-edit" aria-expanded="' + (signOpen ? 'true' : 'false') + '">' + (signOpen ? 'Done' : 'Change') + '</button></div>';
  if (signOpen) h += L.map(q => '<div class="one">' + F(q[1], 'sign.' + q[0], g[q[0]] || '', TXT + ' maxlength="80" placeholder="' + esc(q[2]) + '"') + '</div>').join('');
  return h + `<p class="hint">The three names in the title block of every sheet. A name you type is kept on this ${DW} and used for every CEF plan you export. Left empty: Prepared by is the person who exports, Checked by is the coordinator who accepted the task, Approved by stays blank for a signature.</p>`;
}
const WALLS = [['S', 'Bottom (front)'], ['N', 'Top'], ['W', 'Left'], ['E', 'Right']];
/* inside a cabin: what this sketch is, and its door */
function tabRoom() {
  const c = cabinNow(), si = S.site; let h = '';
  h += '<div class="note">You are inside <b>' + esc(c ? elLabel(ROOT, c) : 'the cabin') + '</b>: ' + f1(si.L) + ' × ' + f1(si.W) + ' m, ' + f1(num(si.fh, 2.8)) + ' m high. The sketch is its floor from above. The bottom of the sketch is the front of the cabin.</div>';
  h += '<div class="btns"><button class="b p" data-a="back">Back to the site</button></div>';
  h += '<p class="hint"><b>Elements</b>: racks, the ODF and other rack equipment, the porthole, the indoor cable ladder. <b>Cable</b>: the cable from the porthole to the ODF. The isometric shows the room with the two walls nearest to you cut down; press <b>Turn</b> to look from another corner. To change the size of the room, go back and edit the cabin.</p>';
  h += '<h3>Door</h3>';
  S.gates.forEach((q, i) => { const hz = q.side === 'S' || q.side === 'N'; h += '<div class="row3">' + Sel('Wall', 'gate.' + i + '.side', q.side, WALLS) + F('From ' + (hz ? 'left' : 'bottom') + ' (m)', 'gate.' + i + '.off', q.off) + F('Width (m)', 'gate.' + i + '.w', q.w) + '<button class="b s ic d" data-a="gate-del" data-i="' + i + '" aria-label="Remove door">×</button></div>'; });
  h += '<div class="btns"><button class="b s" data-a="gate-add">Add a door</button></div><p class="hint">The cabin on the site plan gets its door on the same wall.</p>';
  return isTR(c) ? h.replace(/\bcabin\b/g, 'telco room') : h;      /* (fix 47) */
}
/* inside a cabin: the cable from the porthole to the ODF */
function tabCable() {
  const Q = S.route.ug, g = routeGeom(S), s = g.sum, n = Q.pts.length, on = mode === 'route'; let h = '';
  h += '<p class="hint">The cable inside the cabin. Start on the <b>porthole</b>, tap along the cable ladder, and finish on the <b>ODF</b> in its rack. The cable lies on the ladder, then comes down the front of the rack to the ODF at its rack units.</p>';
  { const v = n < 2 ? viaHere() : null; if (v) h += '<div class="note">The UG fiber of the site comes in here: ' + esc(viaSay(v)) + ', ' + f1(v.len) + ' m inside. It is drawn here as it runs; to change it, draw it on the site sketch.</div>'; }      /* 2.45.1 / beta 6.9 */
  for (const nt of g.notes) h += '<div class="warn">' + esc(nt) + '</div>';
  h += '<div class="btns">' + (on ? '<button class="b p" data-a="route-done">Done drawing</button><button class="b" data-a="route-undo"' + (n ? '' : ' disabled') + '>Remove last point</button>' : '<button class="b p" data-a="route-draw" data-f="ug">' + (n ? 'Add more points' : 'Draw the cable') + '</button><button class="b" data-a="route-clear" data-f="ug"' + (n ? '' : ' disabled') + '>Clear</button>') + '</div>';
  Q.pts.forEach((p, i) => {
    h += '<div class="leg"><span class="n">' + (i + 1) + '</span><small>' + f1(p.x) + ' m from left, ' + f1(p.y) + ' m from bottom</small><span></span><button class="b s ic d" data-a="pt-del" data-f="ug" data-i="' + i + '" aria-label="Remove cable point ' + (i + 1) + '">×</button></div>';
    if (i + 1 < n) { const parts = g.legs.filter(l => l.f === 'ug' && l.i === i); h += '<div class="leg"><span class="bar2"></span><small>' + esc(Array.from(new Set(parts.map(l => l.type === 'ladder' ? 'On the cable ladder' : 'In the open'))).join(', ')) + '</small><span class="len">' + f1(parts.reduce((a, l) => a + r1w(l.len), 0)) + ' m</span><span></span></div>'; }
  });
  if (s.ugt > 0.05) {
    const row = (a, v) => v > 0.05 ? '<tr><td>' + a + '</td><td class="r">' + f1(v) + ' m</td></tr>' : '';
    h += '<h3>Cable length inside</h3><table class="t">' + row('On the cable ladder', s.ladder) + row('In the open', s.open + s.ug + s.xug + s.liquid + s.wall) + row('Up and down', s.vert) + '<tr class="tot"><td>Inside the cabin</td><td class="r">' + f1(s.ugt) + ' m</td></tr></table>';
    h += '<p class="hint">This length is added to the UG cable of the site. On the site, end the UG fiber on the porthole of this cabin.</p>';
  }
  return isTR(cabinNow()) ? h.replace(/\bcabin\b/g, 'telco room').replace('Inside the cabin', 'Inside the telco room') : h;      /* (fix 47) */
}
/* one outdoor cabinet with its door open: its rack and what is mounted in it */
function tabFocus() {
  const c = elById(focus); if (!c) return ''; const K = rackOf(c), its = rackSlots(S, c).slice().sort((a, b) => (a.bay || 0) - (b.bay || 0) || b.u - a.u), e = sel && sel.k === 'el' ? elById(sel.id) : null, it = e ? its.find(q => q.e === e) : null;
  let h = '<div class="note"><b>' + esc(elLabel(S, c)) + '</b> with its door open. ' + (bayN(c) > 1 ? 'It has ' + bayN(c) + ' racks side by side, each of ' + K.n + ' units counted from the bottom.' : 'The rack has ' + K.n + ' units, counted from the bottom.') + '</div><div class="btns"><button class="b p" data-a="back">Back to the site</button></div>';
  if (it) h += inspector(e);
  if (bayN(c) > 1) { h += '<h3>Add to a rack</h3>'; for (let k = 0; k < bayN(c); k++) h += '<div class="pal pk"><b class="palk">Rack ' + (k + 1) + '</b><button class="b s" data-a="add" data-t="odf" data-bay="' + k + '">ODF</button><button class="b s" data-a="add" data-t="runit" data-bay="' + k + '">Rack equipment</button></div>'; }      /* (14 Nov 17:00) */
  else h += '<h3>Add to the rack</h3><div class="pal"><button class="b s" data-a="add" data-t="odf">ODF</button><button class="b s" data-a="add" data-t="runit">Rack equipment</button></div>';
  h += '<p class="hint">A new item takes the highest free place. Tap it on the drawing, then drag it up or down: it snaps to the free rack units, and its name on the side of the cabinet follows. <b>Turn</b> shows the cabinet from its other side.</p>';
  h += '<h3>In the rack (' + its.length + ')</h3>';
  for (const q of its) h += '<button class="li" data-a="sel" data-kind="el" data-id="' + q.e.id + '"' + (q.e === e ? ' aria-current="true"' : '') + '><i class="dot ' + (q.e.st === 'P' ? 'P' : '') + '"></i>' + esc(q.e.name || tyOf(q.e).n) + '<span>' + (bayN(c) > 1 ? 'Rack ' + (q.bay + 1) + ' · ' : '') + uText(q) + '</span></button>';
  if (!its.length) h += '<p class="hint">Nothing in the rack yet.</p>';
  const NUM2 = 'type="number" step="0.01" min="0.3" inputmode="decimal"';
  if (its.some(q => q.e.t === 'odf')) { const cb = c.cab || {}, pt = cabPort(S, c, routeGeom(S)), man = !pt.auto, wall = pt.f === 'L' || pt.f === 'R' || pt.f === 'K', np = Array.isArray(cb.path) ? cb.path.length : 0;
    h += '<h3>The cable to the ODF</h3><div class="row">' + Sel('It comes into the cabinet', 'odc.cabin', man ? pt.f : 'A', [['A', 'The app chooses' + (pt.auto ? ' (' + GLAND[pt.f].toLowerCase() + ')' : '')], ['B', GLAND.B], ['T', GLAND.T], ['L', GLAND.L], ['R', GLAND.R], ['K', GLAND.K]]) + '</div>';
    if (pt.f === 'B') h += '<p class="hint">The floor has a row of cable holes along each side wall. <b>Tap a hole</b> on the drawing and the cable goes through it; a red ring marks it. <b>Turn</b> shows the other row.</p>';
    else if (man) h += '<div class="row">' + (pt.f !== 'L' && pt.f !== 'R' ? F('Across, from the middle (m, left is −)', 'odc.cabu', r2(pt.lx), 'type="number" step="0.01" inputmode="decimal"') : '') + (pt.f !== 'K' ? F('Front to back, from the middle (m, front is −)', 'odc.cabv', r2(pt.ly), 'type="number" step="0.01" inputmode="decimal"') : '') + (wall ? F('Height above the foot (m)', 'odc.cabz', r2(pt.iz), 'type="number" step="0.01" min="0.08" inputmode="decimal"') : '') + '</div>';
    h += '<div class="btns">' + (cabDraw ? '<button class="b p" data-a="cab-draw">Done drawing</button><button class="b s" data-a="cab-undo"' + (np ? '' : ' disabled') + '>Take the last corner off</button>' : '<button class="b s" data-a="cab-draw">' + (np ? 'Add corners to the cable' : 'Draw the cable inside') + '</button>') + (np ? '<button class="b s" data-a="cab-auto">Let the app draw it</button>' : '') + '</div>';
    if (cabDraw) h += '<p class="hint"><b>Tap in the cabinet where the cable turns</b>, corner by corner, from where it comes in to the ODF. It is drawn on the front of the rack. A corner close to the line of another is set straight with it. Drag a corner (a small red ring) to move it.</p>';
    else if (np) h += '<p class="hint">The cable follows the ' + np + ' corner' + (np === 1 ? '' : 's') + ' drawn for it. Drag a corner (a small red ring) to move it.</p>';
    else h += '<div class="row">' + Sel('Inside, it runs up the', 'odc.cabside', cb.side === 'R' ? 'R' : '', [['', 'Left of the rack'], ['R', 'Right of the rack']]) + F('From that edge of the opening (m)', 'odc.caboff', cb.off == null ? '' : cb.off, 'type="number" step="0.01" min="0.01" inputmode="decimal" placeholder="set by the app"') + '</div>';
    h += '<p class="hint">Outside, the plan\'s cable is led to where it comes in. What the cabinet hides of the cable is dashed.</p>'; }
  { const sz = odcSize(c); h += '<h3>Size of the cabinet</h3><div class="row">' + Sel('Size', 'odc.size', sz, ODC_SIZES.map(q => [q[0], q[1] + ' · ' + f2(q[2]) + ' × ' + f2(q[3]) + ' × ' + f2(q[4]) + ' m']).concat(sz ? [] : [['', 'Own size']])) + F('Height (m)', 'odc.h', c.h, NUM2) + '</div><div class="row">' + F('Width (m)', 'odc.w', c.w, NUM2) + F('Depth, front to back (m)', 'odc.d', c.d, NUM2) + '</div><p class="hint">At this height the rack has ' + K.n + ' units. An item whose place is above them is shown at the nearest free units.</p>'; }
  return h + '<div class="one" style="margin-top:12px">' + F('Name of the cabinet on the drawing', 'odc.name', c.name, TXT + ' placeholder="' + esc(elLabel(S, Object.assign({}, c, { name: '' }))) + '"') + '</div>';
}
const TABS = { site: tabSite, els: tabEls, route: tabRoute, photos: tabPhotos, table: tabTable, export: tabExport };
const tabNow = () => focus ? tabFocus() : S.room && tab === 'site' ? tabRoom() : S.room && tab === 'route' ? tabCable() : TABS[S.room && !['site', 'els', 'route'].includes(tab) ? 'els' : tab]();
function panelFocused() { const a = document.activeElement; return !!a && panel.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); }
/* a label that is picked: what it says by itself, what the user typed, and the item it belongs to */
function labInfo(key) {
  const e = elById(key), r = runById(key);
  if (e) return { name: tyOf(e).n, cur: e.name || '', def: elLabel(S, Object.assign({}, e, { name: '' })), item: { k: 'el', id: key } };
  if (r) return { name: RUNS[r.kind].n, cur: r.name || '', def: runLabel(Object.assign({}, r, { name: '' })), item: { k: 'run', id: key } };
  if (key === 'ug' && S.room) return { name: 'Cable', cur: (S.lab.ug || {}).t || '', def: 'FOC UG' };
  if (/^in/.test(key)) for (const c of S.els) if (c.t === 'cabin' && c.inside) { const q = (c.inside.els || []).find(k => 'in' + k.id === key); if (q) return { name: tyOf(q).n + ' inside the ' + roomWord(c), cur: (S.lab[key] || {}).t || '', def: elLabel(c.inside, q) };
    const r = (c.inside.runs || []).find(k => 'in' + k.id === key); if (r) return { name: RUNS[r.kind].n + ' inside the ' + roomWord(c), cur: (S.lab[key] || {}).t || '', def: runLabel(r) }; }      /* (2.45.1 / beta 6.9: its cable ladder too) */
  { const mn = /^note(~.+)?$/.exec(key); if (mn) { const k = Math.max(0, cables(S).findIndex((q, i) => cableKey(S, i) === (mn[1] || ''))); return { name: 'Note at the outside end' + (cables(S).length > 1 ? ' · cable ' + (k + 1) : ''), cur: RTc(k).note || '', def: '' }; } }
  if (/^len/.test(key)) return { name: 'Measured length', fixed: 1 };
  if (/^loopb(\.[^~]+|\d+)(~.+)?$/.test(key)) return { name: 'Bands of the loop holder', cur: (S.lab[key] || {}).t || '', def: LOOPBAND };      /* beta 7.3 / 2.45.5 */
  { const m = /^ped(.+)$/.exec(key), pl = m && elById(m[1]); if (pl) return { name: 'Pedestal box', cur: (S.lab[key] || {}).t || '', def: pedName(pedOf(pl)), item: { k: 'el', id: pl.id } }; }      /* (fix 47) */
  { const m = /^(dep|gl)(.+)$/.exec(key), it = m && (m[1] === 'dep' ? runById(m[2]) : elById(m[2]));      /* (15 Nov) the depth of an open trench and the cable entry of a cabinet, in the isometric */
    if (it) return m[1] === 'dep' ? { name: 'Trench depth', cur: (S.lab[key] || {}).t || '', def: 'TRENCH ' + f1(runDepth(it)) + ' m DEEP', item: { k: 'run', id: it.id } } : { name: 'Cable entry', cur: (S.lab[key] || {}).t || '', def: 'FOC ENTRY', item: { k: 'el', id: it.id } }; }
  if (key === 'tid') return { name: 'Site label', cur: (S.lab.tid || {}).t || '', def: titleAuto(S).join(' / ') };      /* ((beta 7.40, CEF site label) its lines, from Site details) */
  const lp = /^loop(?:\.([^~]+)|(\d+))(~.+)?$/.exec(key), fm = /^(ae|ug)(~.+)?$/.exec(key), ckN = sfx => Math.max(0, cables(S).findIndex((q, i) => cableKey(S, i) === (sfx || ''))), rec = S.lab[key] || {}, def = fm ? focName(S, routeGeom(S), fm[1], ckN(fm[2])) : /^clo(~.+)?$/.test(key) ? autoCloName(S, routeGeom(S).joins.find(j => j.auto && 'clo' + (j.ck || '') === key)) : /^exit/.test(key) ? 'PROPOSED RISER PIPE' : /^riser/.test(key) ? 'PROPOSED G.I. RISER PIPE' : /^ugd/.test(key) ? 'PROPOSED U-GUARD' : /^enc/.test(key) ? encName : /^port/.test(key) ? 'PORTHOLE' : /^gate/.test(key) ? (S.room ? 'DOOR' : 'GATE') : lp ? loopName(((routeGeom(S).loops.find(q => loopKey(q) === key)) || { len: num((RTc(ckN(lp[3])).ae.pts.find((p, i) => (lp[1] ? p.id === lp[1] : i === +lp[2])) || {}).loop, 0) }).len) : '';
  return { name: key === 'ae' ? 'AE fiber' : key === 'ug' ? 'UG fiber' : /^clo(~.+)?$/.test(key) ? 'Closure' : /^exit/.test(key) ? 'Exit conduit' : /^padx/.test(key) ? 'Exit pipe in base pad' : /^riser/.test(key) ? 'Riser pipe' : /^ugd/.test(key) ? 'U-guard' : /^enc/.test(key) ? 'Concrete encasement' : /^port/.test(key) ? 'Porthole' : /^gate/.test(key) ? (S.room ? 'Door' : 'Gate') : lp ? 'Loop' : 'Label', cur: rec.t || '', def };
}
/* (15 Nov) what is hidden on a level (the site, or the inside of a cabin), for the orange eye button and its card.
   labLive: a name the user hid that still belongs to something; one left behind by a deleted item is not counted. A name the app makes for a thing it no longer
   draws (a length, the exit, the riser) is kept: showing it does no harm. The PROPOSED CLOSURE counts only while the app draws it (gq: the cable, worked out only then). */
function labLive(T, k, gq) {
  const has = id => T.els.some(q => q.id === id) || T.runs.some(q => q.id === id); if (has(k)) return true;
  let m = /^(lenr|port)\.([^.]+)(?:\..+)?$/.exec(k) || /^(lenr|port)(.+)_[0-9]+$/.exec(k) || /^(dep|gl|ped|enc)(.+)$/.exec(k);      /* ((beta 7.57, CEF names) 'lenr.<run>.<point>', 'port.<cabin>[.<porthole>]') */ if (m) return m[1] === 'ped' ? T.els.some(q => q.id === m[2] && pedOf(q)) : has(m[2]);      /* (fix 47: the name of a pedestal box counts while the pole has one) (beta 7.16, CEF drawing: enc, the new encasement of an existing pole, while the pole is there) */
  m = /^gate\.(.+)$/.exec(k); if (m) return (T.gates || []).some(q => q.id === m[1]);      /* ((beta 7.57, CEF names) a gate's, a door's: while it is there) */
  m = /^in(.+)$/.exec(k); if (m && !T.room) { const id = m[1]; return T.els.some(c => c.t === 'cabin' && c.inside && (c.inside.els || []).concat(c.inside.runs || []).some(q => q.id === id)); }
  if (/^clo(~.+)?$/.test(k)) return !T.room && gq().joins.some(j => j.auto && 'clo' + (j.ck || '') === k);
  return !(/^e[0-9a-z]{1,6}$/.test(k) && !/^exit[0-9]+$/.test(k));      /* an item's own id whose item is gone (uid(): 'e' and 6 characters) */
}
/* the names hidden one by one that count. One whose item is hidden is left out: the item comes first, and its name is not drawn either way. */
function hidKeys(T, gq) {
  const L = T.lab || {}, ownHid = k => { const m = /^(?:lenr|port)\.([^.]+)(?:\..+)?$/.exec(k) || /^(?:lenr|port)(.+)_[0-9]+$/.exec(k) || /^(?:dep|gl|ped)(.+)$/.exec(k), i = /^in(.+)$/.exec(k), id = m ? m[1] : k;      /* the item the name belongs to is hidden */
    const e = T.els.find(q => q.id === id); if (e) return hidEl(T, e); const r = T.runs.find(q => q.id === id); if (r) return !!r.hid;
    const c = i && !T.room ? T.els.find(q => q.t === 'cabin' && q.inside && (q.inside.els || []).concat(q.inside.runs || []).some(n => n.id === i[1])) : null; return !!c && hidEl(T, c); };
  return Object.keys(L).filter(k => L[k] && L[k].off && labLive(T, k, gq) && !ownHid(k));
}
/* everything hidden on this level, as rows of the card: items, names, every name (the Names button), and what is hidden inside each cabin.
   text: with the words of each row (only while the card is open), so that the count, worked out on every change, stays quick. n: how many things. */
function hidList(text) {
  const T = S, rows = []; let G0 = null; const gq = () => G0 || (G0 = routeGeom(T));
  for (const q of T.els) if (q.hid) rows.push(Object.assign({ g: 'it', a: 'it-eye', kind: 'el', id: q.id, w: 1, icon: isTR(q) ? 'troom' : q.t }, text ? { t: elLabel(T, q) || tyOf(q).n, sub: tyOf(q).n + ' · ' + f1(q.x) + ', ' + f1(q.y) } : {}));      /* (a rack item hidden with its rack only: not a row of its own, as in hidCount) */
  for (const q of T.runs) if (q.hid) rows.push(Object.assign({ g: 'it', a: 'it-eye', kind: 'run', id: q.id, w: 1, icon: q.kind }, text ? { t: runLabel(q) || RUNS[q.kind].n, sub: RUNS[q.kind].n + ' · ' + f1(runLen(q)) + ' m' } : {}));
  for (const k of hidKeys(T, gq)) { const q = text ? labInfo(k) : null; rows.push(Object.assign({ g: 'nm', a: 'lab-eye', key: k, w: 1, icon: 'eyeoff' }, q ? { t: q.cur || q.def || q.name, sub: /^clo(~.+)?$/.test(k) ? 'Closure on the riser pole' : q.name } : {})); }
  if (namesOff) rows.push({ g: 'scr', a: 'tool-names', w: 1, icon: 'eyeoff', t: 'Every name', sub: 'Off by the Names button. The sheets keep them.' });
  if (!T.room) for (const c of T.els) if (c.t === 'cabin' && c.inside) { const n = hidCount(c.inside) + hidKeys(c.inside, () => ({ joins: [] })).length; if (n) rows.push({ g: 'cab', a: 'room-in', id: c.id, w: n, icon: isTR(c) ? 'troom' : 'cabin', t: text ? elLabel(T, c) || tyOf(c).n : '', sub: n + ' hidden inside' }); }
  return { rows, n: rows.reduce((a, r) => a + r.w, 0) };
}
/* (15 Nov) the message after a hide points to the orange eye button; on a phone with the form raised over that button, to the eye that was just tapped */
const hidSay = w => w + (document.body.classList.contains('phone') && sheet !== 'peek' ? ' Tap the eye again to show it.' : ' Tap the orange eye to show it again.');
function labBox() {
  if (sel && sel.k === 'stx' && !S.room) return stxBox();      /* (beta 7.41, item 114) */
  if (!sel || sel.k !== 'lab') return ''; const q = labInfo(sel.key), rec = S.lab[sel.key] || {}, moved = ['p', 'i0', 'i1', 'i2', 'i3'].some(v => Array.isArray(rec[v])), byHand = Object.keys(rec).some(v => v.slice(0, 2) === 't_');
  let h = '<div class="insp"><div class="insp-h"><b>Label · ' + esc(q.name) + '</b>' + eyeBtn(sel.key) + (VIEW ? '' : '<button class="b s" data-a="txt-edit" title="Edit text: its words, font, bold, italic, underline, colour, highlight and shadow">' + ico('pen') + 'Edit text</button>') + (q.item ? '<button class="b s" data-a="lab-item">Edit the item</button>' : '') + '<button class="b s" data-a="lab-reset"' + (moved ? '' : ' disabled') + '>Put it back</button></div>';      /* (stage 37, item 138: Edit text) */
  if (/^clo(~.+)?$/.test(sel.key)) h += toSplice(joinPole(sel.key), '');      /* (beta 7.69, navigation 3) */
  if (q.fixed) h += '<p class="hint">This is a length the app measured, so its text cannot be retyped. You can drag it.</p>';
  else h += '<div class="one">' + F('Text on the drawing (empty = the usual name)', 'lab.t', q.cur, TXT + ' placeholder="' + esc(q.def) + '"') + '</div>';
  h += '<div class="lsz"><span>Size of this name</span>' + labKGroup(sel.key) + '</div>';      /* (fix 47) */
  if (!VIEW) h += '<div class="lsz"><span>Arrow</span><span class="btns"><button class="b s' + (rec.na ? '' : ' on') + '" data-a="lab-na" aria-pressed="' + !rec.na + '">Show arrow</button><button class="b s' + (aimLab === sel.key ? ' on' : '') + '" data-a="lab-aim" aria-pressed="' + (aimLab === sel.key) + '">Point arrow</button><button class="b s" data-a="lab-aimx"' + (byHand ? '' : ' disabled') + '>Arrow auto</button></span></div>';      /* (beta 7.86) */
  h += '<div class="lsz"><span>Highlight</span>' + hlPal(labHl(S, sel.key)) + '</div>';      /* (beta 7.41, item 113) */
  return h + '<p class="hint">Drag the label on the drawing to move it. It keeps its place next to its item when the item moves. A label you moved far from its item gets a leader line. The round handle at the tip of its arrow, or Point arrow and a tap, points it anywhere.</p></div>';
}
let rackOpen = false, siteMore = false;      /* (22:24) whether the rack units of an item show in its form; (14 Nov 16:05) whether the rest of Site details is unfolded */
panel.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('rk')) rackOpen = d.open; if (d && d.classList && d.classList.contains('sfold')) siteMore = d.open; }, true);
/* beta 4.2: the explaining texts of the panel are folded away, each behind a small "i" button: at the heading before it when there is one */
const hintOpen = new Set();
function quietHints() {
  let lastP = null, lastKey = null; panel.querySelectorAll('p.hint, div.note').forEach(p => { if (lastP && p.previousElementSibling === lastP) { p.hidden = !hintOpen.has(lastKey); lastP = p; return; } lastP = p; lastKey = tab + '|' + (focus ? 'f|' : '') + p.textContent.slice(0, 60);      /* (explanations that follow one another share one i) */
    const key = tab + '|' + (focus ? 'f|' : '') + p.textContent.slice(0, 60), open = hintOpen.has(key), b = document.createElement('button');
    b.type = 'button'; b.className = 'hi'; b.dataset.hk = key; b.textContent = 'i'; b.title = 'What is this?'; b.setAttribute('aria-label', 'What is this? Show or hide the explanation'); b.setAttribute('aria-expanded', open ? 'true' : 'false'); p.hidden = !open;
    const pv = p.previousElementSibling; if (pv && pv.tagName === 'H3' && !pv.querySelector('.hi')) pv.appendChild(b); else p.parentNode.insertBefore(b, p); });
  if (tab === 'route' && !focus && !S.room) {                       /* the Route tab: what needs a look under one line; the settings of the two fibers under "Cable details" */
    const fold = (nodes, cls, label, open, set) => { if (!nodes.length) return; const d = document.createElement('details'); d.className = 'fold' + cls; d.open = open; d.innerHTML = '<summary>' + label + '</summary>'; nodes[0].parentNode.insertBefore(d, nodes[0]); for (const n of nodes) d.appendChild(n); d.addEventListener('toggle', () => set(d.open)); };
    const W = [].slice.call(panel.querySelectorAll(':scope > div.warn')); fold(W, ' w', '⚠ ' + W.length + ' to check', warnOpen, v => { warnOpen = v; });
    const h0 = [].slice.call(panel.querySelectorAll(':scope > h3')).find(n => /fiber|cable/i.test(n.textContent)), rest = []; for (let n = h0; n; n = n.nextElementSibling) rest.push(n);
    fold(rest, '', ico('more') + 'Cable details', moreOpen || (mode === 'route' && !pen), v => { moreOpen = v; });
  }
}
panel.addEventListener('click', e => { const b = e.target.closest('.hi'); if (!b) return; const k = b.dataset.hk; if (hintOpen.has(k)) hintOpen.delete(k); else hintOpen.add(k); drawPanel(); });
/* ---------- beta 4.2: the tools as icons over the drawing. A worker draws what is on the site and reads nothing. ---------- */
Object.assign(ICON, { boxsel: 'M2.5 5.5v-3h3M8 2.5h2.5M13 2.5h2.5v3M15.5 8v1.5M2.5 8v2.5M2.5 13v2.5h3M8 15.5h1.5M11.2 11.2l6.3 2.4-2.7.9 2.1 2.1-1.2 1.2-2.1-2.1-.9 2.7z' });      /* (stage 32, item 91) the Box tool */
Object.assign(ICON, { ptr: 'M5 3l10 6.5-4.3 1.1 2.4 4.9-1.9.9-2.4-4.9L5 15z', foc: 'M2.2 15.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M14.6 4.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M5.3 15.2C10 14.5 7.5 5.6 14.6 4.8', plus: 'M10 4v12M4 10h12', undo: 'M4.5 8h7.5a4 4 0 0 1 0 8H8M4.5 8l3-3M4.5 8l3 3', bin: 'M4 6h12M8 6V4h4v2M6 6l.8 10h6.4L14 6M8.7 9v4.5M11.3 9v4.5', ok: 'M4 10.5l4 4 8-9', more: 'M4 6h12M4 10h12M4 14h12M7 4.5v3M13 8.5v3M9 12.5v3' });
const RUNW = { trench: 'Trench', conduit: 'Conduit', encase: 'Encased', ladder: 'Ladder', part: 'Wall' };
function toolSel() { palOpen = false; if (mode === 'run') { action('run-done'); return; } if (mode === 'route') { action('route-done'); return; } mode = 'select'; placeT = null; placing = null; draft = []; live = null; refresh(true); }
/* an item of the tray set down where the plan is tapped. An ODF or rack equipment goes into the cabinet that is tapped; tapped elsewhere it goes where the app would put it. */
/* (14 Nov 17:00) a new Dummy NAP goes onto the side of the pole it is put by (within 1 m of p); with no place given, onto the riser pole (or another
   pole) that has none, on the side of its riser pipe */
function napPut(e, p) {
  let q = null;
  if (p) { let bd = 1; for (const k of S.els) if (NAP_ON.includes(k.t)) { const d = Math.hypot(k.x - p[0], k.y - p[1]); if (d < bd) { bd = d; q = k; } } }
  else { const free = k => !S.els.some(n => n !== e && n.t === 'dnap' && napPole(S, n) === k); q = S.els.find(k => k.t === 'rpole' && free(k)) || S.els.find(k => NAP_ON.includes(k.t) && free(k)) || null; }
  if (!q) return false; const ps = isPole(q) ? pipeSide(S, q) : [1, 0], m = napSpot(q, p || [q.x + ps[0], q.y + ps[1]], e); e.x = m.p[0]; e.y = m.p[1]; e.rot = m.rot; return true;
}
function placeAt(t, p) {
  const n0 = S.els.length; mode = 'select'; placeT = null; addEl(t); const e = S.els.length > n0 ? S.els[S.els.length - 1] : null; if (!e) { refresh(true); return; }
  const wall = S.room && (e.t === 'port' || e.t === 'ac'), rackNo = inRack(e) && !hostOf(S, p, e);
  if (!wall && !rackNo) { e.x = p[0]; e.y = p[1]; } if (e.t === 'dnap') napPut(e, p); settle(e); sel = { k: 'el', id: e.id }; needFit.sheets = true; refresh(true);
}
/* beta 4.2 (19:25): the cabinet whose cable entrance can be set now: the opened one, or the picked cabinet (or the cabinet of the picked ODF), when it holds an ODF */
function entryCab() {
  if (S.room || (!focus && selHid())) return null; let c = null;      /* (15 Nov: not for a hidden item) */
  if (focus) c = elById(focus); else if (mode === 'select' && sel && sel.k === 'el') { const e = elById(sel.id); c = e && e.t === 'odc' ? e : e && e.t === 'odf' ? rackHost(S, e) : null; }
  return c && c.t === 'odc' && rackItems(S, c).some(q => q.t === 'odf') ? c : null;
}
/* the face the cable comes in through: 'A' the app chooses, or the roof, the base or a wall. On a new face it starts nearest to where the cable arrives. */
function setEntry(c, v) { c.cab = Object.assign({}, c.cab, { in: typeof v === 'string' && v.length === 1 && 'TBLRK'.indexOf(v) >= 0 ? v : 'A', iu: null, iv: null, iz: null }); needFit.sheets = true; }
const entryR = c => Math.max(0.1, 0.3 * Math.min(c.w, c.d));      /* how near the pointer must be to the handle of the entry on the sketch: the cabinet itself must stay easy to take */
/* ---------- beta 4.2 (19:25): the choices of a tool float over the drawing ---------- */
function optGroup(label, f, cur, list) { return '<span class="og" role="group" aria-label="' + esc(label) + '">' + list.map(q => '<button type="button" data-o="' + f + '" data-v="' + q[0] + '" aria-pressed="' + (String(cur) === String(q[0]) ? 'true' : 'false') + '"' + (q[2] ? ' title="' + esc(q[2]) + '"' : '') + '>' + esc(q[1]) + '</button>').join('') + '</span>'; }
/* (fix 48) the kind of a rack: 'C' a closed cabinet, 'O' an open rack with four posts, '2' a 2-post rack. RACKS: each kind, its icon, its word on the chip, its name, what it is */
const rackKind = e => is2P(e) ? '2' : e && e.open ? 'O' : 'C';
const RACKS = [['C', 'rack', 'Cabinet', 'Cabinet, closed', 'A closed rack cabinet, with doors'], ['O', 'orack', '4-post', 'Open rack, 4 posts', 'An open rack: a frame with a post at each corner, the equipment shows'], ['2', 'rack2', '2-post', '2-post rack', 'A 2-post rack: two posts on floor feet, the equipment bolted between them, open front and back']];
/* a rack takes another kind. One still at the size of its kind takes the size of the new kind (a 2-post rack is less deep); what is mounted in it stays in it, at its rack units */
function setRackKind(q, v) {
  const T0 = tyOf(q), its = rackItems(S, q), was = ['w', 'd', 'h'].every(k => Math.abs(num(q[k], 0) - T0[k]) < 0.006);
  if (v === '2') q.open = 2; else if (v === 'O') q.open = 1; else delete q.open;
  const T = tyOf(q); if (was && T !== T0) { q.w = T.w; q.d = T.d; q.h = T.h; }
  for (const e of its) if (!inPoly([e.x, e.y], elPoly(q))) { e.x = q.x; e.y = q.y; }
}
function drawOpts() {
  const n = document.getElementById('tbopt'); if (!n) return; let h = '';
  const ec = !VIEW && view !== 'sheets' && mode === 'select' && !cabDraw ? entryCab() : null;
  if (ec) { const pt = cabPort(S, ec, routeGeom(S));      /* where the cable comes into the cabinet */
    h = '<span class="olab">Cable in</span>' + optGroup('Where the cable comes into the cabinet', 'cabin', pt.auto ? 'A' : pt.f, [['A', pt.auto ? 'Auto · ' + (pt.f === 'T' ? 'top' : 'base') : 'Auto', 'The app chooses: from a ladder above the roof through the roof, from lower through the base'], ['T', 'Top', 'Through the roof'], ['B', 'Base', 'Through a hole in the base'], ['L', 'Left', 'Through the left wall, seen from the door'], ['R', 'Right', 'Through the right wall, seen from the door'], ['K', 'Back', 'Through the back wall']]); }
  else if (!VIEW && !focus && view !== 'sheets' && !S.room) {
    const run = mode === 'select' && sel && sel.k === 'run' ? runById(sel.id) : null, kind = run ? run.kind : mode === 'run' ? runKind : null;
    if (mode === 'route' && pen) {
      const cs = f => '<label class="osel">' + f.toUpperCase() + '<select data-k="route.' + f + '.cable" aria-label="' + f.toUpperCase() + ' cable">' + CABLES.map(c => '<option' + (c === RT()[f].cable ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>', CB = cables(S);
      if (CB.length > 1) h += optGroup('Which cable', 'cab', cabN, CB.map((q, k) => [k, 'Cable ' + (k + 1), cableDrawn(q) ? 'Go on with cable ' + (k + 1) : 'Cable ' + (k + 1) + ': not drawn yet']));      /* (14 Nov) */
      h += optGroup('Aerial or underground', 'how', penHow, [['auto', 'Auto', 'The app decides: along a trench, conduit or ladder it is underground, before that aerial'], ['ae', 'AE', 'What you draw is aerial cable'], ['ug', 'UG', 'What you draw is underground cable']]) + (penHow !== 'ug' ? cs('ae') : '') + (penHow !== 'ae' ? cs('ug') : '');
    } else if (kind && RUNS[kind] && kind !== 'part') {
      const o = run ? { st: run.st, n: runN(run), dia: +runMM(run), conc: runConc(run), deep: runShallow(run) ? 'shallow' : 'open' } : runOpt[kind];
      if (kind !== 'trench') h += optGroup('Existing or new', 'st', o.st, [['E', 'Existing'], ['P', 'New']]);
      if (kind === 'trench') h += optGroup('How deep', 'deep', o.deep, [['open', 'Open', 'Open trench, 1.5 m deep unless you type another depth'], ['shallow', 'Shallow', 'Shallow trench, less than 1 m deep']]) + optGroup('Concrete', 'conc', o.conc !== false ? 1 : 0, [[1, 'Concrete'], [0, 'No concrete']]);
      if (kind !== 'ladder' && kind !== 'trench') h += optGroup('Runs', 'n', o.n, [[1, '1 run'], [2, '2 run']]) + optGroup('Size of the pipe', 'dia', o.dia, [[32, '32'], [50, '50'], [114.3, '114.3 mm']]);
    }
  }
  if (!VIEW && !focus && view !== 'sheets' && !(mode === 'route' && pen)) { const run = mode === 'select' && sel && sel.k === 'run' ? runById(sel.id) : null, lad = run ? run.kind === 'ladder' : mode === 'run' && runKind === 'ladder';      /* 2.45.1 / beta 6.9 */
    if (lad) h += optGroup('Mounting of the cable ladder', 'mount', run ? (isWallLad(run) ? 'wall' : '') : runOpt.ladder.mount || '', [['', 'Standing', S.room ? 'Hung from the ceiling' : 'On posts, on what it runs over'], ['wall', 'On the wall', 'Fixed flat on a wall: its rails one above the other, from its height above the floor']]); }
  { const e = !VIEW && view !== 'sheets' && mode === 'select' && !focus && sel && sel.k === 'el' && !selHid() ? elById(sel.id) : null;      /* (fix 47) the kind of a picked rack; what stands at the foot of a picked pole */
    if (e && e.t === 'rack') h += '<span class="olab">Rack</span><span class="og rkc" role="group" aria-label="Kind of rack">' + RACKS.map(r => '<button type="button" data-o="rk" data-v="' + r[0] + '" aria-pressed="' + (rackKind(e) === r[0]) + '" aria-label="' + esc(r[3]) + '" title="' + esc(r[4]) + '">' + ico(r[1]) + '<span>' + esc(r[2]) + '</span></button>').join('') + '</span>';      /* (fix 48) three chips, each with the shape of its rack */
    if (pedCan(e) && !postOf(e)) { const on = !!pedOf(e); h += '<button type="button" class="otog" data-o="ped" data-v="' + (on ? '' : 'P') + '" aria-pressed="' + on + '" title="' + (on ? 'A pedestal box at the foot of the pole, in place of the G.I. riser pipe. Tap to have the riser pipe again.' : 'Put a ground pedestal box at the foot of the pole, in place of the G.I. riser pipe') + '">' + ico('ped') + '<span>Pedestal</span></button>'; } }      /* one button: on, a pedestal box; off, the G.I. riser pipe */
  { const pe = view !== 'sheets' ? pipePole() : null;      /* (14 Nov) the G.I. pipe of the picked riser pole */
    if (pe) h += '<span class="olab">' + (pedOf(pe) ? 'Side' : 'G.I. pipe') + '</span>' + optGroup(pedOf(pe) ? 'Side of the pole the pedestal box stands on' : 'Side of the pole the G.I. riser pipe stands on', 'pside', pipeSet(pe) ? 'M' : 'A', [['A', 'Auto', 'On the side where the trench, conduit or cable meets the pole'], ['T', 'Turn', 'Turn it 45° round the pole. Or drag its handle on the plan.']]); }
  { const key = !VIEW && view !== 'sheets' && mode === 'select' && sel ? (sel.k === 'el' || sel.k === 'run' ? sel.id : sel.k === 'lab' ? sel.key : null) : null;      /* (22:24) the name of what is picked: shown or hidden on the drawing */
    if (key != null && key !== '') { const on = labOn(key); h += '<button type="button" class="oeye" data-a="lab-eye" data-key="' + esc(key) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + (on ? 'Name shown' : 'Name hidden') + '" title="' + (on ? 'Its name is on the drawing: tap to hide it' : 'Its name is hidden: tap to show it') + '">' + ico(on ? 'eye' : 'eyeoff') + '<span>' + (on ? 'Name shown' : 'Name hidden') + '</span></button>';      /* (fix 47: on a narrow screen the strip shows the eye alone, see optFit) */
      if (sel.k === 'lab' && on) h += labKGroup(key); } }      /* (fix 47) the size of this one name */
  if (!VIEW && !focus && mode === 'select' && view === 'sheets' && sel && !S.room) {      /* (beta 7.41, item 114) on a sheet: what is picked there */
    if (sel.k === 'lab') h += '<span class="olab">Name</span>' + labKGroup(sel.key); else if (sel.k === 'stx') h += '<span class="olab">Text</span>' + stxKGroup(); }
  if (!VIEW && !focus && mode === 'select' && sel && (sel.k === 'lab' ? labOn(sel.key) : sel.k === 'stx' && view === 'sheets' && !S.room)) h += '<button type="button" class="oeye" data-a="txt-edit" title="Edit text: its words, font, bold, italic, underline, colour, highlight and shadow (or a double-' + (document.body.classList.contains('phone') ? 'tap' : 'click') + ' on it)" aria-label="Edit text">' + ico('pen') + '<span>Edit text</span></button>';      /* (stage 37, item 138) */
  if (!VIEW && !focus && mode === 'select' && (view !== 'sheets' || (sel && (sel.k === 'lab' || sel.k === 'stx'))) && hlKeys() && (sel.k !== 'lab' || labOn(sel.key))) h += hlBtn();      /* (beta 7.41, item 113) */
  else hlOpen = false;
  n.hidden = !h; n.innerHTML = h; const v = document.getElementById('views'); if (v) v.classList.toggle('has-opt', !!h); optFit();
}
/* (fix 47) the strip over the drawing on a narrow screen: when it does not fit, the eye shows its icon alone, then the small captions go; what still does
   not fit scrolls, with a fade at the right edge */
function optFit() { const n = document.getElementById('tbopt'); if (!n) return; const over = () => n.scrollWidth - n.clientWidth > 1; n.classList.remove('tight', 'tight2');
  if (!n.hidden && over()) { n.classList.add('tight'); if (over()) n.classList.add('tight2'); } n.classList.toggle('more', !n.hidden && n.scrollWidth - n.scrollLeft - n.clientWidth > 4); }
/* (fix 47) the pedestal box is offered where the UG cable comes up at a pole: on a riser pole, on a pole the cable rises at, or where there is one already */
function pedCan(e) { return !!e && isPole(e) && !S.room && (e.t === 'rpole' || !!pedOf(e) || routeGeom(S).risers.some(r => r.pole === e)); }
/* (fix 47) one name a size of its own: smaller, larger, or back to the size of the other names */
function labKGroup(key) { const k = labK(S, key); return '<span class="og big" role="group" aria-label="Size of this name"><button type="button" data-a="labk" data-d="-1" data-key="' + esc(key) + '" aria-label="Make this name smaller" title="Make this name smaller"' + (k <= LABK[0] ? ' disabled' : '') + '>A&minus;</button>'
  + '<button type="button" data-a="labk" data-d="0" data-key="' + esc(key) + '" aria-label="This name at the size of the others" title="' + (k === 1 ? 'The size of the other names' : 'Back to the size of the other names') + '"' + (k === 1 ? ' aria-pressed="true"' : '') + '>' + Math.round(k * 100) + '%</button>'
  + '<button type="button" data-a="labk" data-d="1" data-key="' + esc(key) + '" aria-label="Make this name larger" title="Make this name larger"' + (k >= LABK[LABK.length - 1] ? ' disabled' : '') + '>A+</button></span>'; }
function labKStep(key, d) {
  if (!key) return; const k0 = labK(S, key); let k = 1;
  if (+d) { const L = LABK.filter(q => +d > 0 ? q > k0 + 1e-9 : q < k0 - 1e-9); k = L.length ? (+d > 0 ? L[0] : L[L.length - 1]) : k0; }
  push(); const r = S.lab[key] || (S.lab[key] = {}); if (k === 1 && !labKindHas(key, 'k')) delete r.k; else r.k = k; if (!Object.keys(r).length) delete S.lab[key]; needFit.sheets = true;      /* (stage 37, item 138: over the size All like it gave its kind) */
  say(k === 1 ? 'This name is at the size of the others.' : 'This name: ' + Math.round(k * 100) + '% of the size of the others.'); refresh(true);
}
{ const n = document.getElementById('tbopt'); if (n) {
  n.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.k === 'hlpick' && !VIEW) { hlOpen = false; hlSet(t.value); } });      /* (beta 7.41, item 113) */
  n.addEventListener('click', e => { const ba = e.target.closest('[data-a]'); if (ba && !VIEW) { action(ba.dataset.a, ba); return; }
    const b = e.target.closest('[data-o]'); if (!b || VIEW) return; const f = b.dataset.o, v = b.dataset.v;
    if (f === 'rk' || f === 'ped') { const q = sel && sel.k === 'el' ? elById(sel.id) : null; if (!q) return;      /* (fix 47) */
      if (f === 'rk' && q.t === 'rack') { const same = rackKind(q) === v; if (!same) { push(); setRackKind(q, v); } say(v === '2' ? '2-post rack: two posts on floor feet. What is mounted between them shows.' : v === 'O' ? 'Open rack, 4 posts: a frame with posts only. What is mounted in it shows.' : 'Closed rack cabinet, with doors.'); if (same) return; }      /* (fix 48) the chip already on: only its words */
      else if (f === 'ped' && isPole(q)) { push(); if (v === 'P') { if (!pedOf(q)) q.ped = 'P'; } else delete q.ped; say(v === 'P' ? 'Pedestal box. Existing one? Set it in the form.' : 'The G.I. riser pipe of the standard.'); }
      else return; needFit.iso = needFit.sheets = true; refresh(true); return; }
    if (f === 'cabin') { const c = entryCab(); if (c) { push(); setEntry(c, v); say('The cable comes in ' + (v === 'A' ? 'where the app chooses' : GLAND[v].toLowerCase()) + '. Drag the red ring to move it.'); refresh(true); } return; }
    if (f === 'pside') { const e = pipePole(); if (e) { const w = pedOf(e) ? 'pedestal box' : 'G.I. pipe'; push(); if (v === 'A') { delete e.ps; say('The ' + w + ' is on the side where the trench, conduit or cable meets the pole.'); } else { const u0 = pipeDir(e); e.ps = ((Math.round(Math.atan2(u0[1], u0[0]) / D2R / 45) * 45 + 45) % 360 + 360) % 360; say((pedOf(e) ? 'Pedestal box' : 'G.I. pipe') + ' turned round the pole. Auto puts it back on the side of the trench.'); } needFit.iso = needFit.sheets = true; refresh(true); } return; }
    if (f === 'how') { penHow = v === 'ae' || v === 'ug' ? v : 'auto'; penStart = null; penRaw = null; penRawH = []; refresh(true); return; }
    if (f === 'cab') { cabGo(+v); say('Cable ' + (cabN + 1) + (cableDrawn(RT()) ? ': the line goes on from its end.' : ': tap where it starts.')); refresh(true); return; }
    if (f === 'mount') { const run = mode === 'select' && sel && sel.k === 'run' ? runById(sel.id) : null; if (run) setMount(run, v); else { runOpt.ladder.mount = v === 'wall' ? 'wall' : ''; say(v === 'wall' ? 'The next cable ladder goes on the wall: draw it along a wall.' : 'The next cable ladder stands.'); drawOpts(); } return; }      /* 2.45.1 / beta 6.9 */
    const run = mode === 'select' && sel && sel.k === 'run' ? runById(sel.id) : null, val = f === 'n' || f === 'dia' ? +v : f === 'conc' ? v === '1' : v;
    if (run) { push(); if (f === 'deep') run.dp = v === 'shallow' ? SHALLOW_DP : UGD; else run[f] = val; if (f === 'dia' && run.kind === 'conduit') run.w = val / 1000; needFit.sheets = true; refresh(true); }
    else if (mode === 'run' && runOpt[runKind]) { runOpt[runKind][f] = val; drawOpts(); } });
  n.addEventListener('change', e => { const t = e.target, k = t.dataset && t.dataset.k; if (k && !VIEW && applyField(k, t)) refresh(true); });
  n.addEventListener('scroll', () => n.classList.toggle('more', n.scrollWidth - n.scrollLeft - n.clientWidth > 4), { passive: true });      /* (fix 47) the fade goes at the end */
} }
/* (fix 47) "make the labels larger or smaller": the size of every name of the plan, from the Text button over the drawing. A− and A+ step through the sizes;
   Auto, S, M, L and XL pick one. The size is kept in the plan (site.txt, also in the inside of each cabin), so the sheets and the export follow, and Undo takes it back. */
const TXT_STEPS = [50, 60, 70, 85, 100, 120, 140, 170, 200, 250];
const TXT_CHIPS = [['auto', 'Auto', 'Automatic: the standard size, the same for every name'], ['70', 'S', 'Small: 1.5 mm on the sheet'], ['100', 'M', 'Standard: 2.2 mm on the sheet'], ['140', 'L', 'Large: 3.0 mm on the sheet'], ['170', 'XL', 'Extra large: 3.7 mm on the sheet']];
const one1 = S => { S.site.txt1 = 1; return S; };      /* (beta 7.76) a new plan: its names in one size (30_core.js tx1) */
const txtNow = () => txAuto(ROOT) ? 'auto' : String(Math.round(txK(ROOT) * 100));
function txtNext(d) { const c = txtNow(); if (c === 'auto') return d > 0 ? '120' : '85'; const v = +c, L = TXT_STEPS.filter(q => d > 0 ? q > v : q < v); return String(L.length ? (d > 0 ? L[0] : L[L.length - 1]) : v); }      /* the next size up or down from the one there is */
function txtSync(I) { if (!I || !I.site) return; if (ROOT.site.txt != null) I.site.txt = ROOT.site.txt; else delete I.site.txt; if (ROOT.site.txt1) I.site.txt1 = 1; else delete I.site.txt1; }      /* the inside of a cabin takes the size of the plan */
function txtSet(v) {
  if (VIEW || !ROOT) return; if (v === txtNow() && (v !== 'auto' || ROOT.site.txt1)) { drawStrip(); return; } push();
  if (v === 'auto' || v === '' || v == null) { delete ROOT.site.txt; one1(ROOT); } else ROOT.site.txt = clamp(num(v, 100), 50, 250);
  for (const e of ROOT.els) if (e.t === 'cabin' && e.inside) txtSync(e.inside);
  needFit.sheets = true;      /* the view keeps its zoom, so the names are seen to grow or shrink (Fit shows the whole plan again) */ const c = txtNow(), q = TXT_CHIPS.find(k => k[0] === c); say('Names: ' + (q ? q[2].split(':')[0].toLowerCase() : c + '% of the standard size') + '. On the sheets too.'); refresh(true);
}
function txtTray() {
  const c = txtNow(), v = c === 'auto' ? 100 : +c, lo = c !== 'auto' && v <= TXT_STEPS[0], hi = c !== 'auto' && v >= TXT_STEPS[TXT_STEPS.length - 1];
  let h = '<div class="hhd"><span>Size of the names</span><button type="button" class="b s" data-a="txt-close">Done</button></div>';
  h += '<div class="tsz"><button type="button" class="tile" data-a="txt-step" data-d="-1" aria-label="Smaller names" title="Smaller names"' + (lo ? ' disabled' : '') + '><span class="am" aria-hidden="true">A&minus;</span><span>Smaller</span></button>'
    + '<output class="tszv" aria-live="polite">' + (c === 'auto' ? 'Auto' : c + '%') + '<small>' + (c === 'auto' ? 'standard, smaller where needed' : f1(2.2 * v / 100) + ' mm on the sheet') + '</small></output>'
    + '<button type="button" class="tile" data-a="txt-step" data-d="1" aria-label="Larger names" title="Larger names"' + (hi ? ' disabled' : '') + '><span class="ap" aria-hidden="true">A+</span><span>Larger</span></button></div>';
  h += '<div class="tiles tchips" role="group" aria-label="Sizes">' + TXT_CHIPS.map(q => '<button type="button" class="tile" data-a="txt-set" data-v="' + q[0] + '" aria-pressed="' + (c === q[0] ? 'true' : 'false') + '" title="' + esc(q[2]) + '" aria-label="' + esc(q[2]) + '"><span class="ch" aria-hidden="true">' + q[1] + '</span></button>').join('') + '</div>';
  { const R = (ROOT || S).els.filter(e => e.t === 'cabin'), t = R.filter(isTR).length, w = t && t === R.length ? 'telco rooms' : t ? 'cabins and telco rooms' : 'cabins';      /* (fix 47) */
    h += '<p class="hint">Every name of the plan, inside the ' + w + ' too: on the screen, on the sheets and in the export. Undo takes it back.</p>'; }
  if (sel && sel.k === 'lab') h += '<b>This name only</b><div class="tone">' + labKGroup(sel.key) + '</div>';
  else h += '<p class="hint">To make one name larger or smaller' + (view === 'iso' || view === 'sheets' ? ': in the Sketch view, tap it twice' : ', tap it twice') + ' to pick it, then A&minus; or A+ over the drawing.</p>';      /* (fix 47) names are picked on the sketch only */
  return h;
}
/* (beta 7.40, CEF view size) the owner: "the user can adjust the printed views closeness to the details.. as you can see on the photo there are greater unused
   space on the printed pdf ... Let the user adjust accordingly to its preferences". The card of the Size button over the Sheets (also opened from Site details):
   for the isometric and the top view, Farther and Closer by the steps of VZ_STEPS with the scale the sheet prints, Auto (as before: size and place) and Fill
   (as large as fits). The drawing is moved by the arrows or by dragging its orange frame on the small sheet. The small sheet is that
   page as it is made for the export, on the app's frame (the generic template's drawing area); it is laid out a moment after a press, so the buttons answer
   at once. Kept in the plan (site.vz), so Undo, saving and every export follow.
   The owner (8 Dec), on Closer stopping at Fill: "Allow more closer, adjust the tower label to fit inside." Closer stops once at Fill on its way, then goes on,
   by the same steps, down to four times Fill (I.min). The view is then larger than its room and cut to it: the orange frame (the whole view) is larger than
   the dashed room, the part that will be cut off shows dimmed outside it, and the arrows and the frame choose the part that shows (never leaving the room empty). */
let vzOpen = false, vzK = 'iso', vzPv = null, vzT = 0, vzSheetsT = 0, vzDrag = null, vzWant = null;      /* vzWant: Closer was just pressed, from the size it had then (only then does a scale past Fill stop at Fill first: looking changes nothing) */
const VZW = { iso: 'Isometric', top: 'Top view' }, vzName = k => k === 'iso' ? 'ISOMETRIC' : 'TOP VIEW';
const vzKey = () => JSON.stringify(appSketch(ROOT)) + '|' + vzK;
function vzBuild() {
  const key = vzKey(); if (vzPv && vzPv.key === key) return vzPv;
  const sh = appSheets(appSketch(ROOT), { only: [vzName(vzK)] })[0], I = sh && sh.vz; if (!I) return null; const AI = allImg(); let o = '';
  for (const im of sh.images) if (AI[im.id]) o += '<image href="' + AI[im.id] + '" x="' + r3(im.x) + '" y="' + r3(-im.y - im.h) + '" width="' + r3(im.w) + '" height="' + r3(im.h) + '" preserveAspectRatio="none"/>';
  const rc = (b, c) => '<rect class="' + c + '" x="' + r3(b[0]) + '" y="' + r3(-b[3]) + '" width="' + r3(b[2] - b[0]) + '" height="' + r3(b[3] - b[1]) + '"/>';
  const b = I.box, W = I.over ? I.whole : null, cut = W ? '<defs><clipPath id="vzcl"><path clip-rule="evenodd" d="M-2000 -2000H3000V2000H-2000Z M' + r3(b[0]) + ' ' + r3(-b[3]) + 'H' + r3(b[2]) + 'V' + r3(-b[1]) + 'H' + r3(b[0]) + 'Z"/></clipPath></defs><g class="vzcut" clip-path="url(#vzcl)">' + svgPrims(W) + '</g>' : '';      /* (beta 7.40) past Fill: what is cut off, dimmed round the room */
  const svg = '<svg class="vzs" viewBox="-3 ' + r3(-SH.H - 3) + ' ' + r3(SH.W + 6) + ' ' + r3(SH.H + 6) + '" role="img" aria-label="' + esc(VZW[vzK]) + ' sheet as exported, at 1:' + I.N + (I.over ? ', cut to its room' : '') + '"><rect class="sheetbg" x="0" y="' + r3(-SH.H) + '" width="' + SH.W + '" height="' + SH.H + '"/>' + o + cut + svgPrims(sh.prims) + rc(I.box, 'vzbox') + '<g class="vzat' + (I.over ? ' over' : '') + '">' + rc(I.at, 'vzr') + '</g></svg>';
  vzPv = { key, I, svg }; if (vzStop()) { vzPv = null; return vzBuild(); } return vzPv;
}
/* (beta 7.40) Closer from a size that fits, to one past Fill: it stops at Fill first (the plan keeps Fill); the next Closer goes past it */
function vzStop() { const z = vzOf(ROOT, vzK), I = vzPv && vzPv.I, w = vzWant; vzWant = null; if (!w || !I || !(z.n > 0) || !I.over || w.fill || w.over) return false; vzSet({ n: 'fill' }); save(); return true; }
function vzSet(o) { const si = ROOT.site, a = Object.assign({}, si.vz), z = Object.assign({}, a[vzK], o); for (const k of ['n', 'x', 'y']) if (!z[k]) delete z[k]; if (Object.keys(z).length) a[vzK] = z; else delete a[vzK]; if (Object.keys(a).length) si.vz = a; else delete si.vz; }
const vzNow = () => (vzPv && vzPv.key === vzKey() ? vzPv.I : null);
function vzWord(I, z) { return !z.n ? 'Auto' : I && I.over ? 'Closer than Fill' : z.n === 'fill' || (I && I.fill) ? 'Fill' : 'Your scale'; }      /* (beta 7.40: past Fill, cut to its room) */
function vzTray() {
  const z = vzOf(ROOT, vzK), I = vzNow(), N = I ? I.N : z.n > 0 ? z.n : 0, fill = I ? I.fill : z.n === 'fill', far = N && N >= VZ_STEPS[VZ_STEPS.length - 1], near = !!(I && I.min && I.N <= I.min);      /* (beta 7.40) near: at its closest, four times Fill */
  if (!I && !vzT) setTimeout(() => { if (vzOpen && !vzT && !vzNow()) vzSched(true); }, 0);      /* (the plan changed under the card, e.g. Undo: its sheet again) */
  let h = '<div class="hhd"><span>Views on the sheets</span><button type="button" class="b s" data-a="vz-close">Done</button></div>';
  h += '<div class="og big vzk" role="group" aria-label="Which view">' + ['iso', 'top'].map(k => '<button type="button" data-a="vz-k" data-k="' + k + '" aria-pressed="' + (vzK === k) + '">' + VZW[k] + '</button>').join('') + '</div>';
  h += '<div class="vzpv' + (I ? '' : ' busy') + '" id="vzPv">' + (vzPv && vzPv.key.endsWith('|' + vzK) ? vzPv.svg : '') + '</div>';
  h += '<div class="tsz"><button type="button" class="tile" data-a="vz-step" data-d="-1" aria-label="Farther: the drawing smaller" title="Farther: the drawing smaller"' + (far ? ' disabled' : '') + '><span class="am" aria-hidden="true">&minus;</span><span>Farther</span></button>'
    + '<output class="tszv" id="vzOut" aria-live="polite">' + (N ? '1:' + N : '&hellip;') + '<small>' + vzWord(I, z) + (vzK === 'iso' ? ' · along axes' : '') + '</small></output>'
    + '<button type="button" class="tile" data-a="vz-step" data-d="1" aria-label="Closer: the drawing larger" title="Closer: the drawing larger"' + (near ? ' disabled' : '') + '><span class="ap" aria-hidden="true">+</span><span>Closer</span></button></div>';
  h += '<div class="vzrow"><div class="tiles tchips" role="group" aria-label="Size">' + [['vz-auto', 'Auto', 'Auto: the usual scale, in the middle', !z.n && !z.x && !z.y], ['vz-fill', 'Fill', 'Fill: as large as fits its room', z.n === 'fill' || (fill && !!z.n)]].map(q => '<button type="button" class="tile" data-a="' + q[0] + '" aria-pressed="' + q[3] + '" title="' + q[2] + '" aria-label="' + q[2] + '"><span class="ch" aria-hidden="true">' + q[1] + '</span></button>').join('') + '</div>'
    + '<span class="og big vzmv" role="group" aria-label="Move the drawing on the sheet">' + [['-1', '0', '&larr;', 'left'], ['0', '1', '&uarr;', 'up'], ['c', 'c', '&#9678;', 'to the middle'], ['0', '-1', '&darr;', 'down'], ['1', '0', '&rarr;', 'right']].map(q => '<button type="button" data-a="vz-mv" data-x="' + q[0] + '" data-y="' + q[1] + '" aria-label="Move the drawing ' + q[3] + '" title="Move the drawing ' + q[3] + '">' + q[2] + '</button>').join('') + '</span></div>';
  return h + '<p class="hint">' + (I && I.over ? 'Dimmed: cut off. Drag the orange frame to choose what shows.' : 'Drag the orange frame to move the drawing.') + '</p>';
}
/* the small sheet laid out a moment after a press (the buttons answer first); the Sheets view behind follows a little later */
function vzSched(only) {      /* only: the small sheet alone (the plan was drawn again already: an Undo) */
  clearTimeout(vzT); const pv = document.getElementById('vzPv'); if (pv) pv.classList.add('busy');
  vzT = setTimeout(() => { vzT = 0; if (!vzOpen || !ROOT) return; try { vzBuild(); } catch (e) { vzPv = null; } const pop = document.getElementById('tbpop'); if (pop && vzOpen) pop.innerHTML = vzTray(); }, 30);
  if (!only) { clearTimeout(vzSheetsT); vzSheetsT = setTimeout(() => { vzSheetsT = 0; if (shown('sheets')) drawSheets(); }, 900); }
}
/* the Sheets view on the page of the view being sized */
function vzLook() { const i = vzK === 'iso' ? 3 : 4; VB.sheets = { x: -8, y: -SH.H - 8 + i * (SH.H + 14), w: SH.W + 16, h: SH.H + 16 }; needFit.sheets = false; if (shown('sheets')) applyVB('sheets'); }
function vzClose() { vzOpen = false; vzDrag = null; if (vzSheetsT) { clearTimeout(vzSheetsT); vzSheetsT = 0; if (shown('sheets')) drawSheets(); } }
function vzAct(a, d) {
  if (a === 'vz-k') { vzK = d.k === 'top' ? 'top' : 'iso'; vzLook(); drawStrip(); vzSched(); return; }
  if (VIEW || !ROOT) return; const z = vzOf(ROOT, vzK);
  if (a === 'vz-step') {
    let I = vzNow(); if (!I) { try { I = (vzBuild() || {}).I; } catch (e) { I = null; } } if (!I) return; const up = +d.d > 0;
    if (up && I.min && I.N <= I.min) { say('Closer cannot go: the ' + VZW[vzK].toLowerCase() + ' is at its closest, 1:' + I.N + ' (four times Fill).'); return; }      /* (beta 7.40: past Fill, down to four times Fill) */
    const L = VZ_STEPS.filter(q => (up ? q < I.N : q > I.N)), n = L.length ? (up ? L[L.length - 1] : L[0]) : up ? 'fill' : 0; if (!n) return;
    push('vz:' + vzK); vzSet({ n }); vzWant = up ? I : null; say(VZW[vzK] + ': ' + (n === 'fill' ? 'as large as fits' : '1:' + n + (vzK === 'iso' ? ' along axes' : '')) + '.');
  } else if (a === 'vz-auto') { if (!z.n && !z.x && !z.y) return; push('vz:' + vzK); vzSet({ n: 0, x: 0, y: 0 }); say(VZW[vzK] + ': Auto, the usual scale, in the middle.'); }
  else if (a === 'vz-fill') { if (z.n === 'fill') return; push('vz:' + vzK); vzSet({ n: 'fill' }); say(VZW[vzK] + ': as large as fits its room.'); }
  else if (a === 'vz-mv') { const c = d.x === 'c', x = c ? 0 : clamp(z.x + 0.25 * +d.x, -1, 1), y = c ? 0 : clamp(z.y + 0.25 * +d.y, -1, 1); if (x === z.x && y === z.y) { if (!c) say('It is at the edge of its room on that side.'); return; } push('vz:' + vzK); vzSet({ x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }); }
  else return;
  save(); drawStrip(); vzSched();
}
/* drag the orange frame: where the drawing goes in the room it leaves (an x and y from -1 to 1), set when it is let go */
{ const pop = document.getElementById('tbpop'); if (pop) {
  pop.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('.vzat'), I = vzNow(); if (!g || !I || VIEW) return; const svg = g.ownerSVGElement, m = svg && svg.getScreenCTM(); if (!m) return; e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (x) { }
    const f = d => I.over ? Math.abs(d) : Math.max(0, d);      /* (beta 7.40) past Fill the frame is larger than the room: it moves by as much as it is larger, and the room stays full */
    vzDrag = { g, I, k: 1 / m.a, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, sx: f((I.box[2] - I.box[0]) - (I.at[2] - I.at[0])) / 2, sy: f((I.box[3] - I.box[1]) - (I.at[3] - I.at[1])) / 2 }; g.classList.add('on'); });
  pop.addEventListener('pointermove', e => { const D = vzDrag; if (!D) return; const I = D.I, cx = (I.box[0] + I.box[2]) / 2 - (I.at[0] + I.at[2]) / 2, cy = (I.box[1] + I.box[3]) / 2 - (I.at[1] + I.at[3]) / 2;      /* (cx, cy: from where it is to the middle) */
    D.dx = clamp((e.clientX - D.x0) * D.k, cx - D.sx, cx + D.sx); D.dy = clamp(-(e.clientY - D.y0) * D.k, cy - D.sy, cy + D.sy); D.g.setAttribute('transform', 'translate(' + r3(D.dx) + ' ' + r3(-D.dy) + ')'); });
  const end = () => { const D = vzDrag; if (!D) return; vzDrag = null; D.g.classList.remove('on'); if (Math.abs(D.dx) < 0.5 && Math.abs(D.dy) < 0.5) { D.g.removeAttribute('transform'); return; }
    const z = vzOf(ROOT, vzK), x = D.sx > 0.01 ? clamp(z.x + D.dx / D.sx, -1, 1) : z.x, y = D.sy > 0.01 ? clamp(z.y + D.dy / D.sy, -1, 1) : z.y; push('vz:' + vzK); vzSet({ x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }); save(); vzSched(); };
  pop.addEventListener('pointerup', end); pop.addEventListener('pointercancel', end);
} }
/* Site details: what each view prints at, and the way to the card */
function vzSum() {
  const one = k => { const z = vzOf(ROOT, k), I = vzPv && vzPv.key === JSON.stringify(appSketch(ROOT)) + '|' + k ? vzPv.I : null; return '<span><small>' + VZW[k] + '</small><b>' + (I ? '1:' + I.N : z.n > 0 ? '1:' + z.n : vzWord(null, z)) + '</b>' + (I || z.n > 0 ? '<i>' + vzWord(I, z) + (z.x || z.y ? ', moved' : '') + '</i>' : z.x || z.y ? '<i>moved</i>' : '') + '</span>'; };
  return '<h3>Isometric and top view on the sheets</h3><div class="signl">' + one('iso') + one('top') + '<button class="b s" data-a="vz-open">' + ico('vz') + 'Closer or farther…</button></div>';
}
/* (15 Nov) the card of the orange eye button: each thing that is hidden, one large button to show it again. Every Show goes through the eye of the item or
   of the name (it-eye, lab-eye), so Undo, saving and the sheets work as they do there. On a view-only plan the list is greyed: only the screen-only Names and Open work. */
function hidTray(L) {
  const row = r => { const live = !VIEW || r.a === 'tool-names' || r.a === 'room-in';
    return '<button type="button" class="hrow" data-a="' + r.a + '"' + (r.kind ? ' data-kind="' + r.kind + '"' : '') + (r.id ? ' data-id="' + esc(r.id) + '"' : '') + (r.key != null ? ' data-key="' + esc(r.key) + '"' : '') + (live ? '' : ' disabled') + '>' + ico(r.icon) + '<span>' + esc(r.t) + '<small>' + esc(r.sub) + '</small></span>' + (live ? '<em>' + (r.a === 'room-in' ? 'Open' : 'Show') + '</em>' : '') + '</button>'; };
  let h = '<div class="hhd"><span>' + L.n + ' hidden' + (S.room ? ' in this ' + RW() : '') + '</span><button type="button" class="b s" data-a="hid-close">Done</button></div>';      /* (15 Nov: Done closes the card, also on a phone, where it can cover the drawing) */
  for (const [g, head, why] of [['it', 'Hidden items', 'Not on the drawings or the sheets. They still count in the table.'], ['nm', 'Hidden names', 'The item is drawn, without its name.'], ['scr', 'On the screen only', ''], ['cab', 'Inside a cabin', '']]) {
    const R = L.rows.filter(r => r.g === g); if (R.length) h += '<b>' + (g === 'cab' ? cabHead(R) : head) + '</b>' + (why ? '<p class="hint">' + why + '</p>' : '') + R.map(row).join(''); }
  if (VIEW) h += '<p class="hint" style="margin-top:8px">View only: they stay hidden.</p>';
  else if (L.rows.filter(r => r.g !== 'cab').length > 1) h += '<button type="button" class="b s hall" data-a="hid-all" title="Show everything listed here again. Undo hides it again.">' + ico('eye') + 'Show all</button>';
  return h;
}
function cabHead(R) { const t = R.filter(r => r.icon === 'troom').length; return t === R.length ? 'Inside a telco room' : t ? 'Inside a cabin or telco room' : 'Inside a cabin'; }      /* (fix 47) the heading of the rooms' row in the card */
function txtFab(off) { const b = $('#bTxt'); if (!b) return; if (!b.firstChild) b.innerHTML = ico('txt'); b.hidden = !!VIEW || off; b.setAttribute('aria-pressed', String(!VIEW && !off && txtOpen)); }      /* (fix 47) on a phone the Text button is a round button over Turn and Fit, where it is always seen */
function hidFocus() { const pop = $('#tbpop'), b = $('#bHid'), f = hidOpen && pop && !pop.hidden ? pop.querySelector('.hrow:not(:disabled)') || pop.querySelector('[data-a="hid-close"]') : null; if (f) f.focus(); else if (b && !b.hidden) b.focus(); }      /* (15 Nov) the keyboard: the first row of the card, or back to the button */
/* (beta 7.80, the owner's interface fix 7) a phone: the words under the tools are 12 px, and what does not fit in the row goes under More, the least used first (a tool in use stays); the others keep their order */
let tbmOpen = false; const TBM = ['tool-names', 'tool-box', 'conduit', 'ladder', 'photo-pick', 'tool-exp', 'part', 'trench', 'photo-take', 'tool-vz', 'del', 'tool-undo'];      /* (Undo and Delete stay longest: what is picked is deleted with one tap) */
function tbMore(tb) {
  if (!document.body.classList.contains('phone') || tb.hidden) return; const over = () => tb.scrollWidth > tb.clientWidth + 1; if (!over()) return;
  tb.insertAdjacentHTML('beforeend', '<button type="button" data-a="tool-more" aria-haspopup="true" aria-pressed="false" title="More tools">' + ico('more') + '<span>More</span></button>');
  for (const k of TBM) { if (!over()) break; const b = tb.querySelector('[data-a="' + k + '"], [data-kind="' + k + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') { b.hidden = true; for (const i of tb.querySelectorAll('i')) { let p = i.previousElementSibling, n = i.nextElementSibling; while (p && p.hidden) p = p.previousElementSibling; while (n && n.hidden) n = n.nextElementSibling; i.hidden = !p || !n || n.tagName === 'I'; } } }
}
{ let w = 0; window.addEventListener('resize', () => { if (w === innerWidth) return; w = innerWidth; try { if (ROOT) drawStrip(); } catch (e) { /* not drawn yet */ } }); }
function drawStrip() {
  const tb = document.getElementById('tb'), pop = document.getElementById('tbpop'); if (!tb || !pop) return;
  if (mode !== 'select') hidOpen = false;      /* (15 Nov) a drawing tool, started from a form too, closes the card */
  const HL = hidList(hidOpen), hb = $('#bHid');      /* (15 Nov) the orange eye button: there whenever something is hidden on this level; it pulses when the count goes up */
  if (hb) { if (hidS !== S) { hidS = S; hidN0 = -1; } const n = HL.n; hb.hidden = !n; hb.classList.toggle('mini', mode !== 'select'); hb.setAttribute('aria-pressed', String(hidOpen && n > 0));
    if (n) { hb.innerHTML = ico('eyeoff');      /* (15 Nov, owner: the icon only) */ const tt = n === 1 ? '1 thing is hidden. Tap to see it and show it again.' : n + ' things are hidden. Tap to see them and show them again.'; hb.title = tt; hb.setAttribute('aria-label', tt);
      if (hidN0 >= 0 && n > hidN0) { hb.classList.remove('pulse'); void hb.offsetWidth; hb.classList.add('pulse'); } }
    hidN0 = n; }
  if (!HL.n) hidOpen = false; pop.classList.toggle('hid', hidOpen);
  const off = !!focus || !!(S.room && (VIEW || view === 'sheets')); tb.hidden = off; txtFab(off); if (off) { palOpen = expOpen = txtOpen = vzOpen = false; pop.innerHTML = hidOpen ? hidTray(HL) : ''; pop.hidden = !hidOpen; return; }
  const only = !!VIEW || view === 'sheets';      /* (19:25) on the sheets, and on a plan that is view only, the strip holds the export alone */
  const room = !!S.room, B = (a, icon, label, on, extra, dis) => '<button type="button" data-a="' + a + '"' + (extra || '') + ' aria-pressed="' + (on ? 'true' : 'false') + '"' + (dis ? ' disabled' : '') + ' title="' + esc(label) + '">' + ico(icon) + '<span>' + esc(label) + '</span></button>';
  let h = B('tool-sel', 'ptr', 'Select', mode === 'select' && !palOpen && !expOpen && !hidOpen) + B('tool-box', 'boxsel', 'Box', boxOn && mode === 'select') + '<i></i>' + B('tool-foc', 'foc', room ? 'Cable' : 'FOC', mode === 'route');
  for (const k of room ? ['ladder', 'part'] : ['trench', 'conduit', 'ladder']) h += B('run-draw', k, RUNW[k], mode === 'run' && runKind === k, ' data-kind="' + k + '"');
  h += '<i></i>' + B('tool-pal', 'plus', 'Add', palOpen || mode === 'place');
  if (!room) h += B('photo-take', 'cam', 'Photo', mode === 'photo') + (HOST && HOST.addPicture ? B('photo-pick', 'img', 'Gallery', false) : '');
  h += '<i></i>' + B('tool-undo', 'undo', 'Undo', false, '', !hist.length) + B('del', 'bin', 'Delete', false, '', !sel || sel.k === 'photo');      /* (beta 7.41, item 112: a name too, asked first) */
  if (only) { h = ''; palOpen = false; }
  if (view === 'sheets' && !VIEW && !room) h += B('tool-undo', 'undo', 'Undo', false, '', !hist.length) + B('del', 'bin', 'Delete', false, '', !(sel && (sel.k === 'lab' || sel.k === 'stx'))) + '<i></i>';      /* (beta 7.41, item 114) a name or a text picked on a sheet */
  if (view !== 'sheets') h += (h ? '<i></i>' : '') + B('tool-names', namesOff ? 'eyeoff' : 'eye', namesOff ? 'Names off' : 'Names', namesOff);      /* (22:24) every name on or off, on the screen */
  if (view === 'sheets' && !VIEW && !room) h += B('tool-vz', 'vz', 'Size', vzOpen) + '<i></i>'; else vzOpen = false;      /* (beta 7.40, CEF view size) the isometric and top view: closer or farther on their sheets */
  if (!VIEW) h += (h && view === 'sheets' ? '<i></i>' : '') + '<button type="button" data-a="tool-txt" aria-pressed="' + (txtOpen ? 'true' : 'false') + '" aria-haspopup="true" aria-label="Size of the names: larger or smaller" title="Size of the names: larger or smaller">' + ico('txt') + '<span>Text</span></button>';      /* (fix 47) */
  else txtOpen = false;
  if (!room) h += (h && view === 'sheets' ? '<i></i>' : '') + B('tool-exp', 'exp', 'Export', expOpen);      /* (19:25) PDF, DXF or both */
  tb.innerHTML = h; tbMore(tb);
  if (palOpen) { const tile = (a, icon, label, extra) => '<button type="button" class="tile" data-a="' + a + '"' + (extra || '') + '>' + ico(icon) + '<span>' + esc(label) + '</span></button>'; let p = '';
    for (const [t, list] of room ? [['', ['rack', 'orack', 'rack2', 'odf', 'runit', 'port', 'ac', 'box']]] : [['Tower', 'tower'], ['On site now', 'equip'], ['For the fiber', 'foc']].map(q => [q[0], Object.keys(TYPES).filter(k => TYPES[k].g === q[1])])) p += (t ? '<b>' + t + '</b>' : '') + '<div class="tiles">' + list.filter(k => TYPES[k]).map(k => tile('place', k, TYPES[k].n, ' data-t="' + k + '"')).join('') + (t === 'For the fiber' ? tile('ped-add', 'ped', 'Pedestal box') : '') + '</div>';      /* (fix 47) the pedestal box goes on the pole the UG cable comes up at */
    if (!room && S.site.kind === 'fenced') p += '<b>Fence</b><div class="tiles">' + tile('gate-add', 'gate', 'Gate', ' data-w="4"') + tile('gate-add', 'door', 'Door', ' data-w="0.9"') + '</div>';
    p += '<b>Lines</b><div class="tiles">' + (room ? ['ladder', 'part'] : Object.keys(RUNS).filter(k => !RUNS[k].room)).map(k => tile('run-draw', k, RUNS[k].n, ' data-kind="' + k + '"')).join('') + '</div>'; pop.innerHTML = p; }
  if (expOpen) { const libs = typeof PDFLib !== 'undefined', can = dlReady && dl && !busy, tile = (kind, icon, label, ok) => '<button type="button" class="tile" data-a="exp-go" data-kind="' + kind + '"' + (ok ? '' : ' disabled') + '>' + ico(icon) + '<span>' + label + '</span></button>';
    pop.innerHTML = '<b>Export</b><div class="tiles">' + tile('pdf', 'doc', 'PDF', can && libs) + tile('dxf', 'dxfi', 'AutoCAD (DXF)', can) + tile('zip', 'exp', 'Both (ZIP)', can && libs) + '</div><p class="hint" style="margin:8px 2px 0">PDF: the sheets, to print or to send. AutoCAD (DXF): the sheets for AutoCAD, with a layout tab for each. Both (ZIP): DXF + PDF + KML + photos, and the sketch. Which pages the DXF holds: Menu, then Check and export.' + (libs ? '' : ' The PDF part did not load: reload with the network on.') + '</p>' + (HOST && HOST.tplTest && HOST.tplTest() ? '<p class="note" style="margin:8px 2px 0">' + esc(HOST.tplTest()) + ': the files say _TEST.</p>' : ''); }      /* (stage 11, templates) the admin's testing CEF template, said before anything is made */
  if (txtOpen) pop.innerHTML = txtTray();
  if (vzOpen) pop.innerHTML = vzTray();
  if (hidOpen) pop.innerHTML = hidTray(HL);
  if (tbmOpen && (palOpen || expOpen || hidOpen || txtOpen || vzOpen || !tb.querySelector('[data-a="tool-more"]'))) tbmOpen = false;
  if (tbmOpen) pop.innerHTML = '<b>More tools</b><div class="tiles">' + [...tb.querySelectorAll('button[hidden]')].map(b => { const c = b.cloneNode(true); c.hidden = false; c.className = 'tile'; return c.outerHTML; }).join('') + '</div>';
  { const mb = tb.querySelector('[data-a="tool-more"]'); if (mb) mb.setAttribute('aria-pressed', String(tbmOpen)); }
  pop.classList.toggle('vz', vzOpen && !hidOpen); pop.hidden = !(palOpen || expOpen || hidOpen || txtOpen || vzOpen || tbmOpen);
}
{ const v = document.getElementById('views'); if (v) v.addEventListener('pointerdown', e => { if ((palOpen || expOpen || hidOpen || txtOpen || vzOpen || tbmOpen) && !(e.target.closest && e.target.closest('#tbpop, #bHid, #bTxt'))) { tbmOpen = false; palOpen = expOpen = hidOpen = txtOpen = false; vzClose(); drawStrip(); } }, true); }      /* a tap on the drawing beside the tray closes the tray (the orange eye button opens and closes its own) */
for (const id of ['tb', 'tbpop', 'fab']) { const n = document.getElementById(id); if (n) n.addEventListener('click', e => {      /* (fix 47: fab, the round Text button of a phone) */
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
  if (!b.closest('#tbpop')) hidOpen = false;      /* (15 Nov) a tool closes the card of what is hidden; a row of the card keeps it open */
  else if (e.detail === 0) setTimeout(hidFocus, 0);      /* (a row taken with the keyboard: the keys stay in the card) */
  if (a === 'hid-close') { hidOpen = false; drawStrip(); return; }
  if (a === 'tool-more') { const open = !tbmOpen; if (vzOpen) vzClose(); palOpen = expOpen = hidOpen = txtOpen = false; tbmOpen = open; drawStrip(); return; }
  tbmOpen = false;      /* (one of More's tools, or any other: the tray goes) */
  if (a === 'tool-vz' || a === 'vz-close') { const open = a === 'tool-vz' && !vzOpen; palOpen = expOpen = hidOpen = txtOpen = false; if (open) { vzOpen = true; vzLook(); vzSched(); } else vzClose(); drawStrip(); return; }      /* (beta 7.40, CEF view size) */
  if (/^vz-/.test(a)) { vzAct(a, b.dataset); return; }
  if (a === 'tool-txt' || a === 'txt-close') { const open = a === 'tool-txt' && !txtOpen; if (open) { if (mode !== 'select') toolSel(); palOpen = expOpen = hidOpen = vzOpen = false; txtAt = txtNow(); txtOpen = true; drawStrip(); return; }      /* (fix 47) */
    txtOpen = false; if (txtAt != null && txtAt !== txtNow()) say('Fit shows the whole plan at the new size.'); drawChrome(); txtAt = null; return; }      /* closed with Done: the views keep their zoom, so the names stay at the size just seen (a fit would zoom out to the names placed far out and make them look smaller; Fit is there for the whole plan) */
  if (a === 'txt-step' || a === 'txt-set') { txtSet(a === 'txt-set' ? b.dataset.v : txtNext(+b.dataset.d)); return; }
  if (a === 'labk') { action(a, b); return; }
  txtOpen = false; if (vzOpen) vzClose();
  if (a === 'tool-pal') { const open = !palOpen; if (mode !== 'select') toolSel(); palOpen = open; expOpen = false; drawStrip(); return; }
  if (a === 'tool-exp') { const open = !expOpen; if (mode !== 'select' && !VIEW) toolSel(); palOpen = false; expOpen = open; drawStrip(); return; }
  if (a === 'exp-go') { expOpen = false; drawStrip(); doExport(b.dataset.kind); return; }
  if (a === 'tool-names') { namesOff = !namesOff; palOpen = expOpen = false; say(namesOff ? 'Names hidden on the screen, to see the plan clear. The sheets and the export still carry them.' : 'Names shown.'); refresh(true); return; }
  palOpen = expOpen = false;
  if (a === 'tool-sel') { toolSel(); return; }
  if (a === 'tool-undo') { undo(); return; }
  if (a === 'tool-box') { boxSet(!boxOn); return; }      /* (stage 32, item 91) */
  if (a === 'tool-foc') { if (mode === 'route') action('route-done'); else if (S.room) action('route-draw', { dataset: { f: 'ug' } }); else action('route-pen'); return; }
  if (a === 'place') { if (!TYPES[b.dataset.t]) return; placeT = b.dataset.t; mode = 'place'; sel = null; draft = []; needTop(); refresh(true); return; }
  action(a, b); drawStrip();
}); }
/* ---------- beta 4.2 (19:25): the panel shows a form only when it is needed ----------
   The tabs are gone: what they held is on the toolbar. The form of what is picked shows by itself; the cable tool shows the cable form, a photo the photo forms.
   With nothing picked the panel is a short menu (site, cable, photos, items, table, export); a form opened from it stays until Menu is tapped. The site form also
   opens for a plan that has no site name yet, and by a tap on the edge of the lot. */
let openTab = null, tabSync = null;
const TABN = { site: 'Site details', els: 'Items on the plan', route: 'Cable (FOC)', photos: 'Photos', table: 'CEF table', export: 'Check and export' };
const tabOf = t => S.room && t === 'site' ? tabRoom() : S.room && t === 'route' ? tabCable() : TABS[S.room && !['site', 'els', 'route'].includes(t) ? 'els' : t]();
function ctxWant() {      /* 'sel': the form of what is picked; a key of TABS: that form; null: the short menu */
  if (sel) { if (sel.k === 'gate' && S.room) return 'site'; if (sel.k === 'el' || sel.k === 'run' || sel.k === 'gate') return 'sel'; if (sel.k === 'pt') return 'route';      /* (a door of a cabin is set in the form of the cabin) */
    if (!S.room && (sel.k === 'photo' || sel.k === 'pic')) return 'photos'; }
  if (mode === 'route') return 'route'; if (mode === 'photo' && !S.room) return 'photos';
  return openTab && TABS[openTab] && !(S.room && ['photos', 'table', 'export'].includes(openTab)) ? openTab : null;
}
function syncTab() {      /* before every drawing: tab follows the form that shows, so that what depends on it (the points of the cable, the notes of the export) goes on as before */
  if (focus) return;
  if (tab !== tabSync && TABS[tab] && !sel && mode === 'select') openTab = tab;      /* a form asked for by its name */
  const w = ctxWant(); tab = tabSync = w === 'sel' ? 'els' : w || 'home';
}
function homeMenu() {
  const room = !!S.room, g = routeGeom(S), hb = (t, icon, label, sub) => '<button type="button" class="hb" data-a="open-tab" data-tab="' + t + '">' + ico(icon) + '<b>' + esc(label) + '</b><small>' + esc(sub || '') + '</small></button>'; let h = '<div class="home">';
  if (room) h += hb('site', isTR(cabinNow()) ? 'troom' : 'cabin', RWc(), f1(S.site.L) + ' × ' + f1(S.site.W) + ' m, doors, aircon') + hb('route', 'foc', 'Cable', g.sum.ugt > 0.05 ? f1(g.sum.ugt) + ' m in the ' + RW() : viaHere() ? 'From the site: ' + f1(viaHere().len) + ' m in the ' + RW() : 'Not drawn yet') + hb('els', 'list', 'Items in the ' + RW(), String(S.els.length + S.runs.length));
  else h += hb('site', 'map', 'Site details', [S.site.name, S.site.id].filter(Boolean).join(' · ') || 'Name, ID, size, gate') + hb('route', 'foc', 'Cable (FOC)', g.sum.ae > 0.05 || g.sum.ugt > 0.05 ? 'AE ' + f1(g.sum.ae) + ' m · UG ' + f1(g.sum.ugt) + ' m' : 'Not drawn yet')
    + hb('photos', 'cam', 'Photos', S.photos.length ? S.photos.length + ' on this plan' : 'None yet') + hb('els', 'list', 'Items on the plan', String(S.els.length + S.runs.length)) + hb('table', 'tbl', 'CEF table', 'Lengths and quantities') + hb('export', 'exp', 'Check and export', 'PDF, DXF or both');
  return h + '</div><p class="hint">Tap anything on the drawing to change it: its form opens here. The tools are in the row of icons.</p>';
}
function panelBody() {
  if (focus) return tabFocus(); const w = ctxWant();
  if (w === 'sel') return tabEls(true); if (!w) return homeMenu();
  return '<div class="ctxh"><button type="button" class="b s" data-a="open-tab" data-tab="">' + ico('back') + 'Menu</button><b>' + esc(S.room ? (w === 'site' ? RWc() : w === 'route' ? 'Cable' : 'Items in the ' + RW()) : TABN[w]) + '</b></div>' + tabOf(w);
}
function drawPanel() {
  const a = document.activeElement, k = a && panel.contains(a) && a.dataset ? a.dataset.k : null, st = panel.scrollTop;
  panel.innerHTML = labBox() + panelBody(); quietHints(); panel.scrollTop = st;
  if (VIEW) { for (const n of panel.querySelectorAll('input, select, textarea')) if (!/^(sign|dxf)\./.test((n.dataset && n.dataset.k) || '')) n.disabled = true; for (const n of panel.querySelectorAll('button[data-a]')) if (VIEW_OK.indexOf(n.dataset.a) < 0) n.disabled = true; }
  if (k) { const n = panel.querySelector('[data-k="' + k + '"]'); if (n && n.type !== 'file') { n.focus({ preventScroll: true }); if (n.tagName === 'INPUT') try { n.select(); } catch (e) { } } }
}
function refresh(full, fast) {
  if (ROOT && !VIEW) ptIds(ROOT);      /* (beta 7.57, E6) a point just added gets its id before its names are drawn or saved */
  if (VIEW && ROOT && SNAP && JSON.stringify(ROOT) !== SNAP) { ROOT = norm(JSON.parse(SNAP)); relink(); SNAP = JSON.stringify(ROOT); draft = []; live = null; placing = null; mode = 'select'; full = true; }   /* a view-only plan is put back as it was opened */
  if (mode !== 'route') { pen = false; penStart = null; penRaw = null; penRawH = []; } if (mode !== 'place') placeT = null;
  syncTab(); drawViews(fast); drawChrome(); if (full || !panelFocused()) drawPanel(); save(); if (!fast) cloAsk();
}
let raf = 0; function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; refresh(false, true); }); }
function setMsg(t, c) { msg = t ? { t, c: c || 'note' } : null; if (tab === 'export') drawPanel(); }

/* ---------- editing ---------- */
function riders(e) { if (NAP_ON.includes(e.t)) return S.els.filter(q => q.t === 'dnap' && napPole(S, q) === e);      /* (14 Nov 17:00) a Dummy NAP goes with its pole */
  if (!['pad', 'cabin', 'odc', 'cow', 'box', 'rack'].includes(e.t)) return []; const P = elPoly(e), a = e.w * e.d; return S.els.filter(q => q !== e && q.w * q.d < a && inPoly([q.x, q.y], P)); }
function applyField(k, t) {
  const p = k.split('.'), v = t.value, si = S.site, x = parseFloat(v), r2 = q => Math.round(q * 100) / 100;
  if (p[0] === 'dxf') { if (!['det', 'ph', 'lay'].includes(p[1])) return false; const d = dxfSet(); if (p[1] === 'lay') d.old = !t.checked; else d[p[1]] = !!t.checked; APP.dxf = d; try { if (HOST && HOST.pref) HOST.pref('dxf', d); else localStorage.setItem('cef-dxf', JSON.stringify(d)); } catch (e) { } return true; }      /* (14 Nov) the pages and the kind of the DXF: kept by the app, not in the plan */
  if (p[0] === 'sign') { if (!['by', 'chk', 'apr'].includes(p[1])) return false; APP.sign = Object.assign({}, APP.sign); APP.sign[p[1]] = String(v == null ? '' : v).slice(0, 80); signSave(); needFit.sheets = true; return true; }      /* (22:24) the names on the sheet: kept by the app, not in the plan */
  if (p[0] === 'site') {
    const f = p[1];
    if (['name', 'id', 'by', 'org', 'link', 'serial', 'lat', 'lon', 'kind', 'fence', 'anchor', 'labels', 'cut', 'below', 'clo'].includes(f)) { push('f:' + k); si[f] = v; if (f === 'below' && v !== 'flat') delete si[f]; if (f === 'clo') si.clo = v === 'none' ? 'none' : 'yes';      /* (beta 4.2: the answer is kept, so the app does not ask again) */ if (f === 'name' || f === 'id') { S.sample = false; siteOwnSet(f); } if (f === 'link') siteOwnSet(f);      /* ((beta 7.21, CEF site details) the project name the plan's own; serial: its Serial / reference) */ if (f === 'kind' || f === 'labels' || f === 'cut' || f === 'below' || f === 'clo') needFit.iso = needFit.top = needFit.sheets = true; return true; }
    if (f === 'txt') { push('f:' + k); if (v === 'auto' || v === '') delete si.txt; else si.txt = clamp(num(v, 100), 50, 250); if (!S.room) for (const e of S.els) if (e.t === 'cabin' && e.inside) txtSync(e.inside); needFit.iso = needFit.top = needFit.sheets = true; return true; }      /* (fix 47: the inside of each cabin too, as the Text button does) */
    if (f === 'nm') { if (!NAMES.some(q => q[0] === p[2])) return false; push('f:' + k); si.names = Object.assign({}, si.names); si.names[p[2]] = String(v) === '1'; needFit.iso = needFit.top = needFit.sheets = true; return true; }
    if (f === 'towerShow') { push('f:' + k); si.towerShow = isFinite(x) && x > 0 ? clamp(x, 3, 300) : ''; needFit.iso = needFit.sheets = true; return true; }
    const lim = { L: [2, 500], W: [2, 500], fh: [0.5, 10], post: [1, 20], bh: [0, 200], bearing: [0, 360], wire: [0, 1] }[f]; if (!lim || !isFinite(x)) return false;
    push('f:' + k); si[f] = clamp(x, lim[0], lim[1]); if (f !== 'bearing' && f !== 'post' && f !== 'wire') needFit.iso = needFit.top = true; return true;
  }
  if (p[0] === 'gate') { const q = S.gates[+p[1]]; if (!q) return false; if (p[2] === 'side') { push('f:' + k); q.side = v; return true; } if (!isFinite(x)) return false; push('f:' + k); q[p[2]] = Math.max(p[2] === 'w' ? 0.5 : 0, x); return true; }
  if (p[0] === 'odc') { const c = focus && elById(focus); if (!c) return false; push('f:' + k); if (p[1] === 'cabside') { c.cab = Object.assign({}, c.cab, { side: v === 'R' ? 'R' : v === 'L' ? 'L' : '' }); needFit.sheets = true; return true; }
    if (p[1] === 'cabin') { setEntry(c, v); return true; }
    if (p[1] === 'cabu' || p[1] === 'cabv' || p[1] === 'cabz') { if (!isFinite(x)) return false; const pt = cabPort(S, c, routeGeom(S)); c.cab = Object.assign({}, c.cab, { in: pt.f, iu: r2(pt.lx), iv: r2(pt.ly), iz: r2(pt.iz) }, p[1] === 'cabu' ? { iu: r2(x) } : p[1] === 'cabv' ? { iv: r2(x) } : { iz: r2(x) }); needFit.sheets = true; return true; } if (p[1] === 'caboff') { c.cab = Object.assign({}, c.cab); if (isFinite(x)) c.cab.off = clamp(r2(x), 0.01, 2); else delete c.cab.off; needFit.sheets = true; return true; }
    if (p[1] === 'size') { const q = ODC_SIZES.find(k => k[0] === v); if (!q) return false; c.w = q[2]; c.d = q[3]; c.h = q[4]; needFit.iso = needFit.top = needFit.sheets = true; return true; }      /* beta 4.2: the size of the cabinet */
    if (p[1] === 'w' || p[1] === 'd' || p[1] === 'h') { if (!isFinite(x)) return false; c[p[1]] = clamp(r2(x), p[1] === 'h' ? 0.5 : 0.3, p[1] === 'h' ? 3 : 4); needFit.iso = needFit.top = needFit.sheets = true; return true; }
    c.name = v; return true; }
  if (p[0] === 'stp') {                                  /* beta 4.2: the stairs of the picked pad */
    const e = sel && sel.k === 'el' && elById(sel.id), q = e && Array.isArray(e.steps) ? e.steps[+p[1]] : null; if (!q) return false; const hz = s => s === 'S' || s === 'N';
    if (p[2] === 'side') { if (!SIDEN[v]) return false; push(); q.side = v; const len = hz(v) ? e.w : e.d; q.w = Math.min(num(q.w, 1), len); q.off = r2(clamp(num(q.off, 0), 0, len - q.w)); return true; }
    if (!isFinite(x)) return false; push('f:' + k); const len = hz(q.side) ? e.w : e.d;
    if (p[2] === 'w') { q.w = r2(clamp(x, 0.4, len)); q.off = r2(clamp(num(q.off, 0), 0, len - q.w)); } else if (p[2] === 'off') q.off = r2(clamp(x, 0, len - num(q.w, 1))); else return false;
    return true;
  }
  if (p[0] === 'el') {
    const e = sel && sel.k === 'el' && elById(sel.id), f = p[1]; if (!e) return false;
    if (f === 'name' || f === 'st' || f === 'size') { push('f:' + k); e[f] = v; if (f === 'size' && inRack(e) && rackHost(S, e)) seatItems(S); return true; }      /* (22:24: an ODF takes the height of its size) */
    if (f === 'ty') { push(); if (SBOX[v]) { const B = SBOX[v]; e.ty = v; e.w = B.w; e.d = B.d; e.dp = B.dp; } else delete e.ty; return true; }      /* a service box of the standard takes the size of its frame and its depth */
    if (f === 'bays') { if (e.t !== 'odc') return false; push(); const n0 = bayN(e), nb = clamp(parseInt(v, 10) || 1, 1, 3); e.w = Math.round(num(e.w, 0.8) / n0 * nb * 1000) / 1000; if (nb > 1) e.bays = nb; else delete e.bays; for (const q of S.els) if (inRack(q) && rackHost(S, q) === e && num(q.bay, 0) >= nb) q.bay = nb - 1; seatItems(S); needFit.iso = needFit.sheets = true; return true; }      /* (14 Nov 17:00) more racks: a wider cabinet, each rack the width it had */
    if (f === 'bay') { const host = rackHost(S, e); if (!host || bayN(host) < 2) return false; push(); e.bay = clamp(parseInt(v, 10) || 0, 0, bayN(host) - 1); const u = slotFor(S, host, e, num(e.u, rackOf(host).n)); if (u != null) e.u = u; seatItems(S); return true; }
    if (f === 'osize') { const q = ODC_SIZES.find(k => k[0] === v); if (!q || e.t !== 'odc') return false; push(); e.w = Math.round(q[2] * bayN(e) * 1000) / 1000; e.d = q[3]; e.h = q[4]; needFit.iso = needFit.sheets = true; return true; }      /* beta 4.2: a cabinet takes one of the usual sizes */
    if (f === 'tr') { if (e.t !== 'cabin') return false; push(); if (v === '1') e.tr = 1; else delete e.tr; needFit.iso = needFit.sheets = true; return true; }      /* (fix 47) a cabin or a telco room */
    if (f === 'open') { if (e.t !== 'rack') return false; push(); setRackKind(e, v === '2' ? '2' : v === '1' ? 'O' : 'C'); needFit.iso = needFit.sheets = true; return true; }      /* (fix 47) a closed rack cabinet or an open rack (fix 48: or a 2-post rack) */
    if (f === 'ped') { if (!isPole(e)) return false; push(); if (v === 'P' || v === 'E') e.ped = v; else delete e.ped; needFit.iso = needFit.sheets = true; return true; }      /* (fix 47) the pedestal box at the foot of the pole */
    if (f === 'post') { if (!isPole(e)) return false; push(); const T0 = TYPES[e.t], same = (a, b) => Math.abs(num(a, -1) - b) < 1e-6;      /* (beta 7.22, entrance post) a post in place of the riser pole (no pedestal box with it); its usual size in place of the pole's, and back */
      if (v === 'C' || v === 'G') { if (!postOf(e)) { if (same(e.w, T0.w)) e.w = POST.w; if (same(e.h, T0.h)) e.h = POST.h; } e.post = v; delete e.ped; } else { if (postOf(e)) { if (same(e.w, POST.w)) e.w = T0.w; if (same(e.h, POST.h)) e.h = T0.h; } delete e.post; delete e.pipes; } needFit.iso = needFit.sheets = true; return true; }      /* (beta 7.22, entrance post) a post in place of the riser pole (no pedestal box with it) */
    if (f === 'pipes') { if (!postOf(e)) return false; push(); const n = clamp(parseInt(v, 10) || 1, 1, 6); if (n > 1) e.pipes = n; else delete e.pipes; needFit.iso = needFit.sheets = true; return true; }      /* (beta 7.22, entrance post) how many side by side */
    if (f === 'conc') { if (e.t !== 'exit') return false; push(); if (v === '0') e.conc = false; else delete e.conc; needFit.iso = needFit.sheets = true; return true; }      /* (beta 7.16, CEF drawing) an exit conduit with its concrete block, or its conduits only */
    if (f === 'xp') { if (e.t !== 'pad') return false; push(); const q = clamp(parseInt(v, 10) || 0, 0, 2); if (q) e.xp = q; else delete e.xp; return true; }      /* (14 Nov 17:00) the pad's own exit pipe */
    if (f === 'lad') { push(); if (v === 'auto' || v === 'none') e.lad = v; else { e.lad = clamp(parseInt(v, 10) || 0, 0, 3); e.ladT = 0.5; } return true; }
    if (!isFinite(x)) return false; push('f:' + k);
    if (f === 'u' || f === 'ru') {                         /* where an item sits in its rack, and how many units it takes */
      const host = rackHost(S, e); if (f === 'ru') { e.ru = clamp(Math.round(x), 1, 30); e.ruSet = 1; }
      if (host) { const u = slotFor(S, host, e, f === 'u' ? x : num(e.u, 1)); if (u != null) e.u = u; seatItems(S); } else if (f === 'u') e.u = Math.max(1, Math.round(x));
      return true;
    }
    const on = []; if (SNAPS.includes(e.t)) for (const RR of cables(S)) for (const ff of ['ae', 'ug']) for (const q of RR[ff].pts) if (Math.hypot(q.x - e.x, q.y - e.y) < 0.06) on.push(q);      /* fiber points that sit on the item go with it, as when it is dragged */
    const b = polyBox(elPoly(e)), mv = (dx, dy) => { for (const q of riders(e).concat([e], on)) { q.x = r2(q.x + dx); q.y = r2(q.y + dy); } };
    if (f === 'gl') mv(x - b[0], 0); else if (f === 'gr') mv(S.site.L - b[2] - x, 0); else if (f === 'gb') mv(0, x - b[1]); else if (f === 'gt') mv(0, S.site.W - b[3] - x);
    else if (f === 'rot') e.rot = (x % 360 + 360) % 360;
    else if (f === 'w' || f === 'd') { e[f] = clamp(x, 0.05, 100); if (e.t === 'sbox') delete e.ty; if (TYPES[e.t].rd || ['t3', 't4', 'guy', 'rtt'].includes(e.t)) e.d = e.w; }
    else if (f === 'h') e.h = clamp(x, 0.02, 100); else if (f === 'th') e.th = clamp(x, 1, 300); else if (f === 'ar') e.ar = clamp(x, 1, 200); else if (f === 'z') e.z = clamp(x, 0, 100); else if (f === 'dp') { e.dp = clamp(x, 0.1, 10); if (e.t === 'sbox') delete e.ty; } else return false;
    if (e.t === 'cabin' && e.inside) syncRoom(e.inside, e); if (e.t === 'port' || e.t === 'ac') toWall(e); seatItems(S);
    return true;
  }
  if (p[0] === 'hlpick') return false;      /* (beta 7.41, item 113) the browser's colour picker: taken when it is closed (change), not while it is open */
  if (p[0] === 'stx') { if (!sel || sel.k !== 'stx' || S.room) return false; push('f:' + k + sel.id); const e = stxRec(sel.id, true), t = String(v == null ? '' : v).trim(); if (t) e.t = t.slice(0, 200); else delete e.t; stxTidy(sel.id); return true; }      /* (beta 7.41, item 114) */
  if (p[0] === 'lab') {
    if (!sel || sel.k !== 'lab') return false; const key = sel.key, e = elById(key), r = runById(key); push('f:' + k + key);
    if (e) e.name = v; else if (r) r.name = v; else if (/^note(~.+)?$/.test(key)) { const sfx = key.slice(4), kq = Math.max(0, cables(S).findIndex((q, i) => cableKey(S, i) === sfx)); RTc(kq).note = v; } else { const q = S.lab[key] || (S.lab[key] = {}); q.t = v; }
    return true;
  }
  if (p[0] === 'run') {
    const l = sel && sel.k === 'run' && runById(sel.id), f = p[1]; if (!l) return false;
    if (f === 'st' || f === 'name') { push('f:' + k); l[f] = v; return true; }
    if (f === 'mount') { setMount(l, v); return false; }      /* 2.45.1 / beta 6.9 (it draws by itself) */
    if (f === 'kind') { if (!RUNS[v]) return false; push(); if (Math.abs(num(l.w, 0) - RUNS[l.kind].w) < 1e-6) l.w = RUNS[v].w; if (Math.abs(num(l.z, 0) - RUNS[l.kind].z) < 1e-6) l.z = RUNS[v].z; l.kind = v; if (v === 'trench' && l.dp == null) l.dp = RUNS.trench.dp; return true; }
    if (!isFinite(x)) return false; push('f:' + k); l[f] = f === 'w' ? clamp(x, 0.02, 3) : f === 'dp' ? clamp(x, 0.1, 10) : clamp(x, 0, 60); return true;
  }
  if (p[0] === 'route') {
    if (p[1] === 'note') { push('f:' + k); RT().note = v; return true; }
    if ((p[1] === 'ae' || p[1] === 'ug') && p[2] === 'cable') { push('f:' + k); RT()[p[1]].cable = v; return true; }
    if (p[1] !== 'aerialH' && p[1] !== 'endRise') return false;
    if (!isFinite(x)) return false; push('f:' + k); S.route[p[1]] = clamp(x, p[1] === 'aerialH' ? 0.5 : 0, 60); return true;
  }
  if (p[0] === 'leg') { const l = RT().ug.legs[+p[1]]; if (!l || (v !== 'auto' && (!LEG[v] || v === 'aerial'))) return false; push(); l.type = v; return true; }
  if (p[0] === 'pt') { const q = RT().ae.pts[+p[1]]; if (!q || !isFinite(x)) return false; push(); q.loop = x < 0 ? -1 : x; return true; }      /* (beta 7.2 / 2.45.3: -1, no loop at a closure, which has its loop unless told) */
  if (p[0] === 'photo') { const q = phById(p[1]); if (!q) return false; if (p[2] === 'cap') { push('f:' + k); q.cap = v; return true; } if (p[2] === 'title') { push('f:' + k); q.title = String(v); needFit.sheets = true; return true; } if (p[2] === 'pw') { if (!isFinite(x)) return false; push('f:' + k); const w = r2(Math.max(si.L, si.W) * clamp(x, 10, 60) / 100); if (q.ct) q.ct.w = w; if (q.ci) q.ci.w = w; needFit.sheets = true; return true; } if (!isFinite(x)) return false; push('f:' + k); q.dir = ((x - num(si.bearing, 0)) % 360 + 360) % 360; return true; }
  return false;
}
const r2 = q => Math.round(q * 100) / 100;
/* a porthole belongs on a wall: it goes to the wall nearest to where it is, and lies along it. Gives back that wall. */
/* the doors and aircon units of a cabin, in its panel on the site: a list with a delete button each, and buttons to add */
/* beta 4.2: the stairs of a raised base pad */
const SIDEN = { S: 'front', N: 'back', W: 'left', E: 'right' };
function padStairs(e) {
  const id = esc(e.id), L = Array.isArray(e.steps) ? e.steps : [], hi = num(e.h, 0) >= STEP_MIN; let h = '<h3>Stairs</h3>';
  if (!hi) return h + '<p class="hint">A pad that stands ' + f2(STEP_MIN) + ' m or more above the ground can have stairs. Set its height first.</p>';
  const K = padSteps(e);
  L.forEach((q, i) => { const hz = q.side === 'S' || q.side === 'N';
    h += '<div class="parts"><div class="li"><span>Stairs ' + (i + 1) + ': ' + (K[i] ? K[i].n + ' step' + (K[i].n === 1 ? '' : 's') + ' of ' + Math.round(K[i].rise * 100) + ' cm' : '') + '</span><button class="b s d" data-a="stair-del" data-i="' + i + '" aria-label="Delete stairs ' + (i + 1) + '">×</button></div></div>';
    h += '<div class="row">' + Sel('Side of the pad', 'stp.' + i + '.side', q.side, [['S', 'Front (bottom of the sketch)'], ['N', 'Back'], ['W', 'Left'], ['E', 'Right']]) + F('Width (m)', 'stp.' + i + '.w', q.w) + '</div><div class="one">' + F('From the ' + (hz ? 'left' : 'bottom') + ' end of that side (m)', 'stp.' + i + '.off', q.off) + '</div>'; });
  return h + '<div class="btns"><button class="b s" data-a="stair-add" data-id="' + id + '">Add stairs</button></div><p class="hint">' + (L.length ? 'On the plan, drag the stairs by their dark handle: they slide along the sides of the pad and round its corners, as a gate does on the fence. ' : '') + 'The number of steps follows the height of the pad.</p>';
}
function padStair(e, i, p) { const q = e.steps && e.steps[i]; if (!q) return; const k = slideDoor(q, e.w, e.d, toRoom(e, p)); if (num(q.w, 1) < 0.4) q.w = 0.4; dragNote = 'Stairs on the ' + SIDEN[k.side] + ' side of the pad, ' + f2(q.off) + ' m from its ' + (k.side === 'S' || k.side === 'N' ? 'left' : 'bottom') + ' end'; }
const stairAt = (e, K) => faceXY(e, K.face, K.u, -K.n * K.tread / 2);
function cabinParts(e) {
  const WN = { F: 'front', B: 'back', R: 'right', L: 'left' }, D = cabinDoors(e), A = cabinAcs(e), id = esc(e.id);
  let h = '<h3>Doors and aircon</h3><div class="parts">';
  D.forEach((q, i) => { h += '<div class="li"><span>Door ' + (i + 1) + ': ' + WN[q.face] + ' wall, ' + f2(q.w) + ' m wide</span><button class="b s d" data-a="cdoor-del" data-id="' + id + '" data-i="' + i + '" aria-label="Delete door ' + (i + 1) + '">×</button></div>'; });
  A.forEach((q, i) => { h += '<div class="li"><span>Aircon ' + (i + 1) + ': ' + WN[q.face] + ' wall</span><button class="b s d" data-a="cac-del" data-id="' + id + '" data-i="' + i + '" aria-label="Delete aircon ' + (i + 1) + '">×</button></div>'; });
  if (!D.length && !A.length) h += '<p class="hint">No door and no aircon unit.</p>';
  return h + '</div><div class="btns"><button class="b s" data-a="cdoor-add" data-id="' + id + '">Add a door</button><button class="b s" data-a="cac-add" data-id="' + id + '">Add an aircon unit</button></div><p class="hint">On the plan, drag a door by its dark handle and an aircon unit by its grey handle; they slide along the walls and round the corners. A door\'s width is set inside the cabin, in the form of the cabin.</p>';
}
/* a door of a cabin moved on the site plan: it slides along the walls. g: the door in the inside sketch */
const WALLN = { S: 'front', N: 'back', W: 'left', E: 'right' };
function slideDoor(g, w, d, q) { const k = wallOf(w, d, q[0], q[1]), len = k.side === 'S' || k.side === 'N' ? w : d, along = k.side === 'S' || k.side === 'N' ? k.x : k.y; g.side = k.side; g.w = Math.min(num(g.w, 0.9), len); g.off = Math.round(clamp(along - g.w / 2, 0, len - g.w) * 20) / 20; return k; }
function siteDoor(e, i, p) { if (!e.inside) e.inside = newRoom(e); const g = e.inside.gates[i]; if (!g) return; const k = slideDoor(g, e.w, e.d, toRoom(e, p)); dragNote = 'Door on the ' + WALLN[k.side] + ' wall, ' + f2(g.off) + ' m from its ' + (k.side === 'S' || k.side === 'N' ? 'left' : 'bottom') + ' end'; }
function siteAc(e, i, p) { if (!e.inside) e.inside = newRoom(e); const a = e.inside.els.filter(q => q.t === 'ac')[i]; if (!a) return; const r = toRoom(e, p), k = wallOf(e.w, e.d, r[0], r[1]); a.x = r2(k.x); a.y = r2(k.y); a.rot = k.side === 'S' || k.side === 'N' ? 0 : 90; dragNote = 'Aircon unit on the ' + WALLN[k.side] + ' wall of the cabin'; }
/* where a door's handle is: the middle of the door, on its wall */
const doorAt = (e, q) => faceXY(e, q.face, q.u, 0);
function toWall(e) { if (!S.room) return null; const k = wallOf(S.site.L, S.site.W, e.x, e.y); e.x = r2(k.x); e.y = r2(k.y); e.rot = k.side === 'S' || k.side === 'N' ? 0 : 90; return k; }
/* The porthole of a cabin, moved on the site plan: it slides along the walls and goes to the end of a cable ladder, or to a point of the UG fiber, that is at that wall. */
function sitePort(e, i, p) {
  if (!e.inside) e.inside = newRoom(e); const pe = e.inside.els.filter(q => q.t === 'port')[i]; if (!pe) return;
  const r = toRoom(e, p); let k = wallOf(e.w, e.d, r[0], r[1]), best = null; const C = [];
  for (const run of S.runs) if (run.kind === 'ladder' && run.pts.length > 1) C.push([run.pts[0], 'cable ladder'], [run.pts[run.pts.length - 1], 'cable ladder']);
  for (const RR of cables(S)) for (const q of RR.ug.pts) C.push([[q.x, q.y], 'UG fiber']);
  for (const [c, nm] of C) { const cr = toRoom(e, c), ck = wallOf(e.w, e.d, cr[0], cr[1]), dp = Math.hypot(ck.x - k.x, ck.y - k.y); if (ck.side === k.side && Math.hypot(ck.x - cr[0], ck.y - cr[1]) < 0.6 && dp < 0.45 && (!best || dp < best.d)) best = { d: dp, k: ck, nm }; }
  if (best) k = best.k;
  pe.x = r2(k.x); pe.y = r2(k.y); pe.rot = k.side === 'S' || k.side === 'N' ? 0 : 90;
  dragNote = best ? 'Porthole at the end of the ' + best.nm : 'Porthole on the ' + { S: 'front', N: 'back', W: 'left', E: 'right' }[k.side] + ' wall of the cabin · it snaps to the end of a cable ladder';
}
/* On the site sketch a cable ladder stops at the wall of a cabin: what is inside is drawn in the sketch of the inside.
   A ladder point put inside a cabin goes straight to the wall, so the ladder stays square. It takes the porthole only when that is right there; otherwise the porthole is the thing to move. */
function wallStop(c, r) {
  const k = wallOf(c.w, c.d, r[0], r[1]), near = cabinPorts(c).filter(q => q.side === k.side).map(q => ({ q, d: Math.hypot(q.x - k.x, q.y - k.y) })).sort((a, b) => a.d - b.d)[0], on = near && near.d < 0.12, w = on ? near.q.at : fromRoom(c, [k.x, k.y]);
  return { q: [r2(w[0]), r2(w[1])], port: !!on, note: on ? 'On the porthole of the cabin' : 'At the wall of the cabin · a ladder outside stops here' + (near && near.d < 3 ? ' · the porthole is ' + f2(near.d) + ' m along the wall: pick the cabin and drag its blue handle here' : '') };
}
function atCabinWall(p) { if (S.room) return null; const c = S.els.find(e => e.t === 'cabin' && inCabin(e, p, 0.02)); return c ? wallStop(c, toRoom(c, p)) : null; }
/* a short word in the status line about what the app just did; it goes away by itself */
let sayT = 0; var sayNow = '';      /* (15 Nov) sayNow: the message now in the status line (a note while dragging is not one) */
function say(t) { dragNote = sayNow = t; clearTimeout(sayT); sayT = setTimeout(() => { if (dragNote === t) { dragNote = sayNow = ''; drawChrome(); } }, 6000); }
/* a ladder that was drawn through the wall of a cabin is cut where it goes in */
function stopAtCabins(P) {
  if (S.room) return P; const inC = p => S.els.find(e => e.t === 'cabin' && inCabin(e, p, 0.02));
  const cut = Q => { for (let i = 1; i < Q.length; i++) { const c = inC(Q[i]); if (c && !inC(Q[i - 1])) { const a = toRoom(c, Q[i - 1]), b = toRoom(c, Q[i]), t = clipT(a, b, [0, 0, c.w, c.d]), w = wallStop(c, t ? [a[0] + (b[0] - a[0]) * t[0], a[1] + (b[1] - a[1]) * t[0]] : b); say('The ladder was cut at the cabin. ' + w.note); return Q.slice(0, i).concat([w.q]); } } return Q; };
  return cut(cut(P).slice().reverse()).reverse();
}
/* a rack item that was moved or added takes a free place in the rack it is now in */
function settle(e) { if (e && inRack(e)) { const host = rackHost(S, e); if (host) { const u = slotFor(S, host, e, e.u != null ? e.u : rackOf(host).n - units(e) - 1); if (u != null) e.u = u; } } seatItems(S); }
/* the porthole of a cabin, on the site sketch: cables and ladders snap to it */
function portPt(m) { if (S.room) return null; const pa = portAt(S, m, 0.5); return pa ? [r2(pa.port.at[0]), r2(pa.port.at[1])] : null; }
const SN = () => S.room ? 0.25 : 0.4;
/* a ladder drawn in a room hangs under the ceiling */
function fixRun(r) { if (S.room && r.kind === 'part') r.pts = r.pts.map(onRoomWall); if (S.room && r.kind === 'ladder') r.z = Math.max(0.5, Math.min(RUNS.ladder.z, Math.round((num(S.site.fh, 2.8) - 0.5) * 10) / 10)); ladWall(r); return r; }
/* 2.45.1 / beta 6.9: a ladder on the wall goes onto the walls it is near; a standing one drawn along a wall is offered the wall */
function ladWall(r) {
  if (!r || r.kind !== 'ladder') return; const W = wallSegs(S);
  if (isWallLad(r)) { const n0 = r.pts.length, n = wallFit(S, r), z = num(r.z, RUNS.ladder.z), nc = r.pts.length - n0; say(n ? 'Cable ladder on the wall, flat on it: ' + n + ' of its ' + n0 + ' points on the wall' + (nc > 0 ? ', ' + (nc > 1 ? nc + ' corners' : 'the corner') + ' put in' : '') + ', its rails ' + f2(z) + ' and ' + f2(z + num(r.w, RUNS.ladder.w)) + ' m above the floor.' : 'No wall near this ladder to fix it on. Draw it along a wall' + (S.room ? '' : ' of a cabin or structure') + ', or set it Standing.'); return; }      /* (beta 7.2 / 2.45.3) */
  if (W.length && r.pts.every(p => wallNear(W, p, 0.8))) say('This ladder runs along a wall. To fix it flat on the wall: Mounting, On the wall (over the drawing, or in its form).');
}
const ladOnWall = () => mode === 'run' && runKind === 'ladder' && runOpt.ladder.mount === 'wall';      /* beta 7.2 / 2.45.3: a ladder is being drawn On the wall */
function setMount(r, v) { if (!r || r.kind !== 'ladder') return; push(); if (v === 'wall') r.mount = 'wall'; else delete r.mount; runOpt.ladder.mount = v === 'wall' ? 'wall' : ''; if (v === 'wall') ladWall(r); else say('Cable ladder standing: ' + (S.room ? 'hung from the ceiling' : 'on posts') + ', as before.'); needFit.iso = needFit.sheets = true; refresh(true); }
/* the nearest point on lines of the given kinds: drawn runs, or legs of the fiber. A point close to an end goes to the end. */
function nearLine(p, lines, tol, free) {      /* (beta 7.16, CEF drawing) free: the nearest point itself, as on the line a ladder follows, whose stations round its bends are no ends */
  let best = null;
  for (const P of lines) for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; if (l2 < 1e-6) continue;
    let t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1); const L = Math.sqrt(l2); if (free) { /* no pull to the ends */ } else if (t * L < 0.4) t = 0; else if ((1 - t) * L < 0.4) t = 1;
    const q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < tol && (!best || d < best.d)) best = { q: [r2(q[0]), r2(q[1])], d };
  }
  return best;
}
const runLines = kinds => S.runs.filter(r => kinds.indexOf(r.kind) >= 0).map(r => r.pts);
const legLines = types => routeGeom(S).legs.filter(l => types.indexOf(l.type) >= 0).map(l => [l.a, l.b]);
/* the ends of the other fiber: where AE and UG are meant to meet */
const otherEnds = f => { const o = [], P = RT()[f === 'ae' ? 'ug' : 'ae'].pts; if (P.length) { o.push([P[0].x, P[0].y]); if (P.length > 1) o.push([P[P.length - 1].x, P[P.length - 1].y]); } return o; };
/* things that belong together snap together while one of them is dragged */
function relSnap(e, raw) {
  const near = (types, tol) => { let b = null; for (const q of S.els) if (q !== e && types.indexOf(q.t) >= 0) { const d = Math.hypot(q.x - raw[0], q.y - raw[1]); if (d < tol && (!b || d < b.d)) b = { q, d }; } return b; };
  if (inRack(e)) { const h = near(['odc', 'rack'], S.room ? 0.45 : 0.9); if (h) return { p: [h.q.x, h.q.y], note: TYPES[e.t].s + (h.q.t === 'rack' ? ' in the rack' : ' in the cabinet: its door opens') + ' · drag it up or down in the isometric to set its rack units' }; }
  if (e.t === 'dnap') { const h = near(NAP_ON, 1); if (h) { const m = napSpot(h.q, raw, e); e.rot = m.rot; return { p: m.p, note: 'Dummy NAP on the ' + tyOf(h.q).n.toLowerCase() + ', its bottom ' + f1(num(e.z, 3)) + ' m up' }; } }      /* (14 Nov 17:00) onto the side of the pole it is dropped by */
  if (e.t === 'clo') { const h = near(['rpole', 'epole'], 0.9); if (h) return { p: [h.q.x, h.q.y], note: 'Closure on the pole, at the AE cable' }; const pit = near(['hh', 'sbox'], 0.7); if (pit) return { p: [pit.q.x, pit.q.y], note: 'Closure in the ' + tyOf(pit.q).n.toLowerCase() }; }
  if (e.t === 'hh' || e.t === 'sbox') { const a = nearLine(raw, legLines(['ug', 'xug']), 0.7), b = nearLine(raw, runLines(['conduit', 'encase', 'trench']), 0.7), c = a && (!b || a.d <= b.d) ? a : b; if (c) return { p: c.q, note: tyOf(e).n + ' on the ' + (c === a ? 'underground cable' : 'conduit or trench') }; }
  if (e.t === 'exit') { const ends = []; for (const r of S.runs) if (r.kind !== 'ladder') ends.push(r.pts[0], r.pts[r.pts.length - 1]); for (const l of legLines(['ug', 'xug'])) ends.push(l[0], l[1]); let b = null; for (const q of ends) { const d = Math.hypot(q[0] - raw[0], q[1] - raw[1]); if (d < 0.7 && (!b || d < b.d)) b = { q, d }; } if (b) return { p: [b.q[0], b.q[1]], note: 'Exit conduit at the end of the buried conduit' }; }
  return null;
}
/* the item a point snaps onto: the nearest one in reach. An ODF or a closure wins over the cabinet, pole or box it sits in. For a cable, an ODF in the sketch of the inside of a cabin counts too. */
function snapItem(m, cable) {
  let b = null; const r = SN();
  for (const e of S.els) if (SNAPS.includes(e.t)) { const d = Math.hypot(e.x - m[0], e.y - m[1]), rr = cable && !S.room ? (isPole(e) ? Math.max(r, Math.min(1.2, 16 * unit('top'))) : Math.max(r, Math.min(0.6, 10 * unit('top')))) : r;      /* beta 4.2: a cable is taken from further away, by a pole most of all */ if (d < rr && (!b || d - (e.t === 'odf' || e.t === 'clo' ? 0.08 : 0) < b.d)) b = { d: d - (e.t === 'odf' || e.t === 'clo' ? 0.08 : 0), p: [e.x, e.y], note: 'On the ' + tyOf(e).n.toLowerCase() + (e.t === 'clo' ? ': the cable goes in at its entrance' : '') }; }
  if (cable && !S.room) { const rc = Math.max(r, Math.min(0.6, 10 * unit('top'))), o = odfInCabin(S, m, rc); if (o && (!b || o.d - 0.08 < b.d)) b = { d: o.d - 0.08, p: [r2(o.at[0]), r2(o.at[1])], note: 'On the ODF in the ' + roomWord(o.cabin) + ': the fiber ends here, at its rack units' };
    const q = pen || fib === 'ug' ? inSnap(m, rc) : null; if (q && (!b || q.d < b.d)) b = q;      /* 2.45.1 / beta 6.9 (not while the AE fiber alone is drawn) */
    if (b && pen && / porthole /.test(b.note)) {      /* (beta 7.16, CEF drawing) the chain Conduit > Exit Conduit > Porthole: a tap by a porthole with an exit conduit at its foot takes the exit conduit first, when the cable comes from the ground; tapped again, the porthole */
      const C = penCur(), l = C.length ? C[C.length - 1] : penStart, ex = l && !portAt(S, l, 0.3) && !S.runs.some(r => r.kind === 'ladder' && onRun(r, l, 0.3)) ? S.els.find(e => e.t === 'exit' && Math.hypot(e.x - m[0], e.y - m[1]) < rc && Math.hypot(e.x - b.p[0], e.y - b.p[1]) < 0.8) : null;
      if (ex && Math.hypot(l[0] - ex.x, l[1] - ex.y) > 0.1) b = { d: Math.hypot(ex.x - m[0], ex.y - m[1]), p: [ex.x, ex.y], note: 'On the exit conduit: the cable comes up it to the porthole · tap again for the porthole' }; }
  }
  return b;
}
/* 2.45.1 / beta 6.9: a point of the cable on the site snaps onto what is inside a cabin (in the sketch of its inside) and onto its porthole: the rack (the ODF in
   it, else the rack), the porthole, and the cable ladder anywhere along its line (the nearest point on it); a ladder on the site too. Each within rc. */
function inSnap(m, rc) {
  let b = null; const put = (d, p, note) => { if (d < rc && (!b || d < b.d)) b = { d, p: [r2(p[0]), r2(p[1])], note }; };
  for (const c of S.els) if (c.t === 'cabin') {
    const I = c.inside, rm = toRoom(c, m), F = p => fromRoom(c, p), w = roomWord(c);
    for (const q of cabinPorts(c)) put(Math.hypot(q.at[0] - m[0], q.at[1] - m[1]) - 0.06, q.at, 'On the porthole of the ' + w + ': the fiber goes through the wall here');
    if (!I || !Array.isArray(I.els)) continue;
    for (const q of I.els) if (q.t === 'rack') { const od = rackItems(I, q).find(e => e.t === 'odf'), at = od ? [od.x, od.y] : [q.x, q.y], d = inPoly(rm, elPoly(q)) ? 0 : Math.hypot(q.x - rm[0], q.y - rm[1]); put(d - 0.1, F(at), od ? 'On the ODF in the rack: the fiber ends here, at its rack units' : 'On the rack'); }
    for (const r of I.runs || []) if (r.kind === 'ladder' && r.pts && r.pts.length > 1) { const k = nearLine(rm, [ladPath(r).map(q => q.p)], rc, 1); if (k) put(k.d + 0.05, F(k.q), 'On the cable ladder' + (isWallLad(r) ? ' on the wall' : '') + ': the fiber runs along it'); }      /* (beta 7.16, CEF drawing: onto the ladder where it is tapped; before, a tap within 0.4 m of a station of its bends was pulled onto that station, and then too far from where it was tapped to snap at all) */
  }
  for (const r of S.runs) if (r.kind === 'ladder' && r.pts && r.pts.length > 1) { const k = nearLine(m, [ladPath(r).map(q => q.p)], rc, 1); if (k) put(k.d + 0.05, k.q, 'On the cable ladder: the fiber runs along it'); }
  return b;
}
/* a point inside a room that is near one of its walls goes onto it: where a partition wall ends */
function onRoomWall(p) { const L = S.site.L, W = S.site.W, t = 0.25; let x = clamp(p[0], 0, L), y = clamp(p[1], 0, W); if (x < t) x = 0; else if (x > L - t) x = L; if (y < t) y = 0; else if (y > W - t) y = W; return [r2(x), r2(y)]; }
let snapSay = '';      /* 2.45.1 / beta 6.9: what the last tap of the cable snapped onto */
function snapPt(m) { snapSay = ''; { const q = snapItem(m, mode === 'route'); if (q) { if (mode === 'route') snapSay = q.note; return q.p; } } if (S.room && mode === 'run' && runKind === 'part') return onRoomWall([snap(m[0]), snap(m[1])]); { const q = portPt(m); if (q) return q; } if (mode === 'run' && runKind === 'ladder' && runOpt.ladder.mount === 'wall') { const w = wallPt(wallSegs(S), m); if (w) { say('On the wall'); return w; } } else if (mode === 'run' && runKind === 'ladder') { const w = atCabinWall(m); if (w) return w.q; }      /* (beta 7.2 / 2.45.3: a ladder drawn On the wall: each point onto the wall) */ if (mode === 'route') { for (const q of otherEnds(fib)) if (Math.hypot(q[0] - m[0], q[1] - m[1]) < 0.4) return q; if (fib === 'ug') { const r = nearLine(m, runLines(['ladder', 'conduit', 'encase', 'trench']), 0.3); if (r) return r.q; } } return [snap(m[0]), snap(m[1])]; }
/* a point being dragged: it snaps onto poles and cabinets, and lines up with its neighbours when it comes close */
function movePt(raw, nb, cable, lad) {
  { const q = snapItem(raw, !!cable); if (q) { dragNote = q.note; return q.p; } }
  { const q = portPt(raw); if (q) { dragNote = 'On the porthole of the cabin'; return q; } }
  if (lad) { const w = atCabinWall(raw); if (w) { dragNote = w.note; return w.q; } }
  if (cable) for (const q of otherEnds(cable)) if (Math.hypot(q[0] - raw[0], q[1] - raw[1]) < 0.4) { dragNote = 'AE and UG meet here'; return q; }
  if (cable === 'ug') { const r = nearLine(raw, runLines(['ladder', 'conduit', 'encase', 'trench']), 0.3); if (r) { dragNote = 'UG fiber on the ladder, conduit or trench: it follows it'; return r.q; } }   /* the UG cable follows ladders, conduits and trenches */
  dragNote = '';
  const t = Math.max(0.15, 8 * unit('top')); let x = snap(raw[0]), y = snap(raw[1]);
  if (autoAlign) for (const p of nb) if (p) { if (Math.abs(raw[0] - p[0]) < t) x = p[0]; if (Math.abs(raw[1] - p[1]) < t) y = p[1]; }
  return [x, y];
}
function cleanPts(P) {
  const o = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05);
  for (let i = o.length - 2; i > 0; i--) { const a = o[i - 1], b = o[i], c = o[i + 1]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 0.02 * Math.hypot(c[0] - a[0], c[1] - a[1]) && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0) o.splice(i, 1); }
  return o;
}
/* a freehand stroke is finished: straighten it, then add it to the fiber route or to a drawn run */
function finishStroke(st) {
  snapSay = '';
  const u = unit('top'), tol = clamp(11 * u, 0.12, 1.5), tolEnd = Math.max(0.5, 16 * u); let len = 0; for (let i = 1; i < st.length; i++) len += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]);
  if (st.length < 2 || len < Math.max(0.3, 2 * tol)) return false;
  if (mode === 'route' && pen && !S.room) {              /* beta 4.2: one line for the whole route */
    const C = penCur(), start = C.length ? C[C.length - 1] : penStart, H = strokeHelpers(S, null);
    const pts = tidyStroke(start ? [start].concat(st) : st, { tol, tolEnd, align: autoAlign, start, pts: H.pts, guides: H.guides, free: p => !!cabinOf(S, p, 0.1) }); if (pts.length < 2) return false;      /* (beta 7.16, CEF drawing: free, what is drawn inside a cabin stays inside it, not pulled onto its wall) */
    penAdd(viaItems(S, pts, Math.max(0.5, tolEnd * 0.8)).slice(start ? 1 : 0)); return true;
  }
  if (mode === 'route') {
    const R = RT()[fib], last = R.pts[R.pts.length - 1], start = last ? [last.x, last.y] : null, H = strokeHelpers(S, fib, RT());
    const pts = tidyStroke(start ? [start].concat(st) : st, { tol, tolEnd, align: autoAlign, start, pts: H.pts, guides: H.guides }); if (pts.length < 2) return false;
    push(); pts.forEach((q, i) => { if (i === 0 && last) return; addPt(q); });
  } else {
    const cur = sel && sel.k === 'run' ? runById(sel.id) : null, ext = !draft.length && cur && cur.kind === runKind ? cur : null, H = strokeHelpers(S, ext), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < Math.max(0.6, 18 * u);
    let start = null, pre = false;
    if (draft.length) start = draft[draft.length - 1]; else if (ext) { const e0 = ext.pts[0], e1 = ext.pts[ext.pts.length - 1]; if (near(st[0], e1)) start = e1; else if (near(st[0], e0)) { start = e0; pre = true; } }
    const pts0 = tidyStroke(start ? [start].concat(st) : st, { tol, tolEnd, align: autoAlign, start, pts: H.pts, guides: H.guides }), pts = runKind === 'ladder' ? cleanPts(ladOnWall() || isWallLad(ext) ? pts0 : stopAtCabins(pts0)) : pts0; if (pts.length < 2) return false;      /* (beta 7.2 / 2.45.3: one On the wall runs along the wall of a cabin: not cut there; fixRun puts it on the wall) */
    push();
    if (draft.length) { const r = fixRun(newRunO(runKind, cleanPts(draft.concat(pts.slice(1))), S)); draft = []; S.runs.push(r); sel = { k: 'run', id: r.id }; }
    else if (start && ext) { ext.pts = cleanPts(pre ? pts.slice(1).reverse().concat(ext.pts) : ext.pts.concat(pts.slice(1))); if (isWallLad(ext)) ladWall(ext); }
    else { const r = fixRun(newRunO(runKind, pts, S)); S.runs.push(r); sel = { k: 'run', id: r.id }; }
  }
  return true;
}
function addEl(t, bay) {
  if (!TYPES[t]) return;
  if (focus) { const c = elById(focus); if (!c || !inRack({ t })) return; push(); const e = newEl(t, c.x, c.y); if (bay != null && bay !== '' && bayN(c) > 1) e.bay = clamp(parseInt(bay, 10) || 0, 0, bayN(c) - 1); S.els.push(e); settle(e); sel = { k: 'el', id: e.id }; refresh(true); panel.scrollTop = 0; return; }
  push(); const { x, y, o } = addPlace(t);
  const e = Object.assign(newEl(t, x, y), o); S.els.push(e); if (t === 'port' || t === 'ac') toWall(e); if (t === 'dnap') napPut(e, null); settle(e);
  sel = { k: 'el', id: e.id }; tab = 'els'; mode = 'select'; needFit.iso = true; needTop(); refresh(true); panel.scrollTop = 0;
}
/* (14 Nov) where a new item of this kind stands when no place is given, and what it starts with (a wall item's height). The tray of items sets the
   item down where the plan is tapped instead; a rack item tapped off every cabinet, and an item of a cabin's wall, still come here. */
function addPlace(t) {
  const L = S.site.L, W = S.site.W, room = !!S.room, o = {}; let x = snap(L / 2), y = snap(W / 2);
  /* an ODF or rack equipment goes into a rack or cabinet that has none of its kind yet; on a site with no cabinet, an ODF goes onto a cabin */
  const host = inRack({ t }) ? S.els.find(q => (q.t === 'odc' || q.t === 'rack') && !rackItems(S, q).some(i => i.t === t)) || (room ? S.els.find(q => q.t === 'rack') : t === 'odf' ? S.els.find(q => q.t === 'cabin' && !S.els.some(i => i.t === 'odf' && hostOf(S, [i.x, i.y], i) === q)) : null) : null;
  if (host) { x = host.x; y = host.y; }
  else if (t === 'port' && room) { x = S.els.some(q => q.t === 'port' && q.x > L - 0.05) ? 0 : L; y = snap(W / 2); o.z = Math.round((num(S.site.fh, 2.8) - 0.45) * 10) / 10; }
  else if (t === 'ac' && room) { const used = S.els.filter(q => q.t === 'ac').map(q => wallOf(L, W, q.x, q.y).side), sd = ['E', 'W', 'N', 'S'].find(k => used.indexOf(k) < 0) || 'E'; x = sd === 'E' ? L : sd === 'W' ? 0 : snap(L * 0.7); y = sd === 'N' ? W : sd === 'S' ? 0 : snap(W * 0.7); o.z = Math.round(Math.max(0, num(S.site.fh, 2.8) - 1.1) * 10) / 10; }      /* on a wall without one, high up */
  else if ((t === 'rack' || t === 'orack' || t === 'rack2') && room) {                       /* racks stand in a row at the back wall, their fronts to the door (fix 47: an open rack too; fix 48: a 2-post rack, its feet at the same line) */
    y = r2(Math.max(TYPES[t].d / 2, W - 0.3 - TYPES[t].d / 2)); let ok = false;
    for (let i = 0; i < 14 && !ok; i++) { const c = r2(L / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TYPES.rack.w); if (c >= TYPES.rack.w / 2 && c <= L - TYPES.rack.w / 2 && !S.els.some(q => Math.hypot(q.x - c, q.y - y) < 0.5)) { x = c; ok = true; } }
  }
  else { const step = room ? 0.7 : 1.2; let n = 0; while (n++ < 60 && S.els.some(q => Math.hypot(q.x - x, q.y - y) < (room ? 0.5 : 0.7))) { x = snap(x + step); if (x > L - 0.5) { x = room ? 0.5 : 1; y = snap(y - step); } } }
  return { x, y, o };
}
/* into a cabin, into the rack of a cabinet, and back to the site */
function roomIn(id) {
  const e = ROOT.els.find(q => q.id === id && q.t === 'cabin'); if (!e) return;
  if (!e.inside) { push(); e.inside = newRoom(e); txtSync(e.inside); } else syncRoom(e.inside, e);      /* (fix 47) a new inside takes the size of the names of the plan; the Text button sets every inside */
  inId = e.id; S = e.inside; cabN = 0; penReset(); sel = null; mode = 'select'; draft = []; dragNote = ''; tab = tabSync = 'els'; openTab = null; needFit.top = needFit.iso = true;
  if (view === 'sheets' || view === 'iso') view = wide() ? 'both' : 'top'; active = 'top'; refresh(true); panel.scrollTop = 0;
}
function focusIn(id) {
  const e = ROOT.els.find(q => q.id === id && q.t === 'odc'); if (!e || S.room) return;
  focus = e.id; focusTurn = 0; backView = view; view = 'iso'; active = 'iso'; sel = null; mode = 'select'; draft = []; needFit.iso = true; refresh(true); panel.scrollTop = 0;
}
function goBack() {
  if (focus) { sel = { k: 'el', id: focus }; focus = null; view = backView === 'both' && !wide() ? 'top' : backView || 'top'; if (view !== 'both') active = view; }
  else if (inId) { sel = { k: 'el', id: inId }; inId = null; S = ROOT; cabN = 0; penReset(); }
  else return;
  mode = 'select'; draft = []; live = null; dragNote = ''; tab = tabSync = 'els'; openTab = null; needFit.top = needFit.iso = needFit.sheets = true; refresh(true); panel.scrollTop = 0;
}
function delSel() { if (VIEW) return;
  if (!sel) return; push();
  if (sel.k === 'pic') { const p = phById(sel.id); if (p) delete p[sel.v === 't' ? 'ct' : 'ci']; needFit.sheets = true; } else if (sel.k === 'gate') S.gates.splice(sel.i, 1); else if (sel.k === 'el' || sel.k === 'run') { const id = sel.id, e = sel.k === 'el' ? elById(id) : null;      /* (15 Nov) its names go with it (Undo brings them back) */
    if (S.lab) { for (const k of Object.keys(S.lab)) if (k === id || k === 'dep' + id || k === 'gl' + id || k === 'ped' + id || k.indexOf('lenr' + id + '_') === 0 || k.indexOf('port' + id + '_') === 0 || k.indexOf('lenr.' + id + '.') === 0 || k === 'port.' + id || k.indexOf('port.' + id + '.') === 0) delete S.lab[k]; if (e && e.inside) for (const q of e.inside.els || []) delete S.lab['in' + q.id]; }
    if (sel.k === 'el') S.els = S.els.filter(q => q.id !== id); else S.runs = S.runs.filter(q => q.id !== id); } else if (sel.k === 'photo') S.photos = S.photos.filter(e => e.id !== sel.id); else if (sel.k === 'pt') delPt(sel.f, sel.i, sel.c || 0); else if (sel.k === 'lab') { hist.pop(); return; }
  sel = null; needFit.iso = true; refresh(true);
}
function delPt(f, i, c) { const R = (c == null ? RT() : RTc(c))[f]; if (!R || !R.pts[i]) return; R.pts.splice(i, 1); if (f === 'ug') { if (R.legs.length) R.legs.splice(Math.min(i, R.legs.length - 1), 1); R.legs.length = Math.max(0, R.pts.length - 1); } }
/* one more point on the fiber that is being drawn */
function addPt(q) {
  const R = RT()[fib]; if (fib === 'ae') { R.pts.push({ x: q[0], y: q[1], loop: 0 }); return; }
  const l = R.pts[R.pts.length - 1], C = l && !S.room ? cabPath(S, [l.x, l.y], q) : null, F = C || (l && !S.room && !carrier(S, [l.x, l.y], q) ? followRuns(S, [l.x, l.y], q) : null);      /* (2.45.1 / beta 6.9: into a cabin: the exit conduit, the porthole, the ladder) */      /* beta 4.2: between two points the UG cable takes the trench, conduit and ladder that lead from one to the other */
  for (const p of F ? F.slice(1) : [q]) { R.pts.push({ x: p[0], y: p[1] }); if (R.pts.length > 1) R.legs.push({ type: 'auto' }); }
}
function action(a, b) {
  const d = b ? b.dataset : {};
  if (VIEW && VIEW_OK.indexOf(a) < 0) { say('View only: ' + VIEW); drawChrome(); return; }
  switch (a) {
    case 'add': addEl(d.t, d.bay); return;
    case 'it-eye': { const q = d.kind === 'run' ? runById(d.id) : elById(d.id); if (!q) return; push();      /* (14 Nov) hide an item on the drawings and the sheets, or show it again */
      const hs = d.kind === 'run' ? null : rackHost(S, q), show = d.kind === 'run' ? !!q.hid : hidEl(S, q), wh = show && hs && hs.hid ? hs : null;      /* (15 Nov) Show on an item whose rack is hidden shows the rack too */
      if (show) { delete q.hid; if (wh) delete wh.hid; } else q.hid = 1;
      if (q.hid && sel && (sel.k === 'el' || sel.k === 'run') && sel.id === q.id) sel = null; needFit.iso = needFit.sheets = true;
      const nm = d.kind === 'run' ? q.name || RUNS[q.kind].n : q.name || tyOf(q).n;      /* (15 Nov) the message points to the button that brings it back */
      say(q.hid ? hidSay('Hidden.') : 'Shown again: ' + nm + (wh ? ', with ' + elLabel(S, wh) : '') + '.'); refresh(true); return; }
    case 'hid-all': { push(); for (const q of S.els.concat(S.runs)) delete q.hid; for (const k in (S.lab || {})) if (S.lab[k]) delete S.lab[k].off;      /* (15 Nov) Show all, on this level: one Undo hides them again */
      const nm = namesOff; namesOff = false; hidOpen = false; needFit.iso = needFit.sheets = true; say(nm ? 'All shown again, the names too. Undo hides again what you hid one by one.' : 'All shown again. Undo hides them again.'); refresh(true); return; }      /* (the Names button is not in Undo) */
    case 'it-del': { const q = d.kind === 'run' ? runById(d.id) : elById(d.id); if (!q) return; const nm = d.kind === 'run' ? q.name || RUNS[q.kind].n : q.name || tyOf(q).n;
      sel = { k: d.kind === 'run' ? 'run' : 'el', id: d.id }; delSel(); say('Deleted: ' + nm + '. Undo brings it back.'); return; }
    case 'sel': sel = { k: d.kind, id: d.id }; needTop(); refresh(true); panel.scrollTop = 0; return;
    case 'rot': { const e = sel && elById(sel.id); if (e) { push(); e.rot = (num(e.rot, 0) + 90) % 360; refresh(true); } return; }
    case 'dup': { if (sel && sel.k === 'el' && !rackHost(S, elById(sel.id) || {}) && cefCopyGo()) return; const e = sel && elById(sel.id); if (e) {      /* (stage 32) Copy: base point and place (a mouse), or beside it, picked (a finger); an item in a rack: in its rack, as before */ push(); const inR = !!rackHost(S, e), c = Object.assign({}, e, { id: uid(), x: inR ? e.x : snap(e.x + (S.room ? 0.6 : 1)), y: inR ? e.y : snap(e.y - (S.room ? 0 : 1)) }); delete c.inside; if (inR) delete c.u; if (e.inside) c.inside = JSON.parse(JSON.stringify(e.inside)); S.els.push(c); settle(c); sel = { k: 'el', id: c.id }; refresh(true); } return; }
    case 'del': delPicks(); return;      /* (stage 32, item 91: all that is picked) */
    case 'gate-add': push(); S.gates.push(S.room ? { side: 'S', off: Math.max(0, snap(S.site.L / 2 - 0.45)), w: Math.min(0.9, S.site.L) } : gateFree(+d.w || 4)); if (!S.room) { sel = { k: 'gate', i: S.gates.length - 1 }; tab = 'els'; mode = 'select'; needTop(); } refresh(true); return;      /* (14 Nov: picked wherever it was added from) */
    case 'room-in': { const id = d.id || (sel && sel.k === 'el' ? sel.id : null); if (!id) return; if (focus) { cabDraw = false; goBack(); } roomIn(id); return; }      /* (15 Nov) also from a row of the card of what is hidden (from an opened rack too: it is closed first) */
    case 'focus-in': if (d.id) focusIn(d.id); else if (sel && sel.k === 'el') focusIn(sel.id); return;
    case 'back': cabDraw = false; goBack(); return;
    case 'to-splice': saveNow(); if (HOST && HOST.toSplice) HOST.toSplice({ pole: d.pole || '', el: d.el || '', at: placeOf() }); return;      /* (beta 7.69, navigation 3) */
    case 'pin-on': { const p = phById(d.id); if (!p) return; push(); if (p.pin === false) delete p.pin; else p.pin = false; if (sel && sel.k === 'photo' && sel.id === p.id) { sel = p.ct ? { k: 'pic', id: p.id, v: 't' } : p.ci ? { k: 'pic', id: p.id, v: 'i' } : null; if (!sel) openTab = 'photos'; } needFit.sheets = true; refresh(true); return; }      /* beta 4.2: the number of a photo on the plan, shown or hidden */
    case 'stair-add': { const e = sel && sel.k === 'el' ? elById(sel.id) : null; if (!e || e.t !== 'pad' || num(e.h, 0) < STEP_MIN) return; push(); const L = Array.isArray(e.steps) ? e.steps.slice() : [], sd = ['S', 'E', 'N', 'W'].find(s => !L.some(q => q.side === s)) || 'S', len = sd === 'S' || sd === 'N' ? e.w : e.d, w = Math.min(1, len); L.push({ side: sd, off: r2(Math.max(0, (len - w) / 2)), w }); e.steps = L; needFit.iso = needFit.sheets = true; refresh(true); return; }      /* beta 4.2: stairs at a raised pad */
    case 'stair-del': { const e = sel && sel.k === 'el' ? elById(sel.id) : null; if (!e || !Array.isArray(e.steps)) return; push(); e.steps = e.steps.filter((q, i) => i !== +d.i); if (!e.steps.length) delete e.steps; needFit.iso = needFit.sheets = true; refresh(true); return; }
    case 'cab-draw': if (!focus) return; cabDraw = !cabDraw; if (cabDraw) { sel = null; say('Tap in the cabinet where the cable turns, from where it comes in to the ODF.'); } refresh(true); return;      /* beta 4.2: the cable inside the opened cabinet, drawn by hand */
    case 'cab-undo': { const c = focus && elById(focus); if (!c || !c.cab || !Array.isArray(c.cab.path) || !c.cab.path.length) return; push(); const P = c.cab.path.slice(0, -1); c.cab = Object.assign({}, c.cab); if (P.length) c.cab.path = P; else delete c.cab.path; needFit.sheets = true; refresh(true); return; }
    case 'cab-auto': { const c = focus && elById(focus); if (!c || !c.cab) return; push(); c.cab = Object.assign({}, c.cab); delete c.cab.path; cabDraw = false; needFit.sheets = true; refresh(true); return; }
    case 'port-level': { const e = sel && sel.k === 'el' && elById(sel.id); if (e && e.t === 'port' && isFinite(+d.z)) { push(); e.z = r2(clamp(+d.z, 0.3, Math.max(0.3, num(S.site.fh, 2.8) - 0.2))); refresh(true); } return; }
    case 'gate-del': push(); S.gates.splice(+d.i, 1); refresh(true); return;
    case 'photo-take': takePhoto(); return;
    case 'photo-pick': pickPictures(); return;
    case 'pic-on': if (mode === 'photo') { mode = 'select'; placing = null; } picToggle(d.id, d.v); return;      /* (22:24) put on a drawing by hand: the tap that marks the photo is no longer waited for */
    case 'gps': useGps(); return;
    case 'site-same': { const df = S === ROOT ? siteDiff() : []; if (!df.length) return; push(); for (const k of df) ROOT.site[k] = k === 'link' ? (APP.link == null ? '' : APP.link) : APP.fix[k] == null ? '' : APP.fix[k]; delete ROOT.site.own;      /* (stage 11, small) the project's site name and ID again ((beta 7.21, CEF site details) and project name) */
      needFit.iso = needFit.top = needFit.sheets = true; say(df.includes('link') ? 'The site details are the project\'s again.' : 'The site name and ID are the project\'s again.'); refresh(true); return; }
    case 'map-place': mapPlaceOpen(); return;
    case 'go-tab': if (TABS[d.tab]) { openTab = tab = d.tab; sel = null; if (mode !== 'select') { mode = 'select'; draft = []; } msg = null; refresh(true); panel.scrollTop = 0; } return;
    case 'open-tab': openTab = TABS[d.tab] ? d.tab : null; sel = null; if (mode !== 'select') { mode = 'select'; draft = []; live = null; placing = null; } tab = tabSync = openTab || 'home'; msg = null; refresh(true); panel.scrollTop = 0; return;      /* beta 4.2 (19:25): a form from the short menu, or back to it */
    case 'guide-off': APP.guide = false; if (HOST && HOST.pref) HOST.pref('guide', false); drawGuide(); return;
    case 'logo-set': case 'logo-del': if (HOST && HOST.logo) Promise.resolve(HOST.logo(a === 'logo-del' ? 'remove' : 'pick')).then(Lg => Lg ? setLogos(Lg).then(() => refresh(true)) : null, () => { }); return;
    case 'cdoor-add': case 'cdoor-del': case 'cac-add': case 'cac-del': {
      const e = elById(d.id); if (!e || e.t !== 'cabin') return; push(); if (!e.inside) e.inside = newRoom(e); const I = e.inside, L = e.w, W = e.d;
      if (a === 'cdoor-del') I.gates.splice(+d.i, 1);
      else if (a === 'cac-del') { const q = I.els.filter(k => k.t === 'ac')[+d.i]; if (q) I.els = I.els.filter(k => k !== q); }
      else if (a === 'cdoor-add') { const sd = ['S', 'N', 'W', 'E'].sort((p, q) => I.gates.filter(g => g.side === p).length - I.gates.filter(g => g.side === q).length)[0], len = sd === 'S' || sd === 'N' ? L : W, w = Math.min(0.9, len); I.gates.push({ side: sd, off: Math.round(Math.max(0, len / 2 - w / 2) * 20) / 20, w }); }
      else { const used = I.els.filter(k => k.t === 'ac').map(k => wallOf(L, W, k.x, k.y).side), sd = ['E', 'W', 'N', 'S'].find(s => used.indexOf(s) < 0) || 'E', p = sd === 'E' ? [L, W * 0.7] : sd === 'W' ? [0, W * 0.7] : sd === 'N' ? [L * 0.7, W] : [L * 0.7, 0]; I.els.push(Object.assign(newEl('ac', p[0], p[1]), { x: r2(p[0]), y: r2(p[1]), z: Math.round(Math.max(0, num(e.h, 2.8) - 1.1) * 10) / 10, rot: sd === 'E' || sd === 'W' ? 90 : 0, st: e.st || 'E' })); }
      needFit.iso = true; refresh(true); return;
    }
    case 'run-draw': if (mode === 'run' && runKind === d.kind) { action('run-done'); return; } mode = 'run'; runKind = RUNS[d.kind] ? d.kind : 'ladder'; draft = []; sel = null; needTop(); refresh(true); return;
    case 'run-more': { const r = sel && sel.k === 'run' && runById(sel.id); if (r) { mode = 'run'; runKind = r.kind; draft = []; needTop(); refresh(true); } return; }
    case 'run-done': if (runKind === 'ladder') draft = cleanPts(ladOnWall() ? draft : stopAtCabins(draft)); if (draft.length > 1) { push(); const l = fixRun(newRunO(runKind, draft, S)); S.runs.push(l); sel = { k: 'run', id: l.id }; tab = 'els'; } mode = 'select'; draft = []; refresh(true); return;
    case 'align-toggle': autoAlign = !autoAlign; drawChrome(); return;
    case 'route-pen': mode = 'route'; fib = 'ug'; pen = true; penStart = null; penN = 0; penRaw = null; penRawH = []; sel = null; tab = 'route'; RT(); needTop(); refresh(true); return;
    case 'cab-new': if (S.room) return; if (!cableDrawn(RT()) && cabN === cables(S).length - 1) { say('This cable has nothing drawn yet: tap where it starts.'); return; } push(); cabNew(); mode = 'route'; fib = 'ug'; pen = true; sel = null; tab = 'route'; needTop(); say('Cable ' + (cabN + 1) + ', not joined to another: tap where it starts, or drag along its way.'); refresh(true); return;      /* (14 Nov) */
    case 'cab-go': cabGo(+d.k); needTop(); refresh(true); return;
    case 'cab-del': { const k = cabN; push(); cabDel(k); needFit.iso = needFit.sheets = true; say('Cable ' + (k + 1) + ' deleted. Undo brings it back.'); refresh(true); return; }      /* beta 4.2: the whole FOC route as one line */
    case 'route-new': push(); { const R = RT(); R.ae.pts = []; R.ug.pts = []; R.ug.legs = []; } mode = 'route'; fib = 'ug'; pen = true; penStart = null; penN = 0; penRaw = null; penRawH = []; sel = null; tab = 'route'; needTop(); refresh(true); return;
    case 'route-draw': pen = false; penStart = null; mode = 'route'; fib = d.f === 'ug' ? 'ug' : 'ae'; sel = null; tab = 'route'; needTop(); refresh(true); return;
    case 'route-done': mode = 'select'; cabTidy(); refresh(true); return;
    case 'route-undo': if (pen && !S.room) { penUndo(); return; } if (RT()[fib].pts.length) { push(); delPt(fib, RT()[fib].pts.length - 1); refresh(true); } return;
    case 'route-clear': { const f = d.f === 'ug' ? 'ug' : 'ae'; push(); RT()[f].pts = []; if (f === 'ug') RT().ug.legs = []; sel = null; refresh(true); return; }
    case 'pt-del': push(); delPt(d.f === 'ug' ? 'ug' : 'ae', +d.i); sel = null; refresh(true); return;
    case 'nm': applyField('site.nm.' + d.k, { value: nameOn(S, d.k) ? '0' : '1' }); refresh(true); return;
    case 'sign-edit': signOpen = !signOpen; drawPanel(); return;      /* (22:24) */
    case 'tl': case 'tl-mv': { if (S.room || !TL.some(q => q[0] === d.k)) return; const L = tlKeys(S), i = L.indexOf(d.k), nm = TL.find(q => q[0] === d.k)[1];      /* (beta 7.40, CEF site label) a line on or off (it goes back to its usual place), or one line up or down */
      if (a === 'tl') { if (i >= 0) L.splice(i, 1); else { const r = TL_DEF.indexOf(d.k), j = L.findIndex(k => TL_DEF.indexOf(k) > r); L.splice(j < 0 ? L.length : j, 0, d.k); } }
      else { const j = i + (+d.d > 0 ? 1 : -1); if (i < 0 || j < 0 || j >= L.length) return; L[i] = L[j]; L[j] = d.k; }
      push(); S.site.tl = L; say('Site label: ' + (a === 'tl' ? nm + (i >= 0 ? ' off.' : ' on.') : nm + ' one line ' + (+d.d > 0 ? 'down.' : 'up.')) + (((S.lab || {}).tid || {}).t ? ' Your own text stays until Use project details.' : '')); refresh(true); return; }
    case 'tl-proj': { const r = S.lab && S.lab.tid; if (S.room || !r || !r.t) return; push(); delete r.t; if (!Object.keys(r).length) delete S.lab.tid; say('Site label: the project\'s details again.'); refresh(true); return; }
    case 'tl-eye': { if (S.room) return; push(); const r = S.lab && S.lab.tid, si = S.site; if (r && r.off && nameOn(S, 'tid')) delete r.off; else { si.names = Object.assign({}, si.names); si.names.tid = !nameOn(S, 'tid'); if (si.names.tid && r) delete r.off; } say(nameOn(S, 'tid') ? 'Site label shown.' : 'Site label hidden.'); refresh(true); return; }
    case 'vz-open': { if (S.room) return; vzK = 'iso'; if (view !== 'sheets') setView('sheets'); if (!wide()) sheetSet('peek', true); palOpen = expOpen = hidOpen = txtOpen = false; vzOpen = true; vzLook(); drawStrip(); vzSched(); return; }      /* (beta 7.40, CEF view size) from Site details: the Sheets, with the card of the Size button */
    case 'pd': { if (S.room || !PART_DETAILS.some(q => q[0] === d.k)) return; push(); const si = S.site; si.pd = Object.assign({}, si.pd); si.pd[d.k] = !pdOn(S, d.k); needFit.sheets = true; refresh(true); return; }
    case 'lab-eye': { const k = d.key; if (!k) return; push(); const r = S.lab[k] || (S.lab[k] = {}); if (r.off) delete r.off; else r.off = 1; needFit.sheets = true;
      say(r.off ? hidSay('Name hidden.') : 'Name shown again.'); refresh(true); return; }      /* (15 Nov) a message, as for an item */
    case 'labk': labKStep(d.key || (sel && sel.k === 'lab' ? sel.key : ''), d.d); return;      /* (fix 47) */
    case 'hl': hlOpen = false; hlSet(d.v); return;      /* (beta 7.41, item 113) a colour of the palette, or Off */
    case 'hl-open': hlOpen = !hlOpen; drawOpts(); return;
    case 'stxk': stxKStep(d.d); return;      /* (beta 7.41, item 114) */
    case 'txt-edit': txtEdit(); return;      /* (stage 37, item 138) */
    case 'stx-reset': if (sel && sel.k === 'stx' && stxRec(sel.id)) { push(); delete ROOT.site.stx[sel.id]; stxTidy(sel.id); say('The text is back as the app writes it.'); refresh(true); } return;
    case 'ped-add': { if (S.room) return;      /* (fix 47) Pedestal box from + Add: on the pole the UG cable comes up at (the first that has none), picked, so its strip and form show it */
      const P = routeGeom(S).risers.map(r => r.pole).filter(Boolean).concat(S.els.filter(q => q.t === 'rpole')).filter(q => !q.hid), e = P.find(q => !pedOf(q)) || P[0];
      if (!e) { say('Add a Riser pole first (For the fiber), then Pedestal box.'); return; }
      mode = 'select'; sel = { k: 'el', id: e.id }; if (pedOf(e)) say('This pole has a pedestal box already. Existing one? Set it in the form.'); else { push(); e.ped = 'P'; needFit.iso = needFit.sheets = true; say('Pedestal box. Existing one? Set it in the form.'); }
      refresh(true); return; }
    case 'lab-reset': if (sel && sel.k === 'lab' && S.lab[sel.key]) { push(); for (const v of ['p', 'i0', 'i1', 'i2', 'i3']) { delete S.lab[sel.key][v]; delete S.lab[sel.key]['t_' + v]; } refresh(true); } return;
    case 'lab-na': case 'lab-aimx': if (sel && sel.k === 'lab') { aimLab = null; push(); const k = sel.key, r = S.lab[k] || (S.lab[k] = {}); if (a !== 'lab-na') for (const v of ['p', 'i0', 'i1', 'i2', 'i3']) delete r['t_' + v]; else if (r.na) delete r.na; else r.na = 1; if (!Object.keys(r).length) delete S.lab[k]; needFit.sheets = true; refresh(true); } return;      /* (beta 7.86) */
    case 'lab-aim': if (sel && sel.k === 'lab') { aimLab = aimLab === sel.key ? null : sel.key; if (aimLab) say('Tap where its arrow points: on a view or on a sheet.'); drawPanel(); } return;
    case 'lab-item': if (sel && sel.k === 'lab') { const q = labInfo(sel.key); if (q.item) { sel = q.item; tab = 'els'; refresh(true); panel.scrollTop = 0; } } return;
    case 'photo-place': mode = 'photo'; placing = d.id; needTop(); refresh(true); return;
    case 'photo-cancel': mode = 'select'; placing = null; refresh(true); return;
    case 'photo-del': push(); S.photos = S.photos.filter(p => p.id !== d.id); if (sel && sel.id === d.id) sel = null; needFit.sheets = true; refresh(true); return;
    case 'go-route': openTab = tab = 'route'; sel = null; refresh(true); return;
    case 'export-zip': doExport('zip'); return;
    case 'export-pdf': doExport('pdf'); return;
    case 'export-dxf': doExport('dxf'); return;
    case 'copy-dxf': { const t = sheetsDXF(dxfSheets(appSketch(ROOT)), { old: true }); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { dump = ''; setMsg('DXF text copied. Paste it into a text file and name it .dxf.', 'good'); }, () => { dump = t; setMsg('Could not copy by itself. The DXF text is in the box below: select all of it, copy, paste into a text file and name it .dxf.', 'warn'); const d = $('#dump'); if (d) { d.focus(); d.select(); } }); return; }
  }
}
/* A site picture is taken with the camera of the app, with its checks (taken live, with a GPS fix; a dark or unclear one is refused).
   The app keeps it in its photo store and gives it back here to show and to print. No picture file can be brought in. */
/* beta 4.1: a picture from the gallery (CEF plans only). The app keeps it in its photo store, as it keeps a camera photo. */
function pickPictures() {
  if (VIEW || !HOST || !HOST.addPicture) return; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
  inp.onchange = async () => { const fs = [].slice.call(inp.files || [], 0, 12); if (!fs.length) return; photoNote = ''; let n = 0;
    for (const f of fs) { try { const r = await HOST.addPicture(f); if (r && r.id && r.src) { if (!n) push(); n++; IMG[r.id] = r.src; ROOT.photos.push(Object.assign({ id: r.id, cap: '', x: 0, y: 0, dir: 0, placed: false, w: r.w || 4, h: r.h || 3, from: 'gallery' }, r.at ? { at: r.at } : {})); } } catch (e) { photoNote = 'A picture was not added' + (e && e.message ? ': ' + e.message : '.'); } }
    needFit.sheets = true; tab = 'photos'; { const nx = n ? ROOT.photos.find(q => !q.placed && !q.ct && !q.ci) : null; if (nx) photoAsk(nx.id); } refresh(true); };
  inp.click();
}
const picSz = p => { const q = p.ct || p.ci || {}, m = Math.max(ROOT.site.L, ROOT.site.W) || 1, k = Math.round(num(q.w, 0) / m * 100); return k >= 36 ? 42 : k > 0 && k <= 25 ? 20 : 30; };
/* put a photo on the top view (v = 't') or on the isometric ('i'), or take it off again. It starts beside the drawing, its arrow on the middle of the site. */
function picPut(p, v) {                                 /* the picture beside a drawing, its arrow on where the photo is marked (or on the middle of the site) */
  const id = p.id, m = Math.max(S.site.L, S.site.W), w = r2(m * (p.ct || p.ci ? picSz(p) : 30) / 100), k = S.photos.filter(q => q !== p && (v === 't' ? q.ct : q.ci)).length;
  const tx = p.placed ? p.x : p.ct ? p.ct.tx : p.ci ? p.ci.tx : r2(S.site.L / 2), ty = p.placed ? p.y : p.ct ? p.ct.ty : p.ci ? p.ci.ty : r2(S.site.W / 2), hh = w / (p.w > 0 && p.h > 0 ? p.w / p.h : 4 / 3);
  if (v === 't') { p.ct = { x: r2(S.site.L + m * 0.12 + w / 2), y: r2(S.site.W - hh / 2 - (k % 3) * (hh + m * 0.06)), tx, ty, w }; needFit.top = true; }
  else { const sc = (buildIso(S, { labels: false, pics: false }) || {}).sc, t2 = sc ? sc.P([tx, ty, 0]) : [0, 0], vb = VB.iso, cx = vb ? vb.x + vb.w - w * 0.2 : t2[0] + m * 0.8, cy = vb ? -(vb.y + isoFix.cap + hh / 2 + (k % 3) * (hh + m * 0.05)) : t2[1] + m * 0.3; p.ci = { tx, ty, tz: 0, ox: r2(cx - t2[0]), oy: r2(cy - t2[1]), w }; needFit.iso = true; }
}
function picToggle(id, v) {
  const p = phById(id); if (!p || VIEW) return; push(); const key = v === 't' ? 'ct' : 'ci';
  if (p[key]) { delete p[key]; if (sel && sel.k === 'pic' && sel.id === id && sel.v === v) sel = null; }
  else { picPut(p, v); sel = { k: 'pic', id, v }; if (v === 't') needTop(); else if (!shown('iso')) setView(wide() ? 'both' : 'iso'); }
  needFit.sheets = true; tab = 'photos'; refresh(true);
}
/* beta 4.2: a new photo is put on the plan with one tap: the app asks for the tap right after the photo is taken or added */
function photoAsk(id) { if (VIEW || S.room) return; mode = 'photo'; placing = id; sel = null; needTop(); }
let topPics = [], isoPics = [];
const picImgs = P => (P || []).map(q => IMG[q.id] ? '<image href="' + IMG[q.id] + '" x="' + r3(q.x) + '" y="' + r3(-(q.y + q.h)) + '" width="' + r3(q.w) + '" height="' + r3(q.h) + '" preserveAspectRatio="none"/>' : '').join('');
/* beta 4.2 (19:25): the tip of the arrow of a picture is taken whether or not its picture is picked, and before anything that lies under it: the nearest tip within reach of a finger */
const picHit = (P, m, pr, v) => { let b = null, bd = pr * 1.8; for (const q of P) { if (m[0] >= q.x && m[0] <= q.x + q.w && m[1] >= q.y && m[1] <= q.y + q.h) continue; const d = Math.hypot(m[0] - q.tip[0], m[1] - q.tip[1]); if (d < bd && !(q.tip[0] >= q.x && q.tip[0] <= q.x + q.w && q.tip[1] >= q.y && q.tip[1] <= q.y + q.h)) { bd = d; b = q; } } if (b) return { k: 'pict', id: b.id, v };
  for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; if (m[0] >= q.x && m[0] <= q.x + q.w && m[1] >= q.y && m[1] <= q.y + q.h) return { k: 'pic', id: q.id, v }; } return null; };
/* While a picture or the tip of its arrow is dragged, the drawing is not laid out again at every move (the isometric follows only a few times a second): the
   picture and its arrow follow the finger on the overlay, drawn from the plan itself, and the drawing is laid out once when the finger lifts. */
let livePic = null;
function picGeo(p, v) {
  const q = p && (v === 't' ? p.ct : p.ci); if (!q) return null; const w = picW(S, q), h = w / (p.w > 0 && p.h > 0 ? p.w / p.h : 4 / 3); let c, tip;
  if (v === 't') { c = [num(q.x, 0), num(q.y, 0)]; tip = [num(q.tx, 0), num(q.ty, 0)]; } else { if (!isoSc) return null; tip = isoSc.P([num(q.tx, 0), num(q.ty, 0), num(q.tz, 0)]); c = [tip[0] + num(q.ox, 0), tip[1] + num(q.oy, 0)]; }
  return { x: c[0] - w / 2, y: c[1] - h / 2, w, h, c, tip: [tip[0], tip[1]] };
}
function picGhost(v, th) {
  if (!livePic || livePic.v !== v) return ''; const p = phById(livePic.id), g = picGeo(p, v); if (!g) return '';
  const box = [[g.x, g.y], [g.x + g.w, g.y], [g.x + g.w, g.y + g.h], [g.x, g.y + g.h]], pt = q => r3(q[0]) + ' ' + r3(-q[1]);
  let o = (IMG[p.id] ? '<image href="' + IMG[p.id] + '" x="' + r3(g.x) + '" y="' + r3(-(g.y + g.h)) + '" width="' + r3(g.w) + '" height="' + r3(g.h) + '" preserveAspectRatio="none"/>' : '') + '<path class="ov-pic" d="M' + box.map(pt).join('L') + 'Z"/>';
  if (!inPoly(g.tip, box)) { const e = edgeOut(g.c, g.tip, box), dx = e[0] - g.tip[0], dy = e[1] - g.tip[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, s = 1.15 * th;
    o += '<path class="ov-pic" d="M' + pt(e) + 'L' + pt(g.tip) + '"/><path class="ov-picf" d="M' + pt(g.tip) + 'L' + pt([g.tip[0] + ux * s - uy * s * 0.22, g.tip[1] + uy * s + ux * s * 0.22]) + 'L' + pt([g.tip[0] + ux * s + uy * s * 0.22, g.tip[1] + uy * s - ux * s * 0.22]) + 'Z"/>'; }
  return o;
}
const tipOut = q => !(q.tip[0] >= q.x && q.tip[0] <= q.x + q.w && q.tip[1] >= q.y && q.tip[1] <= q.y + q.h);
function nudgeMore(dx, dy) { if (sel.k !== 'pic') return false; const p = phById(sel.id), q = p && (sel.v === 't' ? p.ct : p.ci); if (!q) return false; push('nudge'); if (sel.v === 't') { q.x = r2(q.x + dx); q.y = r2(q.y + dy); } else { q.ox = r2(q.ox + dx); q.oy = r2(q.oy + dy); } dragNote = 'Picture moved'; return true; }
let taking = false;
function takePhoto() {
  if (taking || VIEW || !HOST || !HOST.takePhoto) return; taking = true; photoNote = '';
  Promise.resolve(HOST.takePhoto()).then(r => {
    taking = false; if (!r || !r.id || !r.src) return;
    push(); IMG[r.id] = r.src; ROOT.photos.push(Object.assign({ id: r.id, cap: '', x: 0, y: 0, dir: 0, placed: false, w: r.w || 4, h: r.h || 3 }, r.at ? { at: r.at } : {}, r.lat != null && r.lon != null ? { lat: r.lat, lon: r.lon } : {})); needFit.sheets = true; tab = 'photos'; photoAsk(r.id); refresh(true);
  }, e => { taking = false; photoNote = 'The photo was not added' + (e && e.message ? ': ' + e.message : '.'); refresh(true); });
}
/* ---------- the site on the map (beta 4.2; 14 Nov 16:05, MarkT: "allow user to move, rotate and change the dimension of the box ... Allow map also to be
   adjustable zoom in and out") ----------
   The box of the site lies on the map picture the app gives, north up. Dragged inside, it moves; its round handle turns it; the white squares on its sides
   set its width and depth (the side across stays where it is). The map zooms with two fingers, the wheel or + and -, and moves when dragged outside the box.
   Where the plan belongs to a site pin, the pin is the project's and stays: the box moves round it, and the plan keeps where the pin lies in the site.
   Places on the map are metres east and north of the point the coordinates were taken at when the map opened (the site pin, when there is one). */
let MP = null;
const MP_LV = [20, 30, 50, 80, 120, 200, 300, 500, 800], MP_ZMIN = 12, MP_ZMAX = 900;      /* the sizes of map picture asked of the app (metres across); the view's limits */
function mpGeo(lat) { const a = 6378137, e2 = 0.00669437999014, sp = Math.sin(lat * D2R); return { M: a * (1 - e2) / Math.pow(1 - e2 * sp * sp, 1.5), N: a / Math.sqrt(1 - e2 * sp * sp) * Math.cos(lat * D2R) }; }
/* a point of the plan to metres east and north: the box's middle is at (cx, cy), its top side faces b degrees from north */
function mpXY(x, y) { const b = MP.b * D2R, dx = x - MP.L / 2, dy = y - MP.W / 2; return [MP.cx + dx * Math.cos(b) + dy * Math.sin(b), MP.cy - dx * Math.sin(b) + dy * Math.cos(b)]; }
/* and back: the point of the plan under a place of the map */
function mpPlan(E, N) { const b = MP.b * D2R, e = E - MP.cx, n = N - MP.cy; return [MP.L / 2 + e * Math.cos(b) - n * Math.sin(b), MP.W / 2 + e * Math.sin(b) + n * Math.cos(b)]; }
/* the point of the plan the coordinates are taken at: the tower's centre, the bottom-left corner, or the point the site pin was set at on the map */
function anchorXY(si, els) { if (si.anchor === 'pt' && isFinite(parseFloat(si.ax)) && isFinite(parseFloat(si.ay))) return [+si.ax, +si.ay]; if (si.anchor === 'tower') { const t = els.find(e => TYPES[e.t].g === 'tower'); if (t) return [t.x, t.y]; } return [0, 0]; }
/* the box turned by d degrees (clockwise, as the bearing) about a place of the map */
function mpTurn(d, pv) { const a = d * D2R, e = MP.cx - pv[0], n = MP.cy - pv[1]; MP.cx = pv[0] + e * Math.cos(a) + n * Math.sin(a); MP.cy = pv[1] - e * Math.sin(a) + n * Math.cos(a); MP.b = ((MP.b + d) % 360 + 360) % 360; }
const mpPivot = () => MP.lock ? [0, 0] : [MP.cx, MP.cy];      /* held to the site pin, the box turns about the pin; else about its own middle */
/* a side of the box set to a new length of the box: the side across stays where it is (N, S: the depth; E, W: the width) */
function mpSide(s, len) {
  const b = MP.b * D2R, hz = s === 'N' || s === 'S', u = hz ? [Math.sin(b), Math.cos(b)] : [Math.cos(b), -Math.sin(b)], k = s === 'N' || s === 'E' ? 0.5 : -0.5, old = hz ? MP.W : MP.L, v = clamp(Math.round(len * 10) / 10, 2, 500), d = v - old;
  if (hz) MP.W = v; else MP.L = v; MP.cx += u[0] * d * k; MP.cy += u[1] * d * k;
}
const mpMsg = t => { const m = document.getElementById('mpM'); if (m) { m.textContent = t; m.hidden = !t; } };
/* press and hold a - or + button: one step at once, then more and faster while it is held. A tap is one step; Enter or Space on it too. One hold at a time. */
const HOLD = { stop: null };
for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, () => { if (HOLD.stop) HOLD.stop(); }, true);
window.addEventListener('blur', () => { if (HOLD.stop) HOLD.stop(); });
function holdRepeat(root, sel, fn, done) {
  root.addEventListener('pointerdown', e => { const t = e.target.closest(sel); if (!t || t.disabled || e.button > 0) return; e.preventDefault(); if (HOLD.stop) HOLD.stop();
    let n = 0, tm = null; const stop = () => { clearTimeout(tm); if (HOLD.stop === stop) HOLD.stop = null; if (done) done(t); }; HOLD.stop = stop; fn(t);
    const go = () => { if (HOLD.stop !== stop) return; n++; fn(t); tm = setTimeout(go, n < 6 ? 140 : n < 20 ? 70 : 35); }; tm = setTimeout(go, 450); });
  root.addEventListener('pointerout', e => { const t = e.target.closest(sel); if (t && HOLD.stop && !t.contains(e.relatedTarget)) HOLD.stop(); }, true);
  root.addEventListener('click', e => { const t = e.target.closest(sel); if (t && e.detail === 0 && !t.disabled) { fn(t); if (done) done(t); } });
  root.addEventListener('contextmenu', e => { if (e.target.closest(sel)) e.preventDefault(); });
}
function mapPlaceOpen() {
  if (VIEW || S.room || !HOST || !HOST.mapPicture || MP) return;
  const si = ROOT.site, la = parseFloat(si.lat), lo = parseFloat(si.lon);
  if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 85) { say('Give the coordinates of the site first (type them, or use the GPS). Then set it on the map.'); drawChrome(); return; }
  const A = anchorXY(si, ROOT.els), L = clamp(num(si.L, 20), 2, 500), W = clamp(num(si.W, 16), 2, 500);
  MP = { lat: la, lon: lo, b: ((num(si.bearing, 0) % 360) + 360) % 360, L, W, cx: 0, cy: 0, lock: !!(APP.lock && APP.fix && APP.fix.lat != null && APP.fix.lat !== ''), z: 60, vx: 0, vy: 0, pic: null, n: 0, note: '', drag: null, P: new Map(), loading: false };
  { const b = MP.b * D2R, dx = L / 2 - A[0], dy = W / 2 - A[1]; MP.cx = dx * Math.cos(b) + dy * Math.sin(b); MP.cy = -dx * Math.sin(b) + dy * Math.cos(b); }      /* the point the coordinates are taken at is the origin */
  const d = document.createElement('div'); d.id = 'mp'; d.className = 'mp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'The site on the map');
  const stp = (k, lab, less, more) => '<span class="mp-g"><span class="mp-k">' + lab + '</span><span class="stp"><button type="button" class="sb" data-mp="' + k + '-" aria-label="' + less + '">−</button><input id="mp' + k + '" type="number" step="0.1" min="2" max="500" inputmode="decimal" aria-label="' + lab + ' of the site (m)"><button type="button" class="sb" data-mp="' + k + '+" aria-label="' + more + '">+</button></span><span class="mp-k">m</span></span>';
  d.innerHTML = '<div class="mp-h"><b>The site on the map</b><span id="mpN"></span><button class="b s" data-mp="x">Cancel</button><button class="b s p" data-mp="ok">Use this</button></div>'
    + '<div class="mp-s" id="mpS"><svg id="mpSvg" xmlns="http://www.w3.org/2000/svg"><image id="mpImg" preserveAspectRatio="none"/><g id="mpG"></g></svg><div class="mp-m" id="mpM" hidden></div>'
    + '<div class="mp-z"><button type="button" data-mp="in" aria-label="Zoom in" title="Zoom in">+</button><button type="button" data-mp="out" aria-label="Zoom out" title="Zoom out">−</button><button type="button" data-mp="fit" aria-label="Show the whole box" title="Show the whole box">' + ico('fitb') + '</button></div><div class="mp-sc" id="mpSc" aria-hidden="true"></div></div>'
    + '<div class="mp-f"><div class="mp-r"><span class="mp-g"><span class="mp-k">Turn</span><button type="button" class="b s" data-mp="l" aria-label="Turn left by one degree">⟲ 1°</button><button type="button" class="b s" data-mp="r" aria-label="Turn right by one degree">⟳ 1°</button></span>'
    + stp('L', 'Width', 'Narrower by 0.1 m', 'Wider by 0.1 m') + stp('W', 'Depth', 'Less deep by 0.1 m', 'Deeper by 0.1 m') + '</div><p class="mp-hint" id="mpH"></p></div>';
  document.body.appendChild(d);
  d.addEventListener('click', e => { const t = e.target.closest('[data-mp]'); if (!t || t.classList.contains('sb') || !MP) return; const a = t.dataset.mp;
    if (a === 'x') mapPlaceClose(); else if (a === 'ok') mapPlaceUse();
    else if (a === 'l' || a === 'r') { mpTurn(a === 'l' ? -1 : 1, mpPivot()); mpDraw(); }
    else if (a === 'in' || a === 'out') { MP.z = clamp(MP.z * (a === 'in' ? 1 / 1.6 : 1.6), MP_ZMIN, MP_ZMAX); mpDraw(); mpNeed(); }
    else if (a === 'fit') { mpFit(); mpDraw(); mpNeed(); } });
  holdRepeat(d, '.sb[data-mp]', t => { if (!MP) return; const a = t.dataset.mp, s = a[1] === '+' ? 0.1 : -0.1; if (a[0] === 'L') mpSide('E', MP.L + s); else mpSide('N', MP.W + s); mpDraw(); });
  for (const k of ['L', 'W']) d.querySelector('#mp' + k).addEventListener('change', e => { const v = parseFloat(e.target.value); if (MP && isFinite(v)) mpSide(k === 'L' ? 'E' : 'N', v); mpDraw(); });
  const sv = d.querySelector('#mpSvg'), gp = (x, y) => { const r = sv.getBoundingClientRect(), k = MP.z / r.width; return [MP.vx + (x - r.left - r.width / 2) * k, MP.vy - (y - r.top - r.height / 2) * k]; };      /* a place on the screen, in metres east and north */
  sv.addEventListener('pointerdown', e => {
    if (!MP || e.button > 0) return; e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (x) { } MP.P.set(e.pointerId, [e.clientX, e.clientY]);
    if (MP.P.size === 2) { const q = [...MP.P.values()], mx = (q[0][0] + q[1][0]) / 2, my = (q[0][1] + q[1][1]) / 2; MP.drag = { k: 'pinch', d: Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) || 1, z: MP.z, g: gp(mx, my) }; return; }      /* two fingers: the map zooms about them */
    if (MP.P.size > 2) return;
    const t = e.target.closest('[data-h]'), h = t ? t.dataset.h : '', p = gp(e.clientX, e.clientY);
    if (h === 'turn') { const pv = mpPivot(); MP.drag = { k: 'turn', pv, a0: Math.atan2(p[0] - pv[0], p[1] - pv[1]) / D2R, b: MP.b }; }
    else if (/^s[NSEW]$/.test(h)) { const s = h[1], q = s === 'N' ? [MP.L / 2, 0] : s === 'S' ? [MP.L / 2, MP.W] : s === 'E' ? [0, MP.W / 2] : [MP.L, MP.W / 2], b = MP.b * D2R, u = s === 'N' || s === 'S' ? [Math.sin(b), Math.cos(b)] : [Math.cos(b), -Math.sin(b)], g = s === 'N' || s === 'E' ? 1 : -1;
      MP.drag = { k: 'side', s, q: mpXY(q[0], q[1]), u: [u[0] * g, u[1] * g], o: { L: MP.L, W: MP.W, cx: MP.cx, cy: MP.cy } }; }      /* q: the middle of the side across, which stays */
    else if (h === 'move') MP.drag = { k: 'move', p, cx: MP.cx, cy: MP.cy };
    else MP.drag = { k: 'pan', sx: e.clientX, sy: e.clientY, vx: MP.vx, vy: MP.vy };
    MP.drag.id = e.pointerId;
  });
  sv.addEventListener('pointermove', e => {
    if (!MP || !MP.P.has(e.pointerId)) return; MP.P.set(e.pointerId, [e.clientX, e.clientY]); const g = MP.drag; if (!g) return;
    if (g.k === 'pinch') { if (MP.P.size < 2) return; const q = [...MP.P.values()], r = sv.getBoundingClientRect(), mx = (q[0][0] + q[1][0]) / 2, my = (q[0][1] + q[1][1]) / 2, dd = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) || 1;
      MP.z = clamp(g.z * g.d / dd, MP_ZMIN, MP_ZMAX); const k = MP.z / r.width; MP.vx = g.g[0] - (mx - r.left - r.width / 2) * k; MP.vy = g.g[1] + (my - r.top - r.height / 2) * k; mpDraw(); return; }
    if (e.pointerId !== g.id) return; const p = gp(e.clientX, e.clientY);
    if (g.k === 'pan') { const r = sv.getBoundingClientRect(), k = MP.z / r.width; MP.vx = g.vx - (e.clientX - g.sx) * k; MP.vy = g.vy + (e.clientY - g.sy) * k; }
    else if (g.k === 'move') { MP.cx = g.cx + p[0] - g.p[0]; MP.cy = g.cy + p[1] - g.p[1]; }
    else if (g.k === 'turn') { let nb = g.b + Math.atan2(p[0] - g.pv[0], p[1] - g.pv[1]) / D2R - g.a0; if (!e.shiftKey) nb = Math.round(nb * 2) / 2; mpTurn(((nb - MP.b) % 360 + 540) % 360 - 180, g.pv); }
    else if (g.k === 'side') { Object.assign(MP, g.o); mpSide(g.s, (p[0] - g.q[0]) * g.u[0] + (p[1] - g.q[1]) * g.u[1]); }
    mpDraw();
  });
  const up = e => { if (!MP || !MP.P.has(e.pointerId)) return; MP.P.delete(e.pointerId); const g = MP.drag;
    if (g && g.k === 'pinch') { if (MP.P.size === 1) { const q = [...MP.P.entries()][0]; MP.drag = { k: 'pan', id: q[0], sx: q[1][0], sy: q[1][1], vx: MP.vx, vy: MP.vy }; } else if (!MP.P.size) MP.drag = null; mpNeed(); return; }      /* one finger left: it moves the map */
    if (!MP.P.size) { MP.drag = null; mpNeed(); } };
  sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
  sv.addEventListener('wheel', e => { if (!MP) return; e.preventDefault(); const p = gp(e.clientX, e.clientY), z = clamp(MP.z * Math.exp(clamp(e.deltaY, -150, 150) * 0.0016), MP_ZMIN, MP_ZMAX), k = z / MP.z; MP.vx = p[0] - (p[0] - MP.vx) * k; MP.vy = p[1] - (p[1] - MP.vy) * k; MP.z = z; mpDraw(); clearTimeout(MP.wt); MP.wt = setTimeout(() => mpNeed(), 300); }, { passive: false });
  sv.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });      /* (no fling: a tap that follows is not lost) */
  sv.addEventListener('contextmenu', e => e.preventDefault());
  mpFit(); mpDraw(); mpNeed(true);
}
/* the view on the whole box, with the pin and room for the round handle */
function mpFit() {
  const sv = document.getElementById('mpSvg'), r = sv && sv.getBoundingClientRect(), asp = r && r.width ? r.height / r.width : 1;
  const C = [[0, 0], [MP.L, 0], [MP.L, MP.W], [0, MP.W]].map(q => mpXY(q[0], q[1])).concat([MP.lock ? [0, 0] : mpXY(...anchorXY(ROOT.site, ROOT.els))]), xs = C.map(q => q[0]), ys = C.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  MP.vx = (x0 + x1) / 2; MP.vy = (y0 + y1) / 2; MP.z = clamp(Math.max((x1 - x0) / 0.6, (y1 - y0) / 0.6 / asp, 20), MP_ZMIN, MP_ZMAX);
}
/* a new map picture when the view leaves the one there is, or is much closer than it: centred on the view, a little larger than it */
function mpNeed(force) {
  const sv = document.getElementById('mpSvg'); if (!sv || !MP) return; const r = sv.getBoundingClientRect(); if (!r.width || !r.height) return;
  const zw = MP.z, zh = MP.z * r.height / r.width, vm = Math.max(zw, zh), p = MP.pic;
  if (!force && p && Math.abs(MP.vx - p.cx) + zw / 2 <= p.size / 2 + 0.5 && Math.abs(MP.vy - p.cy) + zh / 2 <= p.size / 2 + 0.5 && p.size <= vm * 3.4) return;
  const size = MP_LV.find(v => v >= vm * 1.3) || MP_LV[MP_LV.length - 1], cx = MP.vx, cy = MP.vy, G = mpGeo(MP.lat), n = ++MP.n;
  MP.loading = true; if (!p) mpMsg('Getting the map…'); mpDraw();
  Promise.resolve(HOST.mapPicture({ lat: MP.lat + cy / G.M / D2R, lon: MP.lon + cx / G.N / D2R, size, px: 1000 })).then(q => q, () => null).then(q => {
    if (!MP || MP.n !== n) return; MP.loading = false;
    if (q && q.src) { MP.pic = { cx, cy, size, src: q.src }; MP.note = q.note || ''; mpMsg(''); }
    else if (!MP.pic) mpMsg(`No map picture for this place now (no signal, or no map of it on this ${DW}). The box can still be moved, turned and sized: north is up.`);
    mpDraw(); });
}
function mpDraw() {
  const sv = document.getElementById('mpSvg'); if (!sv || !MP) return; const r = sv.getBoundingClientRect(); if (!r.width || !r.height) return;
  const zw = MP.z, zh = MP.z * r.height / r.width, u = zw / r.width, x0 = MP.vx - zw / 2, y0 = -(MP.vy + zh / 2), si = ROOT.site;
  const Q = (x, y) => { const q = mpXY(x, y); return [q[0], -q[1]]; }, P = (x, y) => { const q = Q(x, y); return r3(q[0]) + ',' + r3(q[1]); }, upA = a => { a = ((a % 360) + 360) % 360; return a > 90 && a < 270 ? a - 180 : a; };
  sv.setAttribute('viewBox', [r3(x0), r3(y0), r3(zw), r3(zh)].join(' '));
  const im = document.getElementById('mpImg'), pc = MP.pic;
  if (pc) { im.setAttribute('x', r3(pc.cx - pc.size / 2)); im.setAttribute('y', r3(-(pc.cy + pc.size / 2))); im.setAttribute('width', pc.size); im.setAttribute('height', pc.size); if (im.getAttribute('href') !== pc.src) im.setAttribute('href', pc.src); } else im.removeAttribute('href');
  let o = '';
  if (!pc) { const st = [1, 2, 5, 10, 20, 50, 100, 200].find(v => v >= zw / 10) || 200; for (let k = Math.floor(x0 / st) * st; k <= x0 + zw; k += st) o += '<path class="mp-grid" d="M' + r3(k) + ' ' + r3(y0) + 'V' + r3(y0 + zh) + '"/>'; for (let k = Math.floor(y0 / st) * st; k <= y0 + zh; k += st) o += '<path class="mp-grid" d="M' + r3(x0) + ' ' + r3(k) + 'H' + r3(x0 + zw) + '"/>'; }
  for (const e of ROOT.els) { if (hidEl(ROOT, e)) continue; const E = elPoly(e); if (E && E.length > 2) o += '<polygon class="mp-el" points="' + E.map(q => P(q[0], q[1])).join(' ') + '"/>'; }      /* the items of the plan, thin */
  o += '<polygon class="mp-box" data-h="move" points="' + [P(0, 0), P(MP.L, 0), P(MP.L, MP.W), P(0, MP.W)].join(' ') + '"/><polyline class="mp-top" points="' + P(0, MP.W) + ' ' + P(MP.L, MP.W) + '"/>';
  for (const e of ROOT.els) if (TYPES[e.t].g === 'tower' && !hidEl(ROOT, e)) { const q = Q(e.x, e.y); o += '<circle class="mp-tw" cx="' + r3(q[0]) + '" cy="' + r3(q[1]) + '" r="' + r3(Math.max(0.6, 5 * u)) + '"/>'; }
  const txt = (x, y, t, a, c) => { const q = Q(x, y); return '<text class="' + c + '" x="' + r3(q[0]) + '" y="' + r3(q[1]) + '" font-size="' + r3(12 * u) + '" text-anchor="middle" dominant-baseline="middle" transform="rotate(' + r3(upA(a)) + ' ' + r3(q[0]) + ' ' + r3(q[1]) + ')">' + t + '</text>'; };
  o += txt(MP.L * 0.27, -12 * u, f1(MP.L) + ' m', MP.b, 'mp-dim') + txt(-12 * u, MP.W * 0.27, f1(MP.W) + ' m', MP.b - 90, 'mp-dim') + txt(MP.L * 0.27, MP.W + 11 * u, 'TOP', MP.b, 'mp-tt');
  const big = Math.min(MP.L, MP.W) / u >= 70;      /* on a box that small on the screen its sides are not taken: zoom in for them */
  if (big) for (const q of [['N', MP.L / 2, MP.W], ['S', MP.L / 2, 0], ['W', 0, MP.W / 2], ['E', MP.L, MP.W / 2]]) { const c = Q(q[1], q[2]), hs = 7 * u, hz = q[0] === 'N' || q[0] === 'S';
    o += '<g class="mp-sz" transform="translate(' + r3(c[0]) + ' ' + r3(c[1]) + ') rotate(' + r3(MP.b) + ')"><rect x="' + r3(-hs) + '" y="' + r3(-hs) + '" width="' + r3(2 * hs) + '" height="' + r3(2 * hs) + '" rx="' + r3(2 * u) + '"/><path d="' + (hz ? 'M0 ' + r3(-4 * u) + 'V' + r3(4 * u) : 'M' + r3(-4 * u) + ' 0H' + r3(4 * u)) + '"/></g><circle class="mp-ht" data-h="s' + q[0] + '" cx="' + r3(c[0]) + '" cy="' + r3(c[1]) + '" r="' + r3(20 * u) + '"/>'; }
  const tm = Q(MP.L / 2, MP.W), tq = Q(MP.L / 2, MP.W + Math.max(MP.W * 0.25, 54 * u));
  o += '<path class="mp-st" d="M' + r3(tm[0]) + ' ' + r3(tm[1]) + 'L' + r3(tq[0]) + ' ' + r3(tq[1]) + '"/><circle class="mp-hd" data-h="turn" cx="' + r3(tq[0]) + '" cy="' + r3(tq[1]) + '" r="' + r3(13 * u) + '"/><circle class="mp-ht" data-h="turn" cx="' + r3(tq[0]) + '" cy="' + r3(tq[1]) + '" r="' + r3(26 * u) + '"/><path class="mp-hi" transform="translate(' + r3(tq[0]) + ' ' + r3(tq[1]) + ') scale(' + r3(u) + ')" d="M-6 1a6 6 0 1 0 2-5.5M-6.5 -7.5v4h4"/>';
  if (MP.lock) o += '<circle class="mp-pin" cx="0" cy="0" r="' + r3(6.5 * u) + '"/><circle class="mp-pin2" cx="0" cy="0" r="' + r3(2 * u) + '"/><text class="mp-pt" x="' + r3(10 * u) + '" y="' + r3(-9 * u) + '" font-size="' + r3(11.5 * u) + '">SITE PIN</text>';
  else { const an = Q(...anchorXY(si, ROOT.els)); o += '<circle class="mp-an" cx="' + r3(an[0]) + '" cy="' + r3(an[1]) + '" r="' + r3(3.6 * u) + '"/>'; }
  o += '<g class="mp-no" transform="translate(' + r3(x0 + zw - 30 * u) + ' ' + r3(y0 + 46 * u) + ') scale(' + r3(u) + ')"><path d="M0 22V-18M-7 -8L0 -18L7 -8"/><text y="-23" text-anchor="middle" font-size="15">N</text></g>';
  document.getElementById('mpG').innerHTML = o;
  { const m = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(v => v / u <= 110).pop() || 1, sc = document.getElementById('mpSc'); if (sc) sc.innerHTML = '<i style="width:' + Math.round(m / u) + 'px"></i>' + m + ' m' + (MP.loading && MP.pic ? ' · getting the map…' : ''); }
  const an = MP.lock ? [0, 0] : mpXY(...anchorXY(si, ROOT.els)), G = mpGeo(MP.lat), la = MP.lat + an[1] / G.M / D2R, lo = MP.lon + an[0] / G.N / D2R;
  document.getElementById('mpN').textContent = 'Top side faces ' + f1(MP.b) + '° from true north · ' + f1(MP.L) + ' × ' + f1(MP.W) + ' m' + (MP.lock ? '' : ' · ' + la.toFixed(6) + ', ' + lo.toFixed(6));
  for (const k of ['L', 'W']) { const el = document.getElementById('mp' + k); if (el && document.activeElement !== el) el.value = f1(MP[k]); }
  document.getElementById('mpH').textContent = (MP.lock ? 'Drag the box onto the fence: the red pin is the site pin of the project and stays. ' : 'Drag the box onto the site: the coordinates follow it. ') + 'Round handle: turn it. White squares: pull a side to the fence.' + (big ? '' : ' (Zoom in for them.)') + ' Two fingers or + − zoom the map; drag outside the box to move the map.' + (MP.note ? ' ' + MP.note : '');
}
function mapPlaceClose() { const d = document.getElementById('mp'); if (d) d.remove(); MP = null; }
function mapPlaceUse() {
  if (!MP) return; const si = ROOT.site, b = Math.round(MP.b * 10) / 10 % 360, sized = Math.abs(MP.L - num(si.L, 20)) > 0.005 || Math.abs(MP.W - num(si.W, 16)) > 0.005; let pin = '';
  push(); si.bearing = b;
  if (sized) { si.L = clamp(r2(MP.L), 2, 500); si.W = clamp(r2(MP.W), 2, 500); needFit.iso = needFit.top = true; }
  if (MP.lock) { const P = mpPlan(0, 0), A = anchorXY(si, ROOT.els);      /* the pin stays: where it lies in the site is kept */
    if (Math.hypot(P[0] - A[0], P[1] - A[1]) > 0.05) { si.anchor = 'pt'; si.ax = r2(P[0]); si.ay = r2(P[1]); pin = ' The site pin is ' + f1(P[0]) + ' m from the left side and ' + f1(P[1]) + ' m from the bottom side of the site.'; } }
  else { const g = mpXY(...anchorXY(si, ROOT.els)), G = mpGeo(MP.lat); si.lat = +(MP.lat + g[1] / G.M / D2R).toFixed(6); si.lon = +(MP.lon + g[0] / G.N / D2R).toFixed(6); }
  mapPlaceClose(); say('Set from the map: the top side faces ' + f1(b) + '° from true north' + (sized ? '; the site is ' + f1(si.L) + ' × ' + f1(si.W) + ' m' : '') + '.' + pin); needFit.sheets = true; refresh(true);
}
function useGps() {
  if (VIEW || APP.lock || !HOST || !HOST.gps) return; say('Getting the GPS position…'); drawChrome();
  Promise.resolve(HOST.gps()).then(g => { if (!g || !isFinite(g.lat) || !isFinite(g.lon)) { say('No GPS position yet. Stand in the open and try again.'); drawChrome(); return; } push(); ROOT.site.lat = +(+g.lat).toFixed(6); ROOT.site.lon = +(+g.lon).toFixed(6); say('Coordinates set from the GPS: stand at the tower when you tap it.'); refresh(true); }, () => { say('No GPS position.'); drawChrome(); });
}
function openSketch(file) {
  if (!file || VIEW) return; const rd = new FileReader();
  rd.onload = () => { try { const o = JSON.parse(rd.result); if (!o || !o.site || !Array.isArray(o.els)) throw 0; push(); setRoot(norm(o)); applyFixed(); stxOnce(); sel = null; setMsg('Sketch opened. Pictures are not kept in a sketch file: take them again.', 'good'); refresh(true); } catch (e) { setMsg('That file is not a CEF sketch file.', 'warn'); } };
  rd.readAsText(file);
}
/* beta 4.1: the same files as Save ZIP, handed to the app (its Drawing export puts them in a folder of its own ZIP) */
async function planFiles() {
  const X = appSketch(ROOT), tp = await tplNow(), base = baseName(X) + (tp && tp.test ? '_TEST' : ''), tq = tp ? await tplPdf(X, tp) : null, sheets = tq ? tq.sheets : appSheets(X), pdf = await appPdf(tq ? tq.pdf : await ownPdf(sheets, X)), g = geo(X), files = [{ name: base + '_CEF_sheets.dxf', data: await dxfText(X, tp) }, { name: base + '_CEF.pdf', data: pdf }];      /* (beta 7.15, CEF template: tp, the project's CEF template) */
  if (g) files.push({ name: base + '_CEF.kml', data: toKML(X, g) });      /* (14 Nov) one DXF: the top view alone on its map position is no longer made */
  for (const k in LOGO) files.push({ name: 'logos/' + k + '_logo.png', data: b64bytes(LOGO[k].src) });
  X.photos.forEach((p, i) => { const src = IMG[p.id]; if (src) files.push({ name: 'photos/photo_' + String(i + 1).padStart(2, '0') + '.jpg', data: b64bytes(src), pid: p.id }); });
  files.push({ name: base + '_CEF_sketch.json', data: JSON.stringify(ROOT, null, 1) }, { name: 'README.txt', data: picReadme(tplReadme(appReadme(readme(X, base, g, sheets)), tp)) });
  return { base, files, tpl: tp && (TPLON.dxf || TPLON.pdf) ? tp.name || 'template' : '', tplErr: TPLX };
}
async function doExport(kind) {
  const note = (t, c) => { setMsg(t, c); say(t); drawChrome(); };      /* (19:25) said on the status line too: the export is on the toolbar now */
  if (busy || !dl) return; busy = true; note('Building the files…', 'note');
  try {
    saveNow();
    const X = appSketch(ROOT), tp = await tplNow(), base = baseName(X) + (tp && tp.test ? '_TEST' : ''), tq = tp && kind !== 'dxf' ? await tplPdf(X, tp) : null, sheets = tq ? tq.sheets : appSheets(X), pdf = kind === 'dxf' ? null : await appPdf(tq ? tq.pdf : await ownPdf(sheets, X)); let name, data;      /* (beta 7.15, CEF template: tp, the project's CEF template) */
    if (kind === 'dxf') { name = base + '_CEF_sheets.dxf'; data = new Blob([await dxfText(X, tp)], { type: 'application/dxf' }); }      /* (19:25) the DXF alone */
    else if (kind === 'pdf') { name = base + '_CEF.pdf'; data = new Blob([pdf], { type: 'application/pdf' }); }
    else {
      const g = geo(X), files = [{ name: base + '_CEF_sheets.dxf', data: await dxfText(X, tp) }, { name: base + '_CEF.pdf', data: pdf }];
      if (g) files.push({ name: base + '_CEF.kml', data: toKML(X, g) });      /* (14 Nov) one DXF */
      for (const k in LOGO) files.push({ name: 'logos/' + k + '_logo.png', data: b64bytes(LOGO[k].src) });
      X.photos.forEach((p, i) => { const src = IMG[p.id]; if (src) files.push({ name: 'photos/photo_' + String(i + 1).padStart(2, '0') + '.jpg', data: b64bytes(src), pid: p.id }); });
      files.push({ name: base + '_CEF_sketch.json', data: JSON.stringify(ROOT, null, 1) }, { name: 'README.txt', data: picReadme(tplReadme(appReadme(readme(X, base, g, sheets)), tp)) });
      data = await HOST.zip(files); name = base + '_CEF.zip';                                  /* the app's own ZIP: it adds exported_by.txt and the photos as they are kept */
    }
    await dl.save({ filename: name, data, kind }); busy = false; { const np = kind === 'dxf' && !dxfSet().old ? dxfSheets(X).reduce((s, q) => s + q.images.length, 0) : 0;      /* (14 Nov) the DXF alone has its pictures as links */
      note((kind === 'pdf' ? 'The PDF' : kind === 'dxf' ? 'The DXF' : 'The ZIP') + ' is ready: ' + name + '.' + (np ? ' Its photos and logos are linked files: they come with Both (the ZIP), in the photos and logos folders beside the DXF.' : '') + tplSaid(tp, kind) + (kind === 'dxf' ? '' : picSaid()), TPLX || (tp && tp.note) || TPLLOST.length || (kind !== 'dxf' && PICMISS.length) ? 'warn' : 'good'); }
  } catch (e) {
    const c = e && e.code; busy = false;
    note(c === 'declined' ? 'Not saved. The save was cancelled.' : c ? 'Could not save here (' + c + ').' : 'Could not build the files: ' + (e && e.message ? e.message : e), 'warn');
  }
}

/* (14 Nov) the side of a riser pole its G.I. pipe is on now (a cable that goes up the pole decides it, unless the user moved it), and where its handle is on
   the plan: out from the pole on that side, far enough to take it with a finger */
function pipeDir(e) { const r = routeGeom(S).risers.find(q => q.pole === e); return r && !pipeSet(e) ? r.s || r.u : pipeSide(S, e); }
function pipeHandle(e) { const u = pipeDir(e), d = Math.max(0.8, 30 * unit('top')); return [e.x + u[0] * d, e.y + u[1] * d]; }
const pipePole = () => { if (S.room || focus || VIEW || mode !== 'select' || !sel || sel.k !== 'el' || selHid()) return null; const e = elById(sel.id); return e && (e.t === 'rpole' || (e.t === 'epole' && pedOf(e))) ? e : null; };      /* (fix 47: an existing pole with a pedestal box too) */
/* ---------- pointer work on the drawings ---------- */
function hitTest(m) {
  const u = unit('top'), pr = Math.max(10 * u, S.room ? 0.03 : 0.15); { const lt = labTip(topLabs, m, Math.max(16 * u, pr * 1.3), 'p'); if (lt) return lt; }
  for (const q of addSpots()) if (Math.abs(m[0] - q.p[0]) < 38 * u && Math.abs(m[1] - q.p[1]) < 17 * u) return Object.assign({ add: true }, q);      /* (14 Nov 16:05) + Gate, + Door */
  if (sel && sel.k === 'photo') { const p = phById(sel.id); if (p && p.placed) { const t = tip(p); if (Math.hypot(m[0] - t[0], m[1] - t[1]) < pr * 1.3) return { k: 'pdir', id: p.id }; } }
  { const c = !focus && mode === 'select' ? entryCab() : null; if (c) { const p = cabPort(S, c, routeGeom(S)).p; if (Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.min(pr * 1.3, entryR(c))) return { k: 'glandT', id: c.id }; } }      /* (19:25) the entry of the cable on the picked cabinet */
  if (!S.room && sel && sel.k === 'el' && !selHid()) { const e = elById(sel.id); if (e && e.t === 'cabin') { let b = null; const try1 = (p, k, i) => { const d = Math.hypot(m[0] - p[0], m[1] - p[1]); if (d < pr * 1.3 && (!b || d < b.d)) b = { d, h: { k, id: e.id, i } }; };      /* the handle nearest the pointer: porthole, door or aircon unit */
    cabinPorts(e).forEach((q, i) => try1(q.at, 'porth', i)); cabinDoors(e).forEach((q, i) => try1(doorAt(e, q), 'doorh', i)); cabinAcs(e).forEach((q, i) => try1(q.at, 'ach', i)); if (b) return b.h; } }
  { const e = pipePole(); if (e) { const ph = pipeHandle(e); if (Math.hypot(m[0] - ph[0], m[1] - ph[1]) < pr * 1.3) return { k: 'pipeh', id: e.id }; } }      /* (14 Nov) the handle of the G.I. pipe of the picked riser pole */
  if (!S.room && sel && sel.k === 'el' && !selHid()) { const e = elById(sel.id); if (e && e.t === 'pad') { let b = null; padSteps(e).forEach((K, i) => { const p = stairAt(e, K), d = Math.hypot(m[0] - p[0], m[1] - p[1]); if (d < pr * 1.3 && (!b || d < b.d)) b = { d, h: { k: 'stairh', id: e.id, i } }; }); if (b) return b.h; } }      /* beta 4.2: the stairs of the picked pad */
  if (S.room && !focus && (!sel || sel.k === 'rdoor') && mode !== 'run' && mode !== 'route') for (let i = 0; i < S.gates.length; i++) { const q = S.gates[i], hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0.9) / 2, p = hz ? [c, q.side === 'S' ? 0 : S.site.W] : [q.side === 'W' ? 0 : S.site.L, c]; if (Math.hypot(m[0] - p[0], m[1] - p[1]) < pr * 1.3) return { k: 'rdoor', i }; }
  if (!S.room && !focus && mode === 'select') { const ph = picHit(topPics, m, pr, 't'); if (ph) return ph; }      /* beta 4.1: a photo on the plan, or the tip of its arrow */
  if (!S.room && !focus && S.site.kind === 'fenced' && mode === 'select') for (let i = 0; i < S.gates.length; i++) { const q = S.gates[i], hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0) / 2, p = hz ? [c, q.side === 'S' ? 0 : S.site.W] : [q.side === 'W' ? 0 : S.site.L, c]; if (Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.max(pr * 1.3, Math.min(num(q.w, 0) / 2, 0.6))) return { k: 'gate', i }; }      /* beta 4.1: a gate of the site is picked at its middle and dragged along the fence */
  if (tab === 'route' || (sel && sel.k === 'pt')) { RT(); const CB = cables(S), order = sel && sel.k === 'pt' && sel.f === 'ae' ? ['ae', 'ug'] : ['ug', 'ae']; for (const c of [cabN].concat(CB.map((q, k) => k).filter(k => k !== cabN))) for (const f of order) for (let i = CB[c][f].pts.length - 1; i >= 0; i--) { const p = CB[c][f].pts[i]; if (Math.hypot(m[0] - p.x, m[1] - p.y) < pr * 1.2) return { k: 'pt', f, i, c }; } }
  for (const p of S.photos) if (p.placed && p.pin !== false && Math.hypot(m[0] - p.x, m[1] - p.y) < Math.max(pr, topTh)) return { k: 'photo', id: p.id };
  if (sel && sel.k === 'run' && !selHid()) { const l = runById(sel.id); if (l) for (let i = 0; i < l.pts.length; i++) if (Math.hypot(m[0] - l.pts[i][0], m[1] - l.pts[i][1]) < pr * 1.2) return { k: 'rpt', id: l.id, i }; }      /* (15 Nov: the handles of a hidden item that is picked do nothing) */
  let best = null, ba = 1e9;
  for (const e of S.els) { if (hidEl(S, e)) continue; const P = elPoly(e), b = polyBox(P), a = (b[2] - b[0]) * (b[3] - b[1]); if ((inPoly(m, P) || Math.hypot(m[0] - e.x, m[1] - e.y) < pr) && a < ba) { best = e; ba = a; } }
  if (best) return { k: 'el', id: best.id };
  for (const l of S.runs) if (!l.hid) for (let i = 0; i + 1 < l.pts.length; i++) if (distSeg(m, l.pts[i], l.pts[i + 1]) < Math.max(pr * 0.8, num(l.w, 0.4) / 2)) return { k: 'run', id: l.id };
  { const CB = cables(S); for (let c = 0; c < CB.length; c++) for (const f of ['ae', 'ug']) { const R = CB[c][f].pts; for (let i = 0; i + 1 < R.length; i++) if (distSeg(m, [R[i].x, R[i].y], [R[i + 1].x, R[i + 1].y]) < pr * 0.8) return { k: 'pt', f, c, i: Math.hypot(m[0] - R[i].x, m[1] - R[i].y) < Math.hypot(m[0] - R[i + 1].x, m[1] - R[i + 1].y) ? i : i + 1, seg: 1 }; } }      /* seg: on the cable's line, not on its point */
  return null;
}
/* the label under the pointer: the smallest one, when two overlap */
/* (beta 7.86, the owner: "allow the user to point the labels arrow where it should be ... allow also the user to hide the labels arrow") the picked name's arrow: a round handle at its tip on the top view and the isometric, dragged where it should point; or Point arrow in its
   form, then a tap on a view or on a sheet. Kept beside the name's place (S.lab[key].t_<view>, 30_core.js labArw), the name then stays where it is; Show arrow off: S.lab[key].na. */
let aimLab = null;
const labSel = labs => (sel && sel.k === 'lab' ? labs.find(q => q.key === sel.key) : null);
const labTip = (labs, m, r, v) => { const l = labSel(labs); return l && l.tip && !VIEW && Math.hypot(m[0] - l.tip[0], m[1] - l.tip[1]) < r ? { k: 'labt', key: l.key, v } : null; };
function labPoint(key, v, off, tip) { const r = S.lab[key] || (S.lab[key] = {}); if (!Array.isArray(r[v])) r[v] = [r2(off[0]), r2(off[1])]; r['t_' + v] = [r2(tip[0]), r2(tip[1])]; delete r.na; needFit.sheets = true; }
/* a tap while Point arrow waits: true when it was its answer */
function labAim(n, m) {
  const key = aimLab; if (!key) return false; aimLab = null; if (!sel || sel.k !== 'lab' || sel.key !== key) { return false; } let l = null, v = '', q = m, s = 1;
  if (n === 'sheets') { const A = spAt(m), sh = A && SHN[A.i]; l = sh && (sh.labs || []).filter(b => b.key === key)[0]; if (l) { v = l.v; q = A.q; s = l.s; } } else { l = (n === 'top' ? topLabs : isoLabs).find(b => b.key === key); v = n === 'top' ? 'p' : 'i' + (isoSc ? isoSc.k : (S.iso | 0) & 3); }
  if (!l) { say('That name is not on this ' + (n === 'sheets' ? 'sheet' : 'view') + '. Its arrow stays as it was.'); drawPanel(); return true; }
  push(); labPoint(key, v, l.off || [l.c[0] - l.ap[0], l.c[1] - l.ap[1]], [(q[0] - l.ap[0]) / s, (q[1] - l.ap[1]) / s]); say('Its arrow points there. Arrow auto in its form undoes it.'); refresh(true); return true;
}
window.addEventListener('keydown', e => { if (e.key === 'Escape' && aimLab) { e.preventDefault(); e.stopPropagation(); aimLab = null; drawPanel(); say('Its arrow stays as it was.'); } }, true);
function labAt(labs, m) { let b = null, ba = 1e9; for (const l of labs) if (inPoly(m, l.poly)) { const a = polyBoxArea(l.poly); if (a < ba) { ba = a; b = l; } } return b; }
const sameHit = (a, b) => !!a && !!b && a.k === b.k && a.id === b.id && a.k !== 'pt';
/* what is under the pointer in the isometric: the height handle of the selected item first, then the smallest element there, then a run */
/* beta 4.2: a point of the drawing as a place on the front of the opened rack: [across from the middle, height above the foot of the cabinet] */
function cabUZ(m, rel) { const k = isoCab; if (!k || !k.seen) return null; const dx = rel ? m[0] : m[0] - k.p0[0], dy = rel ? m[1] : m[1] - k.p0[1], det = k.U[0] * k.V[1] - k.U[1] * k.V[0]; if (Math.abs(det) < 1e-9) return null; return [(dx * k.V[1] - dy * k.V[0]) / det, (k.U[0] * dy - k.U[1] * dx) / det]; }
/* a corner of the cable: to the centimetre, set straight with another corner (or with where the cable starts, or the height of the ODF) when it is close to its line */
function cabSnap(q, P, skip) {
  const k = isoCab, us = [], zs = []; if (k.st) { us.push(k.st[0]); zs.push(k.st[1]); } if (k.en) zs.push(k.en[1]); P.forEach((p, i) => { if (i !== skip) { us.push(p[0]); zs.push(p[1]); } });
  const near = (v, L) => { let b = null, bd = 0.025; for (const a of L) { const d = Math.abs(a - v); if (d < bd) { bd = d; b = a; } } return b == null ? Math.round(v * 100) / 100 : a3(b); }, a3 = v => Math.round(v * 1000) / 1000;
  return [a3(clamp(near(q[0], us), k.u0 + 0.008, k.u1 - 0.008)), a3(clamp(near(q[1], zs), k.z0 + 0.008, k.z1 - 0.008))];
}
function focusTap(g) {
  if (!focus || S.room || VIEW) return false; const c = elById(focus); if (!c || c.t !== 'odc') return false;
  if (cabDraw) { const q = cabUZ(g.m0); if (!q) { say('Turn the cabinet so that its open front shows, then tap.'); drawChrome(); return true; } push(); const P = c.cab && Array.isArray(c.cab.path) ? c.cab.path.map(k => k.slice()) : []; P.push(cabSnap(q, P)); c.cab = Object.assign({}, c.cab, { path: P }); needFit.sheets = true; refresh(true); return true; }
  const h = g.tapHit; if (h && h.k === 'hole') { push(); c.cab = Object.assign({}, c.cab, { in: 'B', iu: r2(h.x), iv: r2(h.y) }); needFit.sheets = true; say('The cable goes through this hole in the floor.'); refresh(true); return true; }
  return false;
}
/* ---------- beta 4.2: drawing the FOC route as one line; what a right-click undoes ---------- */
/* the route as one line, in its order: the AE points, then the UG points from where they meet */
let penRaw = null, penRawH = [];
function penCur() { if (penRaw) return penRaw; const R = RT(); return penHow === 'ae' ? R.ae.pts.map(p => [p.x, p.y]) : penHow === 'ug' ? R.ug.pts.map(p => [p.x, p.y]) : penChain(); }      /* (19:25) the line the pen goes on from, as it was drawn */
function penChain() { const R = RT(), A = R.ae.pts.map(p => [p.x, p.y]), U = R.ug.pts.map(p => [p.x, p.y]); if (A.length && U.length) { const e = A[A.length - 1], s = U[0]; return Math.hypot(e[0] - s[0], e[1] - s[1]) < 0.45 ? A.concat(U.slice(1)) : U; } return U.length ? U : A; }
/* points added to the line. A fiber is written again only when the line makes that fiber: its loops and the kinds of its legs are kept where the points are the same. */
function penAdd(Q) {
  /* (19:25) Auto: the whole line is read again each time and split by what it runs along. AE or UG: the points go to that fiber only. */
  const R = RT(), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05, A = R.ae.pts.map(p => [p.x, p.y]), U = R.ug.pts.map(p => [p.x, p.y]), joined = A.length && U.length && !far(A[A.length - 1], U[0]) ? true : A.length && U.length ? Math.hypot(A[A.length - 1][0] - U[0][0], A[A.length - 1][1] - U[0][1]) < 0.45 : false;
  const C0 = penCur(), inA = penHow === 'auto' && (joined || !U.length), inU = penHow === 'auto' && (U.length > 0 || !A.length);
  const all = C0.length ? C0.slice() : penStart ? [penStart] : [], n0 = all.length;
  for (const q of Q) { const l = all[all.length - 1]; if (!l || far(l, q)) all.push([q[0], q[1]]); }
  if (all.length === n0) return;
  if (all.length < 2) { penStart = all[0]; say('The cable starts here. Go on: tap the next point, or drag from here.'); refresh(true); return; }
  const L = layFoc(S, all, penHow === 'auto' ? null : penHow); if (L.ae.length < 2 && L.ug.length < 2) return;
  push(); penN++; penRawH.push(penRaw); penRaw = all; penStart = null;      /* penRaw: the line as it was drawn; a line drawn from the ODF outwards is kept that way round, and read the other way */
  const keepId = (old, q, o) => { const p = o || old.find(p => !far([p.x, p.y], q)); return p && typeof p.id === 'string' && p.id ? { id: p.id } : {}; };      /* ((beta 7.57, E6) a point that stays keeps its id, so its loop's and its leg's names stay with it) */
  const setA = P => { const old = R.ae.pts; R.ae.pts = P.map(q => { const o = old.find(p => !far([p.x, p.y], q)); return Object.assign({ x: q[0], y: q[1], loop: o ? num(o.loop, 0) : 0 }, keepId(old, q, o)); }); };
  const setU = P => { const op = R.ug.pts.map(p => [p.x, p.y]), ol = R.ug.legs, oldU = R.ug.pts; R.ug.pts = P.map(q => Object.assign({ x: q[0], y: q[1] }, keepId(oldU, q))); R.ug.legs = P.slice(1).map((q, i) => { for (let k = 0; k + 1 < op.length; k++) if (!far(op[k], P[i]) && !far(op[k + 1], q)) return ol[k] ? Object.assign({}, ol[k]) : { type: 'auto' }; return { type: 'auto' }; }); };
  if (L.ae.length > 1) setA(L.ae); else if (inA) setA([]);
  if (L.ug.length > 1) setU(L.ug); else if (inU) setU([]);
  { const g0 = routeGeom(S), g = g0.parts[cabN] || g0, ua = R.ug.pts.length, aa = R.ae.pts.length;
    const sn = snapSay; snapSay = ''; say((sn ? sn + ' · ' : '') + (L.how === 'none' ? 'Aerial (AE) all the way: nothing drawn carries it. For an underground cable tap UG, or draw the trench, conduit or ladder.' : aa > 1 && ua > 1 ? 'AE ' + f1(g.sum.ae) + ' m to the riser pole · UG ' + f1(g.sum.ugm) + ' m from it' : ua > 1 ? 'UG cable, ' + f1(g.sum.ugm) + ' m · it follows what is drawn' : 'AE cable, ' + f1(g.sum.ae) + ' m') + (g.via ? ' · ' + viaSay(g.via) : '')); }      /* (2.45.1 / beta 6.9: as drawn: ugm) */
  refresh(true);
}
/* 2.45.1 / beta 6.9: what the UG fiber runs on into a cabin, and what the app took as it is not drawn */
function viaSay(v) { const one = w => 'into the ' + w.name + ' by the ' + w.used.join(', ') + (w.assumed.length ? ' (' + w.assumed.join('; ') + ')' : ''); return (v.thru || []).concat([v]).map(one).join(', then '); }      /* (beta 7.16, CEF drawing: through one cabin into another) */
function penUndo() {
  if (penStart) { penStart = null; refresh(true); return; }
  if (penN > 0 && hist.length) { if (cloHist === hist.length) { cloHist = -1; undo(); }      /* the answer about the closure goes with the piece that brought the question */
    if (hist.length) { penN--; undo(); penRaw = penRawH.length ? penRawH.pop() : null; } return; }
  const R = RT(), f = R.ug.pts.length ? 'ug' : R.ae.pts.length ? 'ae' : null; if (f) { push(); delPt(f, R[f].pts.length - 1); refresh(true); }
}
function undoDraw() {
  if (VIEW) return;
  if (focus && cabDraw) { const c = elById(focus); if (c && c.cab && Array.isArray(c.cab.path) && c.cab.path.length) { push(); const P = c.cab.path.slice(0, -1); c.cab = Object.assign({}, c.cab); if (P.length) c.cab.path = P; else delete c.cab.path; needFit.sheets = true; refresh(true); } return; }
  if (mode === 'route') { if (pen) penUndo(); else if (RT()[fib].pts.length) { push(); delPt(fib, RT()[fib].pts.length - 1); refresh(true); } return; }
  if (mode === 'run' && draft.length) { draft.pop(); refresh(true); }
}
/* a question with its answers as buttons, over the editor */
function askBox(title, text, btns) {
  const old = document.getElementById('askb'); if (old) old.remove(); const d = document.createElement('div'); d.id = 'askb'; d.className = 'askb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', title);
  d.innerHTML = '<div class="askc"><b>' + esc(title) + '</b><p>' + esc(text) + '</p><div class="btns">' + btns.map((b, i) => '<button class="b' + (i ? '' : ' p') + '" data-i="' + i + '">' + esc(b.label) + '</button>').join('') + '</div></div>';
  d.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (!t) return; d.remove(); const b = btns[+t.dataset.i]; if (b && b.go) b.go(); });
  document.body.appendChild(d); const f = d.querySelector('button'); if (f) f.focus();
}
/* where AE and UG first meet on a riser pole, the user says whether a closure goes there */
function cloAsk() {
  if (VIEW || !ROOT || S !== ROOT || focus) return; const g = routeGeom(ROOT), j = g.joins.some(q => q.pole), first = joinSeen === null, was = joinSeen; joinSeen = j;
  if (first || !j || was || ROOT.site.clo != null || document.getElementById('askb')) return;
  askBox('AE and UG meet on the riser pole', 'Does a splice closure go on the pole there? With a closure the two cables are joined in it. Without one it is one cable, up the riser pipe and on as aerial cable. It can be changed later in Site details.',
    [{ label: 'Yes, a closure', go: () => { push(); cloHist = hist.length; ROOT.site.clo = 'yes'; needFit.iso = needFit.sheets = true; refresh(true); } }, { label: 'No closure', go: () => { push(); cloHist = hist.length; ROOT.site.clo = 'none'; needFit.iso = needFit.sheets = true; refresh(true); } }]);
}
function hitIso(m) {
  const u = unit('iso'), pr = Math.max(12 * u, 0.1), near = p => p && Math.hypot(m[0] - p[0], m[1] - p[1]) < pr * 1.25; { const lt = mode === 'select' ? labTip(isoLabs, m, Math.max(16 * u, pr * 1.3), 'i' + (isoSc ? isoSc.k : (S.iso | 0) & 3)) : null; if (lt) return lt; }
  if (!S.room && !focus && mode === 'select') { const ph = picHit(isoPics, m, pr, 'i'); if (ph) return ph; }      /* beta 4.1 */
  if (focus && !S.room) {                                /* beta 4.2: in the opened cabinet: a corner of the cable, a hole in the floor, the handle where the cable comes in; the nearest wins */
    const cp = isoHits.find(q => q.k === 'cpt' && near(q.hp)); if (cp) return { k: 'cpt', id: cp.id, i: cp.i };
    const cr = cabDraw ? null : isoHits.find(q => q.k === 'crise' && near(q.hp)); if (cr) return { k: 'crise', id: cr.id };
    const gl = isoHits.find(q => q.k === 'gland'), dg = gl ? Math.hypot(m[0] - gl.hp[0], m[1] - gl.hp[1]) : 1e9; let b = null, bd = pr * 1.1;
    if (!cabDraw) for (const q of isoHits) if (q.k === 'hole') { const dd = Math.hypot(m[0] - q.hp[0], m[1] - q.hp[1]); if (dd < bd) { bd = dd; b = q; } }
    if (b && bd < dg - 1e-6) return { k: 'hole', id: b.id, x: b.x, y: b.y }; if (gl && dg < pr * 1.25 && !cabDraw) return { k: 'gland', id: gl.id };
  }
  if (!focus && !S.room && mode === 'select') { const c = entryCab(), gl = c && isoHits.find(q => q.k === 'gland' && q.id === c.id); if (gl && Math.hypot(m[0] - gl.hp[0], m[1] - gl.hp[1]) < pr) return { k: 'gland', id: gl.id }; }      /* (19:25) */
  if (sel && sel.k === 'el') { const h = isoHits.find(q => q.k === 'el' && q.id === sel.id); if (h && near(h.hp)) return { k: 'elh', id: h.id, f: h.f }; if (h && near(h.lp)) return { k: 'ladh', id: h.id }; }
  if (sel && sel.k === 'run') { const h = isoHits.find(q => q.k === 'run' && q.id === sel.id); if (h && near(h.hp)) return { k: 'runh', id: h.id, f: h.f }; }
  if (tab === 'route' || (sel && sel.k === 'pt')) { const h = isoHits.find(q => q.k === 'aer'); if (h && near(h.hp)) return { k: 'aerh' }; }
  /* something very small is picked when the tap lands close to it; a line that is closer still to the tap wins over it */
  let best = null, ba = 1e9, bd = 0;
  for (const h of isoHits) if (h.k === 'el' && (!focus || h.item)) {
    const b = polyBox(h.poly), a = (b[2] - b[0]) * (b[3] - b[1]), ins = inPoly(m, h.poly), dc = Math.hypot(m[0] - (b[0] + b[2]) / 2, m[1] - (b[1] + b[3]) / 2);
    if ((ins || (Math.max(b[2] - b[0], b[3] - b[1]) < 2 * pr && dc < pr)) && a < ba) { ba = a; best = h; bd = ins ? 0 : dc; }
  }
  if (!focus) for (const h of isoHits) if (h.k === 'run') for (let i = 0; i + 1 < h.line.length; i++) { const d = distSeg(m, h.line[i], h.line[i + 1]); if (d < pr * 0.8 && (!best || ba > 6 || d < bd)) return { k: 'run', id: h.id }; }
  return best ? { k: 'el', id: best.id } : null;
}
function grab(h) {
  if (h.k === 'el') { const e = elById(h.id), on = []; if (e && SNAPS.includes(e.t)) for (const RR of cables(S)) for (const f of ['ae', 'ug']) for (const p of RR[f].pts) if (Math.hypot(p.x - e.x, p.y - e.y) < 0.06) on.push(p); return e ? { x: e.x, y: e.y, u: e.u, r: riders(e).map(q => ({ q, x: q.x, y: q.y })), on } : null; }   /* fiber points that sit on the item go with it */
  if (h.k === 'gland') { const c = elById(h.id), pt = c && cabPort(S, c, routeGeom(S)); return pt ? { f: pt.f, lx: pt.lx, ly: pt.ly, iz: pt.iz } : null; }
  if (h.k === 'glandT') { const c = elById(h.id), pt = c && cabPort(S, c, routeGeom(S)); return pt ? { f: pt.f, iz: pt.auto ? null : pt.iz, x: pt.p[0], y: pt.p[1], arr: pt.X ? { a: [pt.X.p[0], pt.X.p[1]], z: pt.X.p[2] } : null } : null; }
  if (h.k === 'cpt') { const c = elById(h.id), q = c && c.cab && Array.isArray(c.cab.path) ? c.cab.path[h.i] : null; return q ? { u: +q[0], z: +q[1] } : null; }
  if (h.k === 'crise') return isoCab && isoCab.ru != null ? { u: isoCab.ru } : null;
  if (h.k === 'porth') { const e = elById(h.id), q = e && cabinPorts(e)[h.i]; return q ? { x: q.at[0], y: q.at[1] } : null; }
  if (h.k === 'doorh') { const e = elById(h.id), q = e && cabinDoors(e)[h.i]; if (!q) return null; const c = doorAt(e, q); return { x: c[0], y: c[1] }; }
  if (h.k === 'stairh') { const e = elById(h.id), K = e && padSteps(e)[h.i]; if (!K) return null; const c = stairAt(e, K); return { x: c[0], y: c[1] }; }
  if (h.k === 'pipeh') { const e = elById(h.id); if (!e) return null; const c = pipeHandle(e); return { x: c[0], y: c[1] }; }
  if (h.k === 'ach') { const e = elById(h.id), q = e && cabinAcs(e)[h.i]; return q ? { x: q.at[0], y: q.at[1] } : null; }
  if (h.k === 'rdoor') { const q = S.gates[h.i]; if (!q) return null; const hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0.9) / 2; return hz ? { x: c, y: q.side === 'S' ? 0 : S.site.W } : { x: q.side === 'W' ? 0 : S.site.L, y: c }; }
  if (h.k === 'pic' || h.k === 'pict') { const p = phById(h.id), q = p && (h.v === 't' ? p.ct : p.ci); if (!q) return null; return h.v === 't' ? (h.k === 'pic' ? { x: q.x, y: q.y } : { x: q.tx, y: q.ty }) : { x: q.tx, y: q.ty, ox: q.ox, oy: q.oy }; }
  if (h.k === 'gate') { const q = S.gates[h.i]; if (!q) return null; const hz = q.side === 'S' || q.side === 'N', c = num(q.off, 0) + num(q.w, 0) / 2; return hz ? { x: c, y: q.side === 'S' ? 0 : S.site.W } : { x: q.side === 'W' ? 0 : S.site.L, y: c }; }
  if (h.k === 'pt') { const p = RTc(h.c)[h.f].pts[h.i]; return p ? { x: p.x, y: p.y } : null; }
  if (h.k === 'lab') { const l = (h.v === 'p' ? topLabs : isoLabs).find(q => q.key === h.key); return l ? { ox: l.c[0] - l.ap[0], oy: l.c[1] - l.ap[1] } : null; }
  if (h.k === 'labt') { const l = (h.v === 'p' ? topLabs : isoLabs).find(q => q.key === h.key); return l && l.tip ? { ox: l.c[0] - l.ap[0], oy: l.c[1] - l.ap[1], tx: l.tip[0] - l.ap[0], ty: l.tip[1] - l.ap[1] } : null; }
  if (h.k === 'run') { const l = runById(h.id); if (!l) return null; const P = l.pts.map(q => q.slice()); P.z = num(l.z, 0); return P; }
  if (h.k === 'ladh') { const e = elById(h.id), L = e && towerLad(S, e); return L ? { x: L.foot[0], y: L.foot[1] } : null; }
  if (h.k === 'elh') { const e = elById(h.id); return e ? { v: num(e[h.f], 0) } : null; }
  if (h.k === 'runh') { const l = runById(h.id); return l ? { v: num(l[h.f], h.f === 'dp' ? RUNS.trench.dp : 0) } : null; }
  if (h.k === 'aerh') return { v: num(S.route.aerialH, STD.msg) };
  if (h.k === 'rpt') { const l = runById(h.id); return l && l.pts[h.i] ? l.pts[h.i].slice() : null; }
  if (h.k === 'photo') { const p = phById(h.id); return p ? { x: p.x, y: p.y, ct: !!(p.ct && Math.hypot(num(p.ct.tx, 0) - p.x, num(p.ct.ty, 0) - p.y) < 0.06), ci: p.ci && Math.hypot(num(p.ci.tx, 0) - p.x, num(p.ci.ty, 0) - p.y) < 0.06 && !num(p.ci.tz, 0) ? { ox: num(p.ci.ox, 0), oy: num(p.ci.oy, 0) } : null } : null; }
  return {};
}
function dragTo(g, dx, dy) {
  const h = g.hit, o = g.orig; if (!o) return;
  if (h.k === 'lab') { const q = S.lab[h.key] || (S.lab[h.key] = {}); q[h.v] = [r2(o.ox + dx), r2(o.oy + dy)]; dragNote = 'Label moved · it stays with its item'; return; }
  if (h.k === 'labt') { labPoint(h.key, h.v, [o.ox, o.oy], [o.tx + dx, o.ty + dy]); dragNote = 'Arrow pointed · it stays with its item'; return; }
  if (h.k === 'pic' || h.k === 'pict') {                    /* beta 4.1: a photo on the drawing, or the tip of its arrow */
    const p = phById(h.id), q = p && (h.v === 't' ? p.ct : p.ci); if (!q) return;
    if (h.v === 't') { if (h.k === 'pic') { q.x = r2(o.x + dx); q.y = r2(o.y + dy); dragNote = 'Picture moved · drag the tip of its arrow to what it shows'; } else { q.tx = r2(o.x + dx); q.ty = r2(o.y + dy); dragNote = 'The arrow points here'; } return; }
    if (h.k === 'pic') { q.ox = r2(o.ox + dx); q.oy = r2(o.oy + dy); dragNote = 'Picture moved · drag the tip of its arrow to what it shows'; return; }
    if (!isoSc) return; const d = isoSc.ground(dx, dy); q.tx = r2(o.x + d[0]); q.ty = r2(o.y + d[1]); q.ox = r2(o.ox - dx); q.oy = r2(o.oy - dy); dragNote = 'The arrow points here'; return;
  }
  if (h.k === 'glandT') {                                /* beta 4.2 (19:25): the entry of the cable, on the sketch. Inside the outline it is the roof or the base; pulled out over a wall it is that wall. */
    const c = elById(h.id); if (!c) return; const q = rot2(o.x + dx - c.x, o.y + dy - c.y, -(c.rot || 0)), hw = c.w / 2, hd = c.d / 2, mg = 0.05, ox = Math.abs(q[0]) - hw, oy = q[1] - hd; let f;
    if (ox > mg && ox >= oy) f = q[0] < 0 ? 'L' : 'R'; else if (oy > mg) f = 'K'; else f = o.f === 'T' || o.f === 'B' ? o.f : odcPort(S, Object.assign({}, c, { cab: null }), o.arr).f;
    const wall = f === 'L' || f === 'R' || f === 'K';
    c.cab = Object.assign({}, c.cab, { in: f, iu: r2(clamp(q[0], -hw + 0.05, hw - 0.05)), iv: r2(clamp(q[1], -hd + 0.05, hd - 0.05)), iz: wall && 'LRK'.indexOf(o.f) >= 0 ? o.iz : null }); needFit.sheets = true;
    dragNote = 'The cable comes in ' + GLAND[f].toLowerCase() + (f === 'B' ? ' · it goes from hole to hole' : wall ? ' · pull it back inside for the roof or the base' : ' · pull it out over a wall for that wall'); return;
  }
  if (g.n === 'iso') {                                   /* in the isometric: up and down is height, the rest is a move on the ground */
    const up = dy, lim = (v, a, b) => clamp(snap(v), a, b);
    if (h.k === 'crise') {                               /* beta 4.2: the upright part of the cable inside slides across the front of the rack */
      const c = elById(h.id), d = cabUZ([dx, dy], 1), k = isoCab; if (!c || !d || !k) return; const u = clamp(o.u + d[0], k.u0 + 0.01, k.u1 - 0.01), sd = u < (k.u0 + k.u1) / 2 ? 'L' : 'R', off = Math.max(0.01, sd === 'L' ? u - k.u0 : k.u1 - u);
      c.cab = Object.assign({}, c.cab, { side: sd, off: r2(off) }); needFit.sheets = true; dragNote = 'The cable runs up the ' + (sd === 'L' ? 'left' : 'right') + ' of the rack, ' + f2(off) + ' m from the edge of the opening'; return;
    }
    if (h.k === 'cpt') {                                 /* beta 4.2: a corner of the cable inside, on the front of the rack */
      const c = elById(h.id), d = cabUZ([dx, dy], 1); if (!c || !d || !c.cab || !Array.isArray(c.cab.path) || !c.cab.path[h.i]) return; const P = c.cab.path.map(q => q.slice()); P[h.i] = cabSnap([o.u + d[0], o.z + d[1]], P, h.i); c.cab = Object.assign({}, c.cab, { path: P }); needFit.sheets = true;
      dragNote = 'Corner of the cable · ' + f2(P[h.i][0]) + ' m across, ' + f2(P[h.i][1]) + ' m up'; return;
    }
    if (h.k === 'gland') {                               /* beta 4.2: where the cable comes in. It stays on its own face: on the roof it slides both ways, through the base it goes from hole to hole, on a wall it slides along the wall and up or down. */
      const c = elById(h.id); if (!c || !isoSc) return; const rt = c.rot || 0, hw = c.w / 2, hd = c.d / 2, ch = Math.max(0.3, num(c.h, 1.9)), f = o.f; let lx = o.lx, ly = o.ly, iz = o.iz;
      if (f === 'T' || f === 'B') { const dg = isoSc.ground(dx, dy), q = rot2(dg[0], dg[1], -rt); lx = clamp(o.lx + q[0], -hw + 0.05, hw - 0.05); ly = clamp(o.ly + q[1], -hd + 0.05, hd - 0.05);
        if (f === 'B') { let b = null, bd = 1e9; for (const k of cabHoles(c)) { const dd = Math.hypot(k.x - lx, k.y - ly); if (dd < bd) { bd = dd; b = k; } } if (b) { lx = b.x; ly = b.y; } } }
      else { const e1 = f === 'K' ? rot2(1, 0, rt) : rot2(0, 1, rt), p0 = isoSc.P([0, 0, 0]), p1 = isoSc.P([e1[0], e1[1], 0]), ex = p1[0] - p0[0], ey = p1[1] - p0[1], a = Math.abs(ex) > 1e-6 ? dx / ex : 0, b = dy - a * ey;
        if (f === 'K') lx = clamp(o.lx + a, -hw + 0.05, hw - 0.05); else ly = clamp(o.ly + a, -hd + 0.05, hd - 0.05); iz = o.iz + b; }
      c.cab = Object.assign({}, c.cab, { in: f, iu: r2(lx), iv: r2(ly), iz: r2(clamp(iz, 0.08, ch - 0.15)) }); needFit.sheets = true;
      dragNote = 'The cable comes in ' + GLAND[f].toLowerCase() + (f === 'B' ? ' · it goes from hole to hole' : ''); return;
    }
    /* an item in a rack moves up and down its rack, one unit at a time, to the nearest free place */
    const ride = (e, u0) => { const host = e && rackHost(S, e); if (!host) return false; const u = slotFor(S, host, e, Math.round(num(u0, 1) + up / RU)); if (u != null) e.u = u; dragNote = TYPES[e.t].s + ' at ' + uText({ u: num(e.u, 1), ru: units(e) }) + ' of ' + rackOf(host).n + ' · counted from the bottom'; return true; };
    if (h.k === 'elh' && h.f === 'u') { ride(elById(h.id), o.v); return; }
    if (h.k === 'el') { const e = elById(h.id); if (e && inRack(e) && ride(e, o.u)) return; if (focus) return; }
    if (h.k === 'elh') { const e = elById(h.id); if (e) { if (h.f === 'dp') e.dp = lim(o.v - up, 0.1, 10); else if (h.f === 'z') e.z = lim(o.v + up, 0, 100); else e.h = lim(o.v + up, 0.05, 100); dragNote = (h.f === 'dp' ? 'Depth ' : h.f === 'z' ? 'Height above ground ' : 'Height ') + f1(e[h.f]) + ' m'; } return; }
    if (h.k === 'runh') { const l = runById(h.id); if (l) { if (h.f === 'dp') l.dp = lim(o.v - up, 0.1, 10); else l.z = lim(o.v + up, 0, 60); dragNote = (h.f === 'dp' ? 'Depth ' : ladBase(S, l) > 0.005 ? 'Height above the base pad ' : 'Height above ground ') + f1(l[h.f]) + ' m'; } return; }
    if (h.k === 'aerh') { S.route.aerialH = lim(o.v + up, 0.5, 60); dragNote = 'Aerial cable height ' + f1(S.route.aerialH) + ' m'; return; }
    if (h.k === 'run') {                                   /* a ladder or raised pipe is up in the air: dragging it straight up or down changes its height, any other way moves it across the ground */
      const l = runById(h.id);
      if (l && !buried(l)) {
        if (!g.lock && Math.hypot(dx, dy) > 7 * unit('iso')) g.lock = Math.abs(dx) < 0.5 * Math.abs(dy) ? 'z' : 'xy';
        if (!g.lock) return;
        if (g.lock === 'z') { l.z = lim(o.z + up, 0, 60); dragNote = RUNS[l.kind].n + ' height ' + f1(l.z) + ' m · its ' + (S.room ? 'hangers' : 'posts') + ' follow'; return; }
        dragNote = 'Moved across the ground · height stays ' + f1(num(l.z, 0)) + ' m (drag straight up or down to change it)';
      }
    }
    if (!isoSc) return; const d = isoSc.ground(dx, dy); dx = d[0]; dy = d[1];
    if (h.k === 'ladh') {                                  /* the tower's ladder goes to the side it is dragged to */
      const e = elById(h.id); if (!e) return; const H = towerHull(e), p = [o.x + dx, o.y + dy]; let b = null;
      for (let i = 0; i < H.length; i++) { const a = H[i], c = H[(i + 1) % H.length], ex = c[0] - a[0], ey = c[1] - a[1], t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1), dd = Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t); if (!b || dd < b.d) b = { d: dd, i, t }; }
      e.lad = b.i; e.ladT = r2(clamp(b.t, 0.12, 0.88)); dragNote = 'Tower ladder on side ' + (b.i + 1); return;
    }
  }
  if (h.k === 'porth') { const e = elById(h.id); if (e) sitePort(e, h.i, [o.x + dx, o.y + dy]); return; }
  if (h.k === 'doorh') { const e = elById(h.id); if (e) siteDoor(e, h.i, [o.x + dx, o.y + dy]); return; }
  if (h.k === 'stairh') { const e = elById(h.id); if (e) padStair(e, h.i, [o.x + dx, o.y + dy]); return; }
  if (h.k === 'pipeh') { const e = elById(h.id); if (e) { const ax = o.x + dx - e.x, ay = o.y + dy - e.y; if (Math.hypot(ax, ay) > 0.05) { e.ps = (Math.round(Math.atan2(ay, ax) / D2R / 15) * 15 % 360 + 360) % 360; needFit.iso = needFit.sheets = true; dragNote = pedOf(e) ? 'Pedestal box on this side of the pole' : 'G.I. riser pipe on this side of the pole'; } } return; }
  if (h.k === 'ach') { const e = elById(h.id); if (e) siteAc(e, h.i, [o.x + dx, o.y + dy]); return; }
  if (h.k === 'rdoor') { const g = S.gates[h.i]; if (g) { const k = slideDoor(g, S.site.L, S.site.W, [o.x + dx, o.y + dy]); dragNote = 'Door on the ' + WALLN[k.side] + ' wall, ' + f2(g.off) + ' m from its ' + (k.side === 'S' || k.side === 'N' ? 'left' : 'bottom') + ' end'; } return; }
  if (h.k === 'gate') { const q = S.gates[h.i]; if (q) { const k = slideDoor(q, S.site.L, S.site.W, [o.x + dx, o.y + dy]); q.off = snap(q.off); dragNote = (num(q.w, 0) > 1.6 ? 'Gate' : 'Door') + ' on the ' + SIDEW[k.side] + ' side, ' + f1(q.off) + ' m from the ' + (k.side === 'S' || k.side === 'N' ? 'left' : 'bottom') + ' corner'; } return; }
  if (h.k === 'el') { const e = elById(h.id); if (e) { const sn = relSnap(e, [o.x + dx, o.y + dy]); dragNote = sn ? sn.note : ''; e.x = sn ? sn.p[0] : snap(o.x + dx); e.y = sn ? sn.p[1] : snap(o.y + dy); if (e.t === 'ac' && S.room) { const k = toWall(e); dragNote = 'Aircon unit on the ' + { S: 'bottom', N: 'top', W: 'left', E: 'right' }[k.side] + ' wall, outside it'; }
      if (e.t === 'port' && S.room) { const k = toWall(e), mk = (roomCtx ? roomCtx.marks : []).filter(q => q.side === k.side).map(q => ({ q, d: Math.hypot(q.x - e.x, q.y - e.y) })).sort((a, b) => a.d - b.d)[0]; dragNote = 'Porthole on the ' + { S: 'bottom', N: 'top', W: 'left', E: 'right' }[k.side] + ' wall'; if (mk && mk.d < 0.4) { e.x = r2(mk.q.x); e.y = r2(mk.q.y); dragNote = 'Porthole in line with the ' + (mk.q.kind === 'ladder' ? 'cable ladder' : 'cable') + ' outside · it arrives ' + f1(mk.q.z) + ' m above the floor'; } } for (const r of o.r) { r.q.x = r2(r.x + e.x - o.x); r.q.y = r2(r.y + e.y - o.y); } for (const p of o.on || []) { p.x = e.x; p.y = e.y; } } }
  else if (h.k === 'pt') { const R = RTc(h.c)[h.f].pts, p = R[h.i]; if (p) { const q = movePt([o.x + dx, o.y + dy], [R[h.i - 1], R[h.i + 1]].map(t => t && [t.x, t.y]), h.f); p.x = q[0]; p.y = q[1]; } }
  else if (h.k === 'run') { const l = runById(h.id); if (l) l.pts = o.map(q => [snap(q[0] + dx), snap(q[1] + dy)]); }
  else if (h.k === 'rpt') { const l = runById(h.id); if (l && l.pts[h.i]) { const q = movePt([o[0] + dx, o[1] + dy], [l.pts[h.i - 1], l.pts[h.i + 1]], null, l.kind === 'ladder'); l.pts[h.i] = S.room && l.kind === 'part' ? onRoomWall(q) : isWallLad(l) ? wallPt(wallSegs(S), q) || q : q; } }
  else if (h.k === 'photo') { const p = phById(h.id); if (p) { p.x = snap(o.x + dx); p.y = snap(o.y + dy); if (o.ct && p.ct) { p.ct.tx = p.x; p.ct.ty = p.y; }      /* (19:25) an arrow that ends on the number goes with it; on the isometric its picture stays where it is */
      if (o.ci && p.ci) { p.ci.tx = p.x; p.ci.ty = p.y; if (isoSc) { const a = isoSc.P([o.x, o.y, 0]), b = isoSc.P([p.x, p.y, 0]); p.ci.ox = r2(o.ci.ox + a[0] - b[0]); p.ci.oy = r2(o.ci.oy + a[1] - b[1]); } } } }
  else if (h.k === 'pdir') { const p = phById(h.id); if (p) p.dir = Math.round((Math.atan2(g.m0[0] + dx - p.x, g.m0[1] + dy - p.y) / D2R % 360 + 360) % 360); }
}
function pick(h, switchTab) {
  if (h && (h.k === 'aerh' || h.k === 'gland' || h.k === 'glandT' || h.k === 'hole' || h.k === 'cpt' || h.k === 'crise')) return;
  if (!h) sel = null; else if (focus && h.k === 'el' && h.id === focus) sel = null; else if (h.k === 'lab' || h.k === 'labt') sel = { k: 'lab', key: h.key }; else if (h.k === 'rpt' || h.k === 'runh') sel = { k: 'run', id: h.id }; else if (h.k === 'elh' || h.k === 'ladh' || h.k === 'porth' || h.k === 'doorh' || h.k === 'ach' || h.k === 'stairh' || h.k === 'pipeh') sel = { k: 'el', id: h.id }; else if (h.k === 'pdir') sel = { k: 'photo', id: h.id }; else if (h.k === 'pict') sel = { k: 'pic', id: h.id, v: h.v }; else if (h.k === 'rdoor') sel = null; else sel = h;
  if (switchTab && sel && sel.k !== 'lab') { tab = sel.k === 'pt' ? 'route' : sel.k === 'photo' || sel.k === 'pic' ? 'photos' : 'els'; }
  if (sel && sel.k === 'pt' && (sel.c || 0) !== cabN) { cabN = sel.c || 0; penReset(); }      /* (14 Nov) a point of another cable: that cable is the one worked on */
}
function tap(g) {
  const m = g.m0;
  if (mode === 'place' && placeT) { placeAt(placeT, [snap(m[0]), snap(m[1])]); return; }      /* beta 4.2: an item of the tray is set down where the plan is tapped */
  if (mode === 'route') { if (pen && !S.room) { penAdd([snapPt(m)]); return; } push(); addPt(snapPt(m)); if (snapSay) say(snapSay); refresh(true); return; }
  if (mode === 'run') { const q = snapPt(m); draft.push(q); refresh(true); return; }
  if (mode === 'photo') {                                /* (beta 4.2: the tap also puts the picture beside both drawings, its arrow on the tap; then the next photo that waits) */
    const p = phById(placing); if (p) { push(); const first = !p.placed; p.x = snap(m[0]); p.y = snap(m[1]); p.placed = true; if (first && !S.room) { if (!p.ct) picPut(p, 't'); if (!p.ci) picPut(p, 'i'); } else { if (p.ct) { p.ct.tx = p.x; p.ct.ty = p.y; } if (p.ci) { p.ci.tx = p.x; p.ci.ty = p.y; } } sel = { k: 'photo', id: p.id }; needFit.sheets = true; }
    const nx = S.room ? null : S.photos.find(q => !q.placed && !q.ct && !q.ci); if (nx) { placing = nx.id; say('Photo ' + (S.photos.indexOf(p) + 1) + ' is on the plan. Now photo ' + (S.photos.indexOf(nx) + 1) + '.'); } else { mode = 'select'; placing = null; }
    refresh(true); return; }
  if (g.add) { addNew(g.add); return; }
  /* a name written on its item: the first tap picks the item, a second tap on the name picks the label */
  if (g.sh && g.n === 'top' && !focus && !VIEW && g.hit && (g.hit.k === 'el' || g.hit.k === 'run')) { const k = g.hit.k + ':' + g.hit.id, L = cefPicks(), out = L.includes(k) ? L.filter(q => q !== k) : L.concat(k); cmdSel(out); say(out.length ? many(out.length, 'item', 'items') + ' picked (Shift + a click adds or takes away one)' : 'Nothing picked'); drawChrome(); return; }      /* (stage 32, item 91) */
  CMDSEL = [];
  const had = !!sel, lb = g.lab && (!g.hit || sameHit(sel, g.hit) || g.hit.k === 'lab' || g.hit.seg) ? { k: 'lab', key: g.lab.key } : null; pick(lb || g.hit, true);      /* (stage 35, item 118) a name beside a cable (its length, its name) over the cable's line: a tap picks the name (the line is picked off it; a point of the cable still wins) */
  if (!lb && !g.hit && g.n === 'top' && !S.room && !focus && !VIEW) { const L = S.site.L, W = S.site.W, ins = m[0] >= 0 && m[0] <= L && m[1] >= 0 && m[1] <= W, dd = ins ? Math.min(m[0], L - m[0], m[1], W - m[1]) : Math.hypot(Math.max(-m[0], 0, m[0] - L), Math.max(-m[1], 0, m[1] - W)); if (dd < Math.max(12 * g.u, 0.25)) { openTab = 'site'; say('Site details'); } }      /* (19:25) the edge of the lot is the site */
  refresh(true); if (sel && (sel.k === 'el' || sel.k === 'run' || sel.k === 'lab') && !had) panel.scrollTop = 0;
}
function zoomAt(n, f, cx, cy) { const v = VB[n]; if (!v) return; const nw = clamp(v.w * f, small() ? 0.2 : 0.8, 6000), k = nw / v.w; if (cx == null) { cx = v.x + v.w / 2; cy = v.y + v.h / 2; } v.x = cx - (cx - v.x) * k; v.y = cy - (cy - v.y) * k; v.w = nw; v.h *= k; applyVB(n); if (n === 'top') drawOverlay(); if (n === 'iso') drawIsoOverlay(); relabel(); }
function bindView(n) {
  const svg = SVG[n], P = new Map(); let g = null;
  svg.addEventListener('pointerdown', e => {
    if (e.button > 2) return; if (e.button >= 1) e.preventDefault(); active = n;      /* (beta 4.2: the right button moves the view, and a right-click undoes while drawing) */ if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    try { svg.setPointerCapture(e.pointerId); } catch (_) { }
    if (e.isPrimary && P.size && !P.has(e.pointerId)) { P.clear(); if (g && g.k === 'pinch') g = null; }      /* (beta 7.41, item 112) a finger or pen whose lifting was never heard: forgotten, so this press is a tap and not the second finger of a pinch */
    P.set(e.pointerId, [e.clientX, e.clientY]); dragNote = '';
    if (P.size === 2) { const a = [...P.values()]; if (live) { live = null; drawOverlay(); } if (g && g.lp) { clearTimeout(g.lp); g.lp = 0; } if (g && g.box) { g.box.dead = true; boxNow = null; if (window.GeBox) window.GeBox.hide(document); } g = { k: 'pinch', d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), mx: (a[0][0] + a[1][0]) / 2, my: (a[0][1] + a[1][1]) / 2 }; return; }
    if (P.size > 2) return;
    const s = toSvg(n, e.clientX, e.clientY), m = [s[0], -s[1]];
    const cw = n === 'top' && cmdWants();      /* (beta 7.22, command line) a command waiting: nothing is grabbed, a tap is its answer, a drag moves the view */
    g = { k: 'tap', n, id: e.pointerId, sx: e.clientX, sy: e.clientY, m0: m, u: unit(n), vb: Object.assign({}, VB[n]), hit: n === 'top' && mode === 'select' && e.button === 0 && !cw ? safeHit(() => hitTest(m)) : null, moved: false, nb: e.button, cw };
    if (n === 'top' && mode === 'select' && e.button === 0 && !cw) { const lb = safeHit(() => labAt(topLabs, m)); g.lab = lb; if (lb && sel && sel.k === 'lab' && sel.key === lb.key && !(g.hit && g.hit.k === 'labt')) g.hit = { k: 'lab', key: lb.key, v: 'p' }; }   /* a picked label is dragged by its text */
    if (n === 'iso' && mode === 'select' && e.button === 0) {          /* a tap picks; only the item already picked (or a handle) can be dragged, so moving the view never moves a thing by accident */
      const h = safeHit(() => hitIso(m)), lb = safeHit(() => labAt(isoLabs, m)), hand = h && (h.k === 'elh' || h.k === 'runh' || h.k === 'aerh' || h.k === 'ladh' || h.k === 'gland' || h.k === 'cpt' || h.k === 'crise' || h.k === 'pict' || h.k === 'pic' || h.k === 'labt'); g.tapHit = h;
      if (lb && !hand && sel && sel.k === 'lab' && sel.key === lb.key) g.hit = g.tapHit = { k: 'lab', key: lb.key, v: 'i' + (isoSc ? isoSc.k : (S.iso | 0) & 3) };
      else if (h && (hand || (sel && sel.k === h.k && sel.id === h.id))) g.hit = h;
      else if (h && h.k === 'run' && sel && sel.k === 'el' && !focus) { const own = isoHits.find(q => q.k === 'el' && q.id === sel.id); if (own && inPoly(m, own.poly)) g.hit = { k: 'el', id: own.id }; }      /* beta 4.1 */
      const noTap = h && (h.k === 'elh' || h.k === 'ladh' || h.k === 'runh' || h.k === 'aerh' || h.k === 'gland' || h.k === 'cpt' || h.k === 'crise');      /* (stage 35, item 118) a handle a tap does nothing with (it picks what is picked already): a tap on a name over it picks the name; a drag still takes the handle */
      if (lb && (!hand || noTap) && (!h || sameHit(sel, h) || noTap)) g.tapHit = { k: 'lab', key: lb.key };
      g.sh = !!(e.shiftKey || e.ctrlKey || e.metaKey); if (!VIEW) isoBoxStart(g, e);      /* (beta 7.41, item 112) Shift + a click adds or takes away; a box, as on the top view */
    }
    if (n === 'sheets' && e.button === 0 && !VIEW) spStart(g, m);      /* (beta 7.41, item 114) a name or a text of a sheet: picked, then dragged */
    g.draw = n === 'top' && (mode === 'route' || mode === 'run') && e.button === 0 && !e.shiftKey; if (g.draw) g.stroke = [m];
    if (g.hit && g.hit.add) { g.add = g.hit; g.hit = null; }      /* (+ Gate, + Door: a tap adds it; a drag from it moves the view) */
    if (n === 'top' && e.button === 0 && !VIEW) boxStart(g, e, m);      /* (stage 32, item 91) a box, or all that is picked dragged together */
    if (VIEW) { g.hit = null; g.draw = false; } if (g.hit) g.orig = grab(g.hit);
  });
  svg.addEventListener('pointermove', e => {
    if (n === 'top' && e.pointerType === 'mouse') topIn = true;
    if (n === 'top' && e.pointerType === 'mouse') { const s = toSvg(n, e.clientX, e.clientY), c = f1(s[0]) + ' m from left · ' + f1(-s[1]) + ' m from bottom'; if (c !== cursor) { cursor = c; const el = $('#status .h'); if (el) el.textContent = c; } }
    if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (!g) return;
    if (g.k === 'pinch') { if (P.size < 2) return; const a = [...P.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2, u = unit(n), c = toSvg(n, mx, my); VB[n].x -= (mx - g.mx) * u; VB[n].y -= (my - g.my) * u; zoomAt(n, g.d / Math.max(d, 1), c[0] - (mx - g.mx) * u, c[1] - (my - g.my) * u); g.d = d; g.mx = mx; g.my = my; return; }
    if (e.pointerId !== g.id) return;
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (!g.moved) { if (Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 3 : 8)) return; g.moved = true; if (g.lp) { clearTimeout(g.lp); g.lp = 0; } if (g.box) { g.box.on = true; boxNow = g.box; } else if (g.grp) push(); else if (g.hit) { push(); pick(g.hit, false); } }
    if (g.box) { if (!g.box.dead) { g.box.x1 = e.clientX; g.box.y1 = e.clientY; window.GeBox.show(document, g.box.x0, g.box.y0, g.box.x1, g.box.y1); } return; }      /* (stage 32, item 91) */
    if (g.grp) { grpTo(g.grp, dx * g.u, -dy * g.u); schedule(); return; }
    if (g.shd) { spDragD = g.shd.d = [dx * g.u, -dy * g.u]; spOverlay(); return; }      /* (beta 7.41, item 114) the outline follows the finger */
    if (g.draw) { const q = toSvg(n, e.clientX, e.clientY), l = g.stroke[g.stroke.length - 1]; if (Math.hypot(q[0] - l[0], -q[1] - l[1]) > 2 * g.u) { g.stroke.push([q[0], -q[1]]); live = g.stroke; drawOverlay(); } }
    else if (g.hit && (g.hit.k === 'pic' || g.hit.k === 'pict')) { dragTo(g, dx * g.u, -dy * g.u); livePic = { id: g.hit.id, v: g.hit.v }; svg.classList.add('picdrag'); if (n === 'top') drawOverlay(); else drawIsoOverlay(); const el = $('#status .h'); if (el && dragNote) el.textContent = dragNote; }      /* (19:25) it follows the finger; the drawing is laid out when the finger lifts */
    else if (g.hit) { dragTo(g, dx * g.u, -dy * g.u); schedule(); }
    else if (VB[n]) { VB[n].x = g.vb.x - dx * g.u; VB[n].y = g.vb.y - dy * g.u; applyVB(n); }
  });
  const up = e => {
    if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (!g) return;
    if (g.k === 'pinch') { if (P.size < 2) g = null; return; }
    if (e.pointerId !== g.id) return; const gg = g; g = null; if (livePic) { livePic = null; svg.classList.remove('picdrag'); }
    if (gg.lp) { clearTimeout(gg.lp); gg.lp = 0; } gg.done = true; if (gg.pan) { svg.style.cursor = spaceNow ? 'grab' : ''; if (n === 'top') drawOverlay(); return; }      /* (stage 32) */
    if (gg.box) { if (boxNow === gg.box) boxNow = null; if (gg.box.on) { window.GeBox.hide(document); if (!gg.box.dead && e.type === 'pointerup') { gg.box.add = gg.box.add || e.shiftKey || e.ctrlKey || e.metaKey; if (n === 'iso') isoBoxEnd(gg.box); else boxEnd(gg.box); } else if (n === 'iso') drawIsoOverlay(); else drawOverlay(); return; } gg.hit = gg.box.hit; }      /* (stage 32, item 91) not dragged: a tap, as before */
    if (aimLab && !gg.moved && !gg.nb && e.type === 'pointerup' && labAim(n, gg.m0)) { spDragD = null; return; }      /* (beta 7.86) Point arrow: where it points */
    if (gg.shd) { const D = gg.shd; spDragD = null; if (gg.moved && e.type === 'pointerup') spDrop(D); else if (!gg.moved && e.type === 'pointerup') spPick(D.h); else spOverlay(); return; }      /* (beta 7.41, item 114) */
    if (n === 'sheets' && !gg.moved && e.type === 'pointerup' && !gg.nb && !VIEW) { spPick(gg.spHit || null); return; }
    if (gg.grp && gg.moved) { dragNote = ''; settle(null); refresh(true); return; }
    if (gg.nb) { if (gg.nb === 2 && !gg.moved && e.type === 'pointerup' && !gg.cw) undoDraw(); else if (n === 'top') drawOverlay(); return; }      /* beta 4.2 */
    if (gg.draw && gg.moved) { live = null; if (e.type === 'pointerup' && !finishStroke(gg.stroke)) tap(gg); else refresh(true); }
    else if (!gg.moved && e.type === 'pointerup') { if (n === 'top' && gg.cw && cmdWants()) { CMD.tap(gg.m0, e); return; } if (n === 'top') tap(gg); else if (n === 'iso' && mode === 'select') { if (focusTap(gg)) return; if (isoShift(gg)) return; const had = !!sel; CMDSEL = []; pick(gg.tapHit || null, !focus); refresh(true); if (sel && !had) panel.scrollTop = 0; } }
    else if (gg.moved && gg.hit) { dragNote = ''; if (gg.hit.k === 'el') settle(elById(gg.hit.id)); pick(gg.hit, !focus); refresh(true); }
    else if (n === 'top') drawOverlay();
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('lostpointercapture', e => { const id = e.pointerId; setTimeout(() => { if (P.has(id)) up({ type: 'lostpointercapture', pointerId: id, shiftKey: false, ctrlKey: false, metaKey: false }); }, 150); });      /* (beta 7.41, item 112) the pointer taken away without its lifting being heard: let go, so the next tap is not taken for a second finger */
  svg.addEventListener('contextmenu', e => e.preventDefault());
  svg.addEventListener('pointerleave', () => { if (n === 'top') topIn = false; if (n === 'iso') isoIn = false; if (cursor) { cursor = ''; drawChrome(); } });
  if (n === 'top') svg.addEventListener('pointerenter', () => { topIn = true; }); if (n === 'iso') svg.addEventListener('pointerenter', () => { isoIn = true; });
  /* (beta 7.80) a notch glides in, a trackpad goes with the fingers, one drawing a frame; always about the pointer */
  const glide = window.GeZoom ? window.GeZoom.glide({ step: (dz, x, y) => { const c = toSvg(n, x, y); zoomAt(n, 2 ** -dz, c[0], c[1]); } }) : null;
  svg.addEventListener('wheel', e => { e.preventDefault(); if (glide) glide.by(window.GeZoom.stepOf(e, 0.23), e.clientX, e.clientY, Math.abs(e.deltaY) < 50); }, { passive: false });
}

/* ---------- start ---------- */
{ const st = document.createElement('style'); st.textContent = layerCSS(); document.body.appendChild(st); }
view = window.matchMedia('(min-width: 1100px)').matches ? 'both' : 'top';

setRoot(norm(blank()));          /* until the plan comes from the app */
for (const n of ['top', 'iso', 'sheets']) bindView(n);
for (const n of ['top', 'iso', 'sheets']) txtDbl(n, SVG[n]);      /* (stage 37, item 138) */
panel.addEventListener('input', e => { const t = e.target, k = t.dataset && t.dataset.k; if (!k || t.type === 'file') return; if (applyField(k, t)) { drawViews(); drawChrome(); save(); } });
panel.addEventListener('change', e => { const t = e.target, k = t.dataset && t.dataset.k; if (k === 'open') { openSketch(t.files[0]); t.value = ''; return; } if (k === 'hlpick') { if (!VIEW) hlSet(t.value); return; } setTimeout(() => refresh(true), 0); });
panel.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) action(b.dataset.a, b); });
holdRepeat(panel, '.stp .sb[data-sd]', stepField, () => refresh(true));      /* (14 Nov 16:05) the - and + of the numbers */
$('#modebar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) action(b.dataset.a, b); });
$('#status').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) action(b.dataset.a, b); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; msg = tab === 'export' ? msg : null; refresh(true); panel.scrollTop = 0; });
$('#segView').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
$('#bUndo').addEventListener('click', undo);
$('#guide').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) action(b.dataset.a, b); });
$('#bDone').addEventListener('click', () => { saveNow(); if (HOST && HOST.close) HOST.close(); });
/* (beta 7.69, navigation 3) The header: where the back button goes (the app knows what the plan was opened from) and the task's three plans with their dots
   (HOST.nav; a CEF-Plan task has no tabs), read again after a save. A tab, or a riser closure's Open in splicing: the plan is saved, the app closes the page
   and opens the other one over the same screen; it comes back where it was (placeOf: the view and what is picked, given back in A.at). */
let NAV = null; const placeOf = () => ({ view, sel: sel && ['el', 'run', 'lab'].includes(sel.k) && !inId && !focus ? sel : null });
function navShow() { const T = $('#planTabs'); if (!NAV) return; T.hidden = !NAV.tabs || !!(inId || focus); document.querySelector('.bar').classList.toggle('nav', !T.hidden); }
function drawNav(n) {
  if (!n) return; NAV = n; const d = $('#bDone'), l = String((n.from || {}).label || 'Back'), say = l === 'Back' ? 'Back' : n.from.k === 'split' ? 'Close this view' : 'Back to ' + (/^(splice|drawing|map|editor)$/.test(n.from.k) ? 'the ' : '') + (n.from.k === 'splice' ? 'splicing' : l);
  d.querySelector('.lbl').textContent = l; d.setAttribute('aria-label', say); d.title = say + ' (the plan is saved as you work)'; var sp = document.getElementById('planSplit'); if (n.split && !sp) { sp = document.createElement('button'); sp.type = 'button'; sp.id = 'planSplit'; sp.className = 'psplit'; sp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM12 5v14"/></svg>'; sp.setAttribute('aria-label', 'Side by side: this page with the map, the Drawing or the other plan'); sp.title = 'Side by side: this page with the map, the Drawing or the other plan'; sp.addEventListener('click', function () { HOST.split(); }); var pt = document.getElementById('planTabs'); pt.parentNode.insertBefore(sp, pt.nextSibling); } if (sp) { sp.hidden = !n.split; sp.style.display = n.split ? '' : 'none'; sp.setAttribute('aria-pressed', String(n.split === 'on')); } /* (beta 7.82) */
  $('#planTabs').innerHTML = (n.tabs || []).map(t => { const w = t.label + (t.say ? ': ' + t.say : ''); return '<button type="button" role="tab" data-ptab="' + esc(t.t) + '" aria-selected="' + (t.t === n.cur) + '" aria-label="' + esc(w) + '" title="' + esc(w) + '"><span>' + esc(t.label) + '</span>' + (t.t === 'plan' ? '' : '<i class="pdot' + (t.st ? ' ' + t.st : '') + '"></i>') + '</button>'; }).join('');
  navShow();
}
function navRead() { if (!HOST || typeof HOST.nav !== 'function') return; try { drawNav(HOST.nav(drawNav)); } catch (e) { /* the app is gone */ } }
$('#planTabs').addEventListener('click', e => { const b = e.target.closest('[data-ptab]'); if (!b || !NAV || b.dataset.ptab === NAV.cur || !HOST.goTab) return; saveNow(); HOST.goTab(b.dataset.ptab, placeOf()); });
/** The riser closure's way to the splicing: a closure drawn on the plan (el), or the one the app adds on its riser pole. '' : not on this plan's splicing (a CEF-Plan task). */
function toSplice(pole, el) { return NAV && NAV.tabs && HOST.toSplice && !S.room && (pole || el) ? '<div class="btns"><button class="b s" data-a="to-splice" data-pole="' + esc(pole || '') + '" data-el="' + esc(el || '') + '" title="This closure in the splicing details (the plan is saved, back comes here)">Open in splicing \u203a</button></div>' : ''; }
const joinPole = key => { const j = routeGeom(S).joins.find(q => q.auto && q.pole && 'clo' + (q.ck || '') === key); return j ? j.pole.id : ''; };
$('#bBack').addEventListener('click', goBack);
$('#bTurn').addEventListener('click', () => { if (focus) { focusTurn = focusTurn ? 0 : 1; needFit.iso = true; refresh(false); return; } push(); S.iso = ((S.iso | 0) + 1) % 4; needFit.iso = needFit.sheets = true; if (VIEW) SNAP = JSON.stringify(ROOT); refresh(false); });
$('#bIn').addEventListener('click', () => zoomAt(view === 'both' ? active : view, 1 / 1.3));
$('#bOut').addEventListener('click', () => zoomAt(view === 'both' ? active : view, 1.3));
$('#bFit').addEventListener('click', () => { needFit.top = needFit.iso = needFit.sheets = true; drawViews(); });
{ const b = $('#bHid'); if (b) { b.addEventListener('click', e => { const open = !hidOpen; if (open && mode !== 'select' && !VIEW) toolSel(); palOpen = expOpen = txtOpen = false; hidOpen = open; drawStrip(); if (open && e.detail === 0) hidFocus(); });
  b.addEventListener('animationend', () => b.classList.remove('pulse')); } }      /* (15 Nov) the card of what is hidden; it only lists, so it opens on a view-only plan too. Opened with the keyboard, the keys go to its first row. The pulse plays once, not again each time the button comes back. */
/* beta 4.1: the arrow keys move the picked item on the plan: one step of the grid (0.1 m) a press, a small step (0.01 m) with Shift */
function nudge(dx, dy) {
  if (VIEW || !sel || selHid()) return false; const mv = o => { o.x = r2(num(o.x, 0) + dx); o.y = r2(num(o.y, 0) + dy); };
  if (sel.k === 'el') { const e = elById(sel.id); if (!e || rackHost(S, e)) return false; push('nudge'); const R = riders(e), on = []; if (SNAPS.includes(e.t)) for (const RR of cables(S)) for (const f of ['ae', 'ug']) for (const p of RR[f].pts) if (Math.hypot(p.x - e.x, p.y - e.y) < 0.06) on.push(p); mv(e); R.forEach(mv); on.forEach(mv); if (S.room && (e.t === 'ac' || e.t === 'port')) toWall(e); dragNote = tyOf(e).n + ': ' + f2(e.x) + ' m from the left, ' + f2(e.y) + ' m from the bottom'; }
  else if (sel.k === 'run') { const l = runById(sel.id); if (!l) return false; push('nudge'); l.pts = l.pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]); dragNote = RUNS[l.kind].n + ' moved'; }
  else if (sel.k === 'pt') { const p = RTc(sel.c)[sel.f].pts[sel.i]; if (!p) return false; push('nudge'); mv(p); dragNote = 'Point moved'; }
  else if (sel.k === 'photo') { const p = phById(sel.id); if (!p || !p.placed) return false; push('nudge'); mv(p); dragNote = 'Photo point moved'; }
  else if (sel.k === 'gate') { const q = S.gates[sel.i]; if (!q) return false; push('nudge'); const hz = q.side === 'S' || q.side === 'N', len = hz ? S.site.L : S.site.W; q.off = r2(clamp(num(q.off, 0) + (hz ? dx : dy), 0, Math.max(0, len - num(q.w, 0)))); dragNote = (num(q.w, 0) > 1.6 ? 'Gate ' : 'Door ') + f2(q.off) + ' m from the ' + (hz ? 'left' : 'bottom') + ' corner'; }
  else if (typeof nudgeMore === 'function' && nudgeMore(dx, dy)) { /* a photo on the plan (below) */ }
  else return false;
  refresh(false, true); return true;
}
window.addEventListener('keydown', e => {
  if (window.GeTxt && window.GeTxt.isOpen(document)) return;      /* (stage 37, item 138) Edit text open: its own keys only */
  if (MP) { if (e.key === 'Escape') { e.preventDefault(); mapPlaceClose(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); MP.b = ((MP.b + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.1 : 1)) % 360 + 360) % 360; mpPivot(); mpDraw(); } return; }      /* beta 4.2: the site on the map */
  if (VIEW && e.key !== 'Escape') return;
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); }
  else if ((e.ctrlKey || e.metaKey) && !typing && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); }      /* (beta 7.22, command line) Redo: Ctrl + Y, Ctrl + Shift + Z */
  else if (e.key === 'Escape') { if (hidOpen) { const back = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#tbpop')); hidOpen = false; drawStrip(); if (back) $('#bHid').focus(); return; } if (mode !== 'select') { mode = 'select'; draft = []; live = null; placing = null; } else if (sel || CMDSEL.length || !boxOn) { sel = null; CMDSEL = []; } else { boxSet(false); return; } refresh(true); }      /* (stage 32, item 91: what is picked together let go; with nothing picked, Box off) */
  else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && sel) { e.preventDefault(); delPicks(); }
  else if (/^Arrow(Left|Right|Up|Down)$/.test(e.key) && !typing && sel && !e.ctrlKey && !e.metaKey && !e.altKey) { const st = e.shiftKey ? 0.01 : 0.1; if (nudgePicks(e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? st : e.key === 'ArrowDown' ? -st : 0)) e.preventDefault(); }
});
/* ---------- (14 Nov, MarkT: "the user is having a hard time drawing on the phone: overcrowded, and the drawing grid is getting smaller") ----------
   On a screen up to 900 px wide the drawing takes the screen. The form is a sheet over the drawing: 'peek' (its first line shows), 'half', 'full'. The
   row of tools goes to the foot, the views to the top bar, Fit and Turn onto the drawing, the lengths into the handle line of the sheet. The size of the
   drawing does not change while you work, so the grid never shrinks or jumps when a form opens. */
var sheet = 'peek', sheetCk = null, selPref = 'peek', shHold = 0, shMoved = false, shX = 0, shY = 0, shDown = null;      /* (var: setRoot, above, starts every plan with sheetCk = null) */
const SH_DRAW = ['route', 'run', 'place', 'photo'];
const shHome = () => !focus && !ctxWant() && !(sel && (sel.k === 'lab' || sel.k === 'stx'));      /* the short menu: its row of buttons is the sheet's first line */
function sheetCtx() { if (focus) return 'focus:' + focus; const w = ctxWant(); return (w === 'sel' ? 'sel:' + sel.k + ':' + (sel.id != null ? sel.id : sel.i != null ? sel.i : '') : (w || (sel && sel.k === 'lab' ? 'lab:' + sel.key : sel && sel.k === 'stx' ? 'stx:' + sel.id : 'home'))) + '|' + mode; }
function sheetSet(s, user) {
  const dk = document.querySelector('.desk'); if (!dk) return;
  if (s !== 'peek' && shHome()) s = 'peek';
  sheet = s; dk.dataset.sh = s; const h = $('#shd'); if (h) { h.setAttribute('aria-expanded', String(s !== 'peek')); h.setAttribute('aria-label', s === 'peek' ? 'Show the form' : 'Lower the form'); }
  if (user && ctxWant() === 'sel') selPref = s === 'full' ? 'half' : s;
  if (s === 'peek') panel.scrollTop = 0;
}
function tbFade() { const t = $('#tb'); if (t) t.classList.toggle('more', !t.hidden && t.scrollWidth - t.scrollLeft - t.clientWidth > 4); optFit(); }
function sheetSync() {
  const dk = document.querySelector('.desk'); if (!dk) return; if (!dk.dataset.sh) dk.dataset.sh = sheet; tbFade();
  if (wide() || shHold) return;      /* (a finger on the drawing: decided when it is lifted) */
  const ck = sheetCtx(); if (ck === sheetCk) return; const was = sheetCk; sheetCk = ck;
  if (was === null) { sheetSet('peek'); return; }      /* a plan just opened: the drawing first */
  if (shMoved && /^sel:/.test(ck)) return;      /* an item dragged: the sheet stays as it was */
  const w = ctxWant(), wasDraw = /\|(route|run|place|photo)$/.test(was);
  if (SH_DRAW.includes(mode)) sheetSet('peek');      /* a tool draws: the whole drawing */
  else if (focus) { if (!/^focus:/.test(was)) sheetSet('peek'); }
  else if (wasDraw) sheetSet('peek');      /* a tool just finished (an item set down shows its name line) */
  else if (w === 'sel') sheetSet(selPref);
  else if (w) sheetSet(sheet === 'full' ? 'full' : 'half');      /* a form asked for */
  else sheetSet('peek');
}
function shToggle() { if (wide() || shHome()) return; sheetSet(sheet === 'peek' ? 'half' : 'peek', true); }
const PH = { on: null };
function phoneDom() {
  const ph = !wide(); if (ph === PH.on) return; const first = PH.on === null; PH.on = ph;
  if (first) Object.assign(PH, { seg: $('#segView'), tools: document.querySelector('.tools'), turn: $('#bTurn'), fit: $('#bFit'), tb: $('#tb'), status: $('#status'), stage: document.querySelector('.stage'), views: $('#views'), bar: document.querySelector('.bar'), app: document.querySelector('.app'), shd: $('#shd'), fab: $('#fab'), hid: $('#bHid') });
  const bc = $('#bCmd'); if (bc) bc.innerHTML = ph ? '&gt;_' : '&gt;_ Command';      /* (beta 7.22, command line) Command: the round button on a phone, beside Turn on a computer */
  if (ph) { PH.bar.insertBefore(PH.seg, $('#who')); PH.fab.append.apply(PH.fab, [bc, PH.hid, $('#bTxt'), PH.turn, PH.fit].filter(Boolean)); PH.app.appendChild(PH.tb); PH.shd.insertBefore(PH.status, PH.shd.querySelector('.shc')); }      /* (15 Nov) the orange eye button: over Turn and Fit on a phone, left of Turn on a computer */
  else { PH.tools.insertBefore(PH.seg, PH.tools.firstChild); PH.tools.insertBefore(PH.turn, $('#bOut')); if (PH.hid) PH.tools.insertBefore(PH.hid, PH.turn); if (bc) PH.tools.insertBefore(bc, PH.hid || PH.turn); PH.tools.appendChild(PH.fit); PH.stage.insertBefore(PH.tb, PH.views); PH.stage.appendChild(PH.status); }
  document.body.classList.toggle('phone', ph);
  if (!first) { needFit.top = needFit.iso = needFit.sheets = true; sheetCk = null; }
}
{ const b = $('#bUndo'); if (b) b.innerHTML = ico('undo') + '<span>Undo</span>'; }
{ const t = $('#tb'); if (t) t.addEventListener('scroll', tbFade, { passive: true }); }
{ /* the handle of the sheet: a tap opens or lowers it; a drag sets it where the finger leaves it (lowered, half, to the top) */
  const h = $('#shd'), aside = document.querySelector('.panel'); let d = null;
  h.addEventListener('pointerdown', e => { if (wide() || shHome() || (e.target.closest && e.target.closest('button'))) return; const dk = document.querySelector('.desk'); d = { y: e.clientY, h0: aside.getBoundingClientRect().height, H: dk.getBoundingClientRect().height, id: e.pointerId, moved: false }; try { h.setPointerCapture(e.pointerId); } catch (x) { } });
  h.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y; if (!d.moved && Math.abs(dy) < 6) return; d.moved = true; aside.style.transition = 'none'; aside.style.height = clamp(d.h0 - dy, 60, d.H - 6) + 'px'; });
  const up = e => { if (!d || e.pointerId !== d.id) return; const g = d; d = null; aside.style.transition = ''; if (!g.moved) { aside.style.height = ''; shToggle(); return; } const f = (parseFloat(aside.style.height) || g.h0) / g.H; aside.style.height = ''; sheetSet(f < 0.3 ? 'peek' : f < 0.75 ? 'half' : 'full', true); };
  h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  h.addEventListener('click', e => { if (e.detail === 0 && !(e.target.closest && e.target.closest('button'))) shToggle(); });      /* (the keyboard: Enter or Space on the handle) */
  h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shToggle(); } });
}
{ /* a finger on the drawing: the sheet waits until it is lifted (an item dragged does not open its form); a tap on empty ground lowers the form */
  const v = $('#views');
  v.addEventListener('pointerdown', e => { if (wide() || (e.target.closest && e.target.closest('#tbpop, #tbopt, #modebar, #fab'))) return; shHold++; shX = e.clientX; shY = e.clientY; shMoved = false; shDown = { ck: sheetCtx(), svg: !!(e.target.closest && e.target.closest('svg')) }; }, true);
  window.addEventListener('pointermove', e => { if (shHold && !shMoved && Math.hypot(e.clientX - shX, e.clientY - shY) > 8) shMoved = true; }, true);
  const up = () => { if (!shHold) return; shHold = Math.max(0, shHold - 1); if (shHold) return; const dn = shDown; shDown = null;
    setTimeout(() => { const same = dn && dn.ck === sheetCtx(); sheetSync(); if (same && dn.svg && !shMoved && mode === 'select' && sheet !== 'peek' && !focus) sheetSet('peek'); shMoved = false; }, 0); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
/* a quick swipe on the drawing (a pan) or on the handle: the next tap on a tool is not lost. A browser on a phone takes a fast swipe as a fling, even where
   nothing scrolls, and eats the tap that comes while it runs (a tool tapped just after panning stayed off). The drawing and the handle never scroll, so
   their swipes are kept from the browser; the editor works with the pointer, which still has them. */
$('#views').addEventListener('touchmove', e => { if (e.cancelable && e.target.closest && e.target.closest('.view')) e.preventDefault(); }, { passive: false });
$('#shd').addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
/* another view picked (Sketch, Isometric, Sheets): the form goes down, to show it */
$('#segView').addEventListener('click', e => { if (!wide() && e.target.closest && e.target.closest('[data-v]')) sheetSet('peek', true); });
/* typing in the form: it opens to the top, so that the keyboard does not cover the field */
panel.addEventListener('focusin', e => { const t = e.target; if (wide() || sheet === 'full' || !t) return; if (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(checkbox|radio|file|range|button|submit|color)$/.test(t.type))) sheetSet('full', true); });
window.addEventListener('resize', () => { const was = PH.on; phoneDom(); if (view === 'both' && !wide()) setView('top'); else if (was !== PH.on) refresh(true); else { drawOverlay(); tbFade(); } });
window.addEventListener('load', () => { needFit.top = needFit.iso = true; drawViews(); });
phoneDom(); refresh(true);
/* Saving: the app's own save and share. A test build can put its own saver on this page (window.__cefSave). */
dl = { save: o => (typeof window.__cefSave === 'function' ? window.__cefSave(o) : HOST.deliver(o.filename, o.data, o.kind)) }; dlReady = true;
async function start() {
  const JOB = (() => { try { return new URLSearchParams(location.search).get('job') || ''; } catch (e) { return ''; } })();      /* beta 4.1: this page was opened out of sight, to make a plan's files for the Drawing export */
  let A = null; try { A = HOST ? await HOST.init(JOB) : null; } catch (e) { A = null; }
  if (!A) { $('#nohost').hidden = false; document.querySelector('.app').hidden = true; return; }
  APP = Object.assign(APP, A.app || {}); VIEW = APP.viewOnly || '';
  setAllowPct(APP.focPct);      /* 2.45.1 / beta 6.9: the app's span length allowance (Plan style › Cables) on the UG cable's length */
  setLoopM(APP.mloopLen);      /* beta 7.2 / 2.45.3: the app's loop at a closure on a pole (the As-Plan's pole loop, 15 m unless the admin set another) */
  if (!APP.sign || typeof APP.sign !== 'object') { let g = null; try { g = JSON.parse(localStorage.getItem('cef-sign') || 'null'); } catch (e) { g = null; } APP.sign = g && typeof g === 'object' ? g : {}; }      /* (22:24) the names on the sheet */
  if (!APP.dxf || typeof APP.dxf !== 'object') { let g = null; try { g = JSON.parse(localStorage.getItem('cef-dxf') || 'null'); } catch (e) { g = null; } APP.dxf = g && typeof g === 'object' ? g : {}; }      /* (14 Nov) the choices of the DXF */
  IMG = Object.assign({}, A.photos || {});
  let o = null; try { o = A.sketch ? JSON.parse(A.sketch) : null; } catch (e) { o = null; }
  setRoot(norm(o && o.site ? o : one1(blank()))); applyFixed(); await setLogos(A.logos || {}); stxOnce();
  hist = []; sel = null; mode = 'select'; openTab = A.tab && TABS[A.tab] ? A.tab : !(o && o.site) || !(ROOT.site.name || ROOT.site.id) ? 'site' : null; tab = tabSync = openTab || 'home'; SNAP = JSON.stringify(ROOT);      /* (19:25) a plan with no site name yet opens on the site form */ LAST = o && o.site ? SNAP : ''; READY = true;
  if (JOB && APP.job === JOB) { READY = false; try { HOST.jobDone(JOB, await planFiles()); } catch (e) { HOST.jobDone(JOB, { err: String((e && e.message) || e) }); } return; }
  document.body.classList.toggle('viewonly', !!VIEW);
  needFit.top = needFit.iso = needFit.sheets = true; navRead(); refresh(true);
  if (A.at && typeof A.at === 'object') { const q = A.at.sel, v = A.at.view; if (v && v !== view && ['top', 'iso', 'both', 'sheets'].includes(v)) setView(v);      /* (beta 7.69) back from the splicing: where it was */
    if (q && view !== 'sheets' && (q.k === 'lab' || (q.k === 'el' ? elById(q.id) : q.k === 'run' && runById(q.id)))) { pick(q, true); refresh(true); } }
}
/* ---------- (beta 7.22, command line) ----------
   The owner: "allow to use a commands by typing the command and appear the text on cursor+selectables list of function related to what was typed,. same as any
   cad does its work ... this is for the all plans includes Asplan, asbuilt and CEF." The command line of the Drawing (modules/cmd/cmdline.js) on this editor's top
   view, with the commands its tools have, each done as its own tools do it: COPY (CO: an element or a run copied to the second point, as Duplicate makes one; until
   Enter), MOVE (M: as the arrow keys move one, its riders and the cable's points on it with it), ROTATE (RO: its turn, as Turn; about a base point, its place too),
   ERASE (E: as Delete), HIDE / SHOW (the eye; SHOW alone: Show all), UNDO / REDO, ZOOM (Z: extents, window, selection, in, out), PAN (P), DIST (DI), ID, and the
   tools: ROUTE (the FOC), LADDER, CONDUIT, ENCASE, TRENCH, EXPORT. What a command works on is what is picked (a click while it asks "Select objects:" picks more:
   outlined in orange); each command one Undo step (the steps it made folded into one). REDO: what Undo took back, again (Ctrl + Y too). */
let CMD = null; var CMDSEL = [];      /* ((stage 32) var: the plan's outline asks what is picked (cefPicks) before this line has run) */
/** Redo: what Undo took back, made again (a new change drops it). */
function redo() { if (VIEW || !fut.length) return; hist.push(JSON.stringify(ROOT)); if (hist.length > 80) hist.shift(); ROOT = norm(JSON.parse(fut.pop())); relink(); joinSeen = null; sel = null; draft = []; live = null; placing = null; if (mode === 'photo') mode = 'select'; lastPush = { k: '', t: 0 }; refresh(true); }
const cmdWants = () => !!(CMD && CMD.wants());
/** A command's item: 'el:<id>' or 'run:<id>', and what it is. */
function cmdOf(k) { const i = String(k).indexOf(':'), t = String(k).slice(0, i), id = String(k).slice(i + 1); return { t, id, o: t === 'el' ? elById(id) : t === 'run' ? runById(id) : null }; }
/** What a click picks for a command: an element or a run (their handles count as them), else null. */
function cmdHit(m) { const h = hitTest(m); if (!h) return null; if (['el', 'elh', 'porth', 'doorh', 'ach', 'stairh', 'pipeh', 'glandT', 'ladh'].includes(h.k) && elById(h.id)) return 'el:' + h.id; if (['run', 'rpt', 'runh'].includes(h.k) && runById(h.id)) return 'run:' + h.id; return null; }
function cmdSel(ids) { CMDSEL = (ids || []).filter(k => !!cmdOf(k).o); const l = CMDSEL[CMDSEL.length - 1]; sel = l ? { k: cmdOf(l).t, id: cmdOf(l).id } : null; refresh(true); }
/* ---------- (stage 32, item 91, box selection) ----------
   The owner: "can you add on the command selecting via box? if clicked and drag from left to right creates a selection box that selects only objects
   completely inside the box, while dragging from right to left creates a selection box that selects anything inside or touched by the box. this will help the
   user move or copy portions as needed.. apply it to the asplan drawing, CEF and splicings."
   On the top view, in Select, a drag of the mouse from an empty place draws a box (modules/cmd/boxsel.js, the same as the Drawing's): from left to right a
   window (a solid blue outline: only what is wholly inside it), from right to left a crossing (a dashed green outline: what is inside it or touched by it).
   What it takes is picked together (the command line's CMDSEL, each outlined): a drag of any of them moves them all, Delete deletes them, the arrow keys move
   them, and MOVE, COPY, ROTATE and ERASE work on them; each one Undo step. Shift (or Ctrl) held: the box's items are added to what is picked and those already
   picked taken away; Shift + a click adds or takes away one. A finger still moves the view: the Box button of the strip (beside Select) makes a drag of one
   finger draw the box (until Box is pressed again, or Esc with nothing picked), and so does a finger held still a moment (BOX_LP ms) and then dragged; two
   fingers still move and zoom. With the mouse the view moves with the middle (or the right) button held, or Space held and the left button (the owner: "Panning
   moves to the wheel, the middle mouse button and Space + drag, as in CAD"); the wheel zooms. A box drawn while a command asks "Select objects:" answers it.
   What a box takes: the elements and the lines (ladders, conduits, trenches, ...) that are shown; an item in a rack goes with its rack, and what is hidden is
   not taken. What is picked is one unit for every command (ROTATE with no base point: about its own middle), each one Undo step.
   Copy (the owner: "copies must never land on top of other details. After Copy, the copies follow the pointer until a click or tap places them (base point,
   then place, as in CAD). Esc cancels. On touch, they appear in free room nearby, picked, ready to drag. This goes for the command line's COPY too"): the
   form's Copy runs the command line's COPY on what is picked (a mouse: base point, then the copies follow the pointer until a click; Esc cancels); a finger:
   the copies go at once into the free room beside it, picked. Wherever copies are put, those that would land on other details go to the nearest free room
   (GeBox.free), said so, and the copies are picked.
   Deleting (Delete, the strip's or the form's, ERASE) what other things depend on asks first (cefDeps): a pole's Dummy NAPs and the items in a rack go with it;
   what stands on a pad or in a cabin, and the FOC route's points on it, stay. */
var boxOn = false, boxNow = null, spaceNow = null, topIn = false, ptrLast = 'mouse', CMD_OPS = null;      /* (CMD_OPS: the command line's ops, for the form's Copy) */
const BOX_LP = 450;
window.addEventListener('pointerdown', e => { ptrLast = e.pointerType || 'mouse'; }, true);      /* (the form's Copy: a mouse's click or a finger's tap) */
/* Space held over the top view: the left button moves the view (spaceNow: { used }); let go without a drag, Space as it was (the command line's Enter, or the
   last command again). A field being typed in, a button and the editor's questions keep their Space. */
window.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return; const t = e.target;
  if (!spaceNow && (e.repeat || !(topIn || isoIn) || /^(INPUT|SELECT|TEXTAREA)$/.test((t && t.tagName) || '') || (t && t.isContentEditable) || document.getElementById('askb') || (t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab], #tbpop, .gecmd-sheet, .gecmd-bar')) || (CMD && CMD.state().text))) return;
  e.preventDefault(); e.stopPropagation(); if (!spaceNow) { spaceNow = { used: false }; SVG.top.style.cursor = SVG.iso.style.cursor = 'grab'; }
}, true);
window.addEventListener('keyup', e => { if (e.key !== ' ' || !spaceNow) return; const W = spaceNow; spaceNow = null; e.preventDefault(); SVG.top.style.cursor = SVG.iso.style.cursor = ''; if (W.used || !CMD) return; const st = CMD.state(); if (st.open || st.cmd) CMD.enter(); else if (st.last) CMD.run(st.last); }, true);
function many(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
/** What is picked together: the command line's items ('el:<id>', 'run:<id>') while the picked item is one of them, else the picked element or line alone. */
function cefPicks() { if (!CMDSEL) return []; return CMDSEL.length && sel && CMDSEL.includes(sel.k + ':' + sel.id) ? CMDSEL.filter(k => !!cmdOf(k).o) : sel && (sel.k === 'el' || sel.k === 'run') && cmdOf(sel.k + ':' + sel.id).o ? [sel.k + ':' + sel.id] : []; }
/** The items the box from p0 to p1 (metres on the plan, y up) takes: mode 'w' (a window) only what is wholly inside it, 'c' (a crossing) what it touches too. */
function cefInBox(p0, p1, md) {
  if (!window.GeBox || !S) return []; const sh = [];
  for (const e of S.els) { if (hidEl(S, e) || rackHost(S, e)) continue; sh.push({ id: 'el:' + e.id, pts: elPoly(e), closed: true }); }
  for (const l of S.runs) { if (l.hid || !Array.isArray(l.pts) || !l.pts.length) continue; sh.push({ id: 'run:' + l.id, pts: l.pts.map(q => [q[0], q[1]]), closed: false }); }
  return window.GeBox.pick(sh, p0, p1, md === 'c' ? 'c' : 'w');
}
/** Box on or off (the strip's Box: a drag of one finger draws the box). */
function boxSet(v) { boxOn = !!v && !VIEW; if (boxOn && mode !== 'select') toolSel(); say(boxOn ? 'Box: drag on the plan. Left to right takes what is wholly inside, right to left what the box touches too' : 'Box off'); drawChrome(); }
/** At the press on the top view (g: the gesture): a box begins (g.box), or what is picked is dragged together (g.grp). */
function boxStart(g, e, m) {
  if (g.k !== 'tap') return;
  if (spaceNow && e.pointerType === 'mouse') { spaceNow.used = true; g.hit = null; g.add = null; g.lab = null; g.draw = false; g.pan = true; SVG.top.style.cursor = 'grabbing'; return; }      /* Space + the left button: the view moves */
  if (!window.GeBox || focus) return;
  const cs = g.cw && CMD ? CMD.state() : null, cmd = !!(cs && cs.kind === 'select'), mouse = e.pointerType === 'mouse';
  if (!cmd && (g.cw || mode !== 'select')) return;
  const L = cefPicks(), key = g.hit && (g.hit.k === 'el' || g.hit.k === 'run') ? g.hit.k + ':' + g.hit.id : null, mine = !!key && L.includes(key);
  const hand = !!g.hit && !key;      /* (a handle of the picked item, a photo, a gate, a point of the cable, a picked name: dragged as before) */
  const go = cmd ? (boxOn || (mouse && !cmdHit(m))) : boxOn ? !mine && !hand : mouse && !g.hit && !g.lab && !g.add;
  if (go) { g.box = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, add: !!(e.shiftKey || e.ctrlKey || e.metaKey), cmd, hit: g.hit, on: false, dead: false }; g.hit = null; return; }
  g.sh = !!(e.shiftKey || e.ctrlKey || e.metaKey);
  if (mine && L.length > 1) g.grp = grpGrab(L, g.hit);
  if (!mouse && !mine && !hand) { const x0 = e.clientX, y0 = e.clientY; g.lp = setTimeout(() => { g.lp = 0; if (g.moved || g.done || g.box) return; g.box = { x0, y0, x1: x0, y1: y0, add: false, cmd, hit: g.hit, on: false, dead: false, lp: true }; g.hit = null; g.grp = null; g.orig = null; try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { } }, BOX_LP); }      /* a finger held still, then a drag: a box */
}
/** The box let go: what it takes picked (or handed to the command that asks "Select objects:"). */
function boxEnd(B) {
  const md = window.GeBox.modeOf(B.x0, B.x1), a = toSvg('top', B.x0, B.y0), b = toSvg('top', B.x1, B.y1), ids = cefInBox([a[0], -a[1]], [b[0], -b[1]], md);
  if (B.cmd && CMD && CMD.boxSel && CMD.boxSel(ids, !!B.add)) { drawOverlay(); return; }
  const L = window.GeBox.merge(cefPicks(), ids, !!B.add); cmdSel(L);
  say(L.length ? many(L.length, 'item', 'items') + ' picked: drag one to move them all; Delete deletes them; Shift + a box adds or takes away' : md === 'c' ? 'Nothing in the box nor touched by it' : 'Nothing wholly inside the box: drag from right to left to take what it touches too'); drawChrome();
}
/* ---------- (beta 7.41, stage 34, item 112, CEF picking) ----------
   The owner (Beta 7.40): "CEF error: unable to select elements or labels on the isometric (check others as well). selecting elements and labels allow user to
   hide, delete or do some command on the that selection." The isometric now picks as the top view does (stage 32) and as the Drawing does: a click or a tap
   picks an element, a line or a name; Shift (or Ctrl) + a click adds or takes away one; a drag of the mouse from a place where nothing picked is (or the
   strip's Box, or a finger held still and then dragged) draws a box: left to right a window, right to left a crossing, on the isometric's own outlines of
   the items (modules/cmd/boxsel.js); the view moves with the wheel, the middle or right button, Space + the left button, and one finger. What is picked has
   the same options: the strip's Delete (what others depend on asked first; a name: asked, then left off the drawings, as the eye), the eye, its form, and
   the command line (MOVE, COPY, ROTATE, ERASE, HIDE ...), whose points are taken on the top view (shown beside it on a computer). A press is never lost
   to an old one: a finger whose lifting was not heard (Safari, a pen, a lost capture) is forgotten at the next press, and a pick that fails picks nothing
   rather than stopping the page. */
var isoIn = false, hitErrN = 0;      /* (var: the page's first drawing, above, runs before these lines) */
function safeHit(f) { try { return f(); } catch (x) { if (hitErrN++ < 3) try { console.warn('CEF pick:', x); } catch (_) { } return null; } }
/** Shift (or Ctrl) + a click on the isometric: the element or line added to what is picked, or taken away. */
function isoShift(g) {
  if (!g.sh || focus || VIEW) return false; const h = g.tapHit, k = h && (h.k === 'el' || h.k === 'elh' || h.k === 'ladh') ? 'el:' + h.id : h && (h.k === 'run' || h.k === 'runh') ? 'run:' + h.id : null;
  if (!k || !cmdOf(k).o) return false; const L = cefPicks(), out = L.includes(k) ? L.filter(q => q !== k) : L.concat(k); cmdSel(out);
  say(out.length ? many(out.length, 'item', 'items') + ' picked (Shift + a click adds or takes away one)' : 'Nothing picked'); drawChrome(); return true;
}
/** At a press on the isometric (in Select): Space + the mouse moves the view; a box begins (the mouse from a place where nothing picked is, the Box button, a finger held still). */
function isoBoxStart(g, e) {
  if (g.k !== 'tap') return; const mouse = e.pointerType === 'mouse';
  if (spaceNow && mouse) { spaceNow.used = true; g.hit = g.tapHit = null; g.pan = true; SVG.iso.style.cursor = 'grabbing'; return; }
  if (!window.GeBox || focus) return; const cs = cmdWants() ? CMD.state() : null, cmd = !!(cs && cs.kind === 'select'); if (cs && !cmd) return;
  if (boxOn ? !g.hit : mouse && !g.hit) { g.box = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, add: !!(e.shiftKey || e.ctrlKey || e.metaKey), cmd, hit: null, on: false, dead: false }; return; }
  if (!mouse && !g.hit) { const x0 = e.clientX, y0 = e.clientY; g.lp = setTimeout(() => { g.lp = 0; if (g.moved || g.done || g.box) return; g.box = { x0, y0, x1: x0, y1: y0, add: false, cmd, hit: null, on: false, dead: false, lp: true }; try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { } }, BOX_LP); }
}
/** The items a box on the isometric takes (p0, p1: its corners in the isometric's units): their outlines as drawn there; a window takes an item when all of it is inside. */
function isoInBox(p0, p1, md) {
  if (!window.GeBox) return []; const sh = [], key = [];
  for (const h of isoHits) { if (h.k === 'el' && h.poly) { const e = elById(h.id); if (!e || hidEl(S, e) || rackHost(S, e) || (focus && !h.item)) continue; sh.push({ id: sh.length, pts: h.poly, closed: true }); key.push('el:' + h.id); }
    else if (h.k === 'run' && h.line && h.line.length > 1 && runById(h.id) && !focus) { sh.push({ id: sh.length, pts: h.line, closed: false }); key.push('run:' + h.id); } }
  const got = new Set(window.GeBox.pick(sh, p0, p1, md === 'c' ? 'c' : 'w')), out = [];
  for (const k of new Set(key)) { const I = key.map((q, i) => (q === k ? i : -1)).filter(i => i >= 0); if (md === 'c' ? I.some(i => got.has(i)) : I.every(i => got.has(i))) out.push(k); }
  return out;
}
function isoBoxEnd(B) {
  const md = window.GeBox.modeOf(B.x0, B.x1), a = toSvg('iso', B.x0, B.y0), b = toSvg('iso', B.x1, B.y1), ids = isoInBox([a[0], -a[1]], [b[0], -b[1]], md);
  if (B.cmd && CMD && CMD.boxSel && CMD.boxSel(ids, !!B.add)) { drawIsoOverlay(); return; }
  const L = window.GeBox.merge(cefPicks(), ids, !!B.add); cmdSel(L);
  say(L.length ? many(L.length, 'item', 'items') + ' picked: Delete deletes them; MOVE, COPY, ROTATE on the command line; Shift + a box adds or takes away' : md === 'c' ? 'Nothing in the box nor touched by it' : 'Nothing wholly inside the box: drag from right to left to take what it touches too'); drawChrome();
}
/** Delete on a name: asked first, then it is left off the drawings and the sheets (as its eye; Hidden or Undo brings it back). */
function labDel(key) {
  if (VIEW || !key) return; const q = labInfo(key);
  askBox('Delete this name?', (q.name ? q.name + ': ' : '') + 'it is left off the drawings and the sheets. The orange eye (Hidden) or Undo brings it back.', [{ label: 'Delete', go: () => { push(); const r = S.lab[key] || (S.lab[key] = {}); r.off = 1; sel = null; needFit.sheets = true; say(hidSay('Name deleted.')); refresh(true); } }, { label: 'Cancel', go: () => { say('Not deleted'); drawChrome(); } }]);
}
/* ---------- (beta 7.41, stage 34, item 113, CEF text highlight) ----------
   The Drawing's highlight (beta 7.30) on the CEF's names and the texts of its sheets: Off, yellow first, the light colours, white, any colour (the browser's
   picker), the same look as the Drawing's palette and the splicing pages' colours. On a picked name (or the names of what is picked), in the bar over the
   drawing and in its form; on the Sheets, on a picked text too. One Undo step; kept in the plan (S.lab[key].hl, S.site.stx[id].hl); the PDF and the DXF print it. */
var HLS = [['#FFFF00', 'Yellow'], ['#FFF3A0', 'Light yellow'], ['#C8F7C5', 'Light green'], ['#CDE8FF', 'Light blue'], ['#FFD1E8', 'Pink'], ['#FFD8A8', 'Light orange'], ['#FFFFFF', 'White']];
var hlOpen = false;
function hlPal(cur) {
  return '<span class="hlpal" role="group" aria-label="Highlight"><button type="button" class="hloff" data-a="hl" data-v="0" title="Off" aria-label="Highlight: off" aria-pressed="' + !cur + '"></button>'
    + HLS.map(([h, nm]) => '<button type="button" data-a="hl" data-v="' + h + '" style="background:' + h + '" title="' + nm + '" aria-label="Highlight: ' + nm.toLowerCase() + '" aria-pressed="' + (cur === h) + '"></button>').join('')
    + '<label class="hlpick" title="Another colour"><input type="color" data-k="hlpick" value="' + esc((cur || '#FFFF00').toLowerCase()) + '" aria-label="Highlight: another colour"></label></span>';
}
/** The names the highlight goes on: a picked name; the names of the items picked (their own key); a picked text of a sheet ('stx'). */
function hlKeys() { if (!sel || VIEW) return null; if (sel.k === 'lab') return [sel.key]; if (sel.k === 'stx') return S.room ? null : ['stx']; const L = cefPicks(); return L.length ? L.map(k => cmdOf(k).id) : null; }
const hlNow = () => { const K = hlKeys(); return !K ? null : K[0] === 'stx' ? ((stxRec(sel.id) || {}).hl || null) : labHl(S, K[0]); };
function hlSet(v) {
  const K = hlKeys(); if (!K) return; const c = v && v !== '0' && HL_HEX.test(v) ? v.toUpperCase() : null;
  if (K[0] === 'stx') { push('hl:' + sel.id); const e = stxRec(sel.id, true); if (c) e.hl = c; else delete e.hl; stxTidy(sel.id); }
  else { push('hl:' + K.join(',')); for (const k of K) { const r = S.lab[k] || (S.lab[k] = {}); if (c) r.hl = c; else if (labKindHas(k, 'hl')) r.hl = ''; else { delete r.hl; if (!Object.keys(r).length) delete S.lab[k]; } } }      /* (stage 37, item 138: off over the highlight All like it gave its kind) */
  needFit.sheets = false; say(c ? 'Highlighted: a fill behind the text, over the drawing. The text keeps its colour.' : 'Highlight off.'); refresh(true);
}
function hlBtn() { const c = hlNow(); return '<button type="button" class="oeye hlb" data-a="hl-open" aria-expanded="' + hlOpen + '" title="Highlight: a fill behind the text">' + '<i class="hlsw' + (c ? '' : ' off') + '"' + (c ? ' style="background:' + c + '"' : '') + '></i><span>Highlight</span></button>' + (hlOpen ? hlPal(c) : ''); }
/* ---------- (beta 7.41, stage 34, item 114, CEF sheets) ----------
   The Sheets already zoom (the wheel, two fingers, + and −, Fit) and move (a drag, the right button). Now a tap on a name of the isometric or the top view, or
   on any other text of a sheet, picks it (outlined); dragged, it moves; its form (and the bar over the sheet) retypes it, sizes it, highlights it, hides it.
   How a sheet's change is kept: see sheetTexts (50_export.js). The sheets are laid out again when it is let go. */
var SHN = null, spDragD = null, SPGAP = 14;      /* SHN: the sheets as drawn last; SPGAP: the room between two sheets on the screen (mm) */
function spAt(m) { if (!SHN) return null; const i = Math.floor((SH.H - m[1]) / (SH.H + SPGAP)); if (i < 0 || i >= SHN.length) return null; const q = [m[0], m[1] + i * (SH.H + SPGAP)]; return q[0] < 0 || q[0] > SH.W || q[1] < 0 || q[1] > SH.H ? null : { i, q }; }
function spHit(m) {
  const A = spAt(m); if (!A) return null; const sh = SHN[A.i], ar = P => { const b = polyBox(P); return (b[2] - b[0]) * (b[3] - b[1]); }, pad = Math.max(0.3, 5 * unit('sheets')); let best = null, ba = 1e18;
  for (const b of sh.labs || []) if (inPoly(A.q, b.poly)) { const a = ar(b.poly); if (a < ba) { ba = a; best = { k: 'lab', key: b.key, i: A.i, b }; } }
  if (best) return best;
  for (const p of sh.prims) if (p.k === 'tx' && p.tid) { const P = txPoly(p, pad); if (inPoly(A.q, P)) { const a = ar(P); if (a < ba) { ba = a; best = { k: 'stx', id: p.tid, i: A.i }; } } }
  return best;
}
const spSame = h => !!(h && sel && (h.k === 'lab' ? sel.k === 'lab' && sel.key === h.key : sel.k === 'stx' && sel.id === h.id));
function spStart(g, m) { if (S.room || mode !== 'select' || spaceNow) return; const h = safeHit(() => spHit(m)); g.spHit = h; if (h && spSame(h)) g.shd = { h, d: [0, 0] }; }      /* only what is picked is dragged: a drag elsewhere moves the view */
function spPick(h) {
  CMDSEL = []; hlOpen = false; sel = h ? (h.k === 'lab' ? { k: 'lab', key: h.key, sp: h.i } : { k: 'stx', id: h.id, sp: h.i }) : null;
  if (h) say(h.k === 'lab' ? 'Name of the ' + (h.b.v === 'p' ? 'top view' : 'isometric') + ' picked: drag it to move it (on the plan too); its text, size and highlight are in its form' : 'Text of the sheet picked: drag it to move it; its text, size and highlight are in its form');
  syncTab(); drawChrome(); drawPanel(); spOverlay(); if (h) panel.scrollTop = 0;
}
function spOverlay() {
  const g = SVG.sheets.querySelector('#ovS'); if (!g) return; let o = ''; const D = spDragD || [0, 0];
  if (SHN && sel && view === 'sheets' && (sel.k === 'lab' || sel.k === 'stx')) SHN.forEach((sh, i) => { if (sel.sp != null && sel.sp !== i) return;
    const P = sel.k === 'lab' ? ((sh.labs || []).find(b => b.key === sel.key) || {}).poly : (q => q && txPoly(q, 0.4))(sh.prims.find(p => p.tid === sel.id));
    if (P) o += '<polygon class="ov-sel" points="' + P.map(p => r3(p[0] + D[0]) + ',' + r3(-(p[1] + D[1]) + i * (SH.H + SPGAP))).join(' ') + '"/>'; });
  g.innerHTML = o;
}
function spDrop(D) {
  const h = D.h, d = D.d; spDragD = null; if (Math.hypot(d[0], d[1]) < 0.05 || S.room) { spOverlay(); return; }
  if (h.k === 'lab') { const b = h.b; push(); const r = S.lab[h.key] || (S.lab[h.key] = {}); r[b.v] = [r2(b.off[0] + d[0] / b.s), r2(b.off[1] + d[1] / b.s)]; dragNote = ''; say('Name moved: on the plan too (the ' + (b.v === 'p' ? 'top view' : 'isometric') + '), measured from its item. Put it back in its form undoes it.'); }
  else { push(); const e = stxRec(h.id, true), d0 = Array.isArray(e.d) ? e.d : [0, 0]; e.d = [r2(+d0[0] + d[0]), r2(+d0[1] + d[1])]; say('Text moved on the sheet. Put it back in its form undoes it.'); }
  refresh(true);
}
/** (beta 7.57, CEF sheet texts) The edits of a plan's sheet texts kept under the ids of before beta 7.57 (by the text's words and which one of them it was on its
    sheet) changed once to today's (stxMigrate, stxMoved: 50_export.js), when the plan is opened: the sheets of the app's own frame are laid out as they were
    made on. An old id whose text no sheet writes any more did nothing before either, and goes. Saved with the plan's next change. */
function stxOnce() { try { const M = stxMigrate(appSketch(ROOT)); if (M) stxMoved(ROOT.site, M); } catch (e) { } }
/** The record of a text of a sheet (S.site.stx[id]); make: made when there is none. */
function stxRec(id, make) { const si = ROOT.site; if (!si.stx || typeof si.stx !== 'object' || Array.isArray(si.stx)) { if (!make) return null; si.stx = {}; } const e = si.stx[id]; if (e && typeof e === 'object') return e; return make ? (si.stx[id] = {}) : null; }
function stxTidy(id) { const si = ROOT.site, e = si.stx && si.stx[id]; if (e && !Object.keys(e).length) delete si.stx[id]; if (si.stx && !Object.keys(si.stx).length) delete si.stx; }
function stxKStep(d) {
  if (!sel || sel.k !== 'stx' || VIEW) return; const e0 = stxRec(sel.id) || {}, k0 = +e0.k > 0 ? +e0.k : 1; let k = 1;
  if (+d) { const L = LABK.filter(q => (+d > 0 ? q > k0 + 1e-9 : q < k0 - 1e-9)); k = L.length ? (+d > 0 ? L[0] : L[L.length - 1]) : k0; }
  push('stxk:' + sel.id); const e = stxRec(sel.id, true); if (k === 1) delete e.k; else e.k = k; stxTidy(sel.id); say(k === 1 ? 'This text at its own size.' : 'This text: ' + Math.round(k * 100) + '% of its size.'); refresh(true);
}
function stxKGroup() { const e = (sel && stxRec(sel.id)) || {}, k = +e.k > 0 ? +e.k : 1;
  return '<span class="og big" role="group" aria-label="Size of this text"><button type="button" data-a="stxk" data-d="-1" aria-label="Make this text smaller" title="Make this text smaller"' + (k <= LABK[0] ? ' disabled' : '') + '>A&minus;</button><button type="button" data-a="stxk" data-d="0" aria-label="This text at its own size" title="Its own size"' + (k === 1 ? ' aria-pressed="true"' : '') + '>' + Math.round(k * 100) + '%</button><button type="button" data-a="stxk" data-d="1" aria-label="Make this text larger" title="Make this text larger"' + (k >= LABK[LABK.length - 1] ? ' disabled' : '') + '>A+</button></span>'; }
function stxDel() {
  if (VIEW || !sel || sel.k !== 'stx') return; const id = sel.id;
  askBox('Delete this text?', 'It is left off this sheet (the PDF and the DXF too). Undo brings it back, or pick another text and Put it back is per text.', [{ label: 'Delete', go: () => { push(); stxRec(id, true).off = 1; sel = null; say('Text deleted from the sheet (Undo brings it back)'); refresh(true); } }, { label: 'Cancel', go: () => { say('Not deleted'); drawChrome(); } }]);
}
/** (beta 7.57, CEF sheet texts) the text picked on a sheet, and what its id says: its sheet and the app's own words for it (stxInfo: 50_export.js) */
function stxPicked() { const id = sel.id, sh = SHN && SHN[sel.sp != null ? sel.sp : 0], p = (sh && sh.prims.find(x => x.tid === id)) || null, I = stxInfo(id); return { id, p, pg: I.pg, orig: (p && p.t0) || I.orig }; }
function stxBox() {
  const { id, pg, orig } = stxPicked(), e = stxRec(id) || {};
  let h = '<div class="insp"><div class="insp-h"><b>Text on the sheet · ' + esc(pg) + '</b>' + (VIEW ? '' : '<button class="b s" data-a="txt-edit" title="Edit text: its words, font, bold, italic, underline, colour, highlight and shadow">' + ico('pen') + 'Edit text</button>') + '<button class="b s" data-a="stx-reset"' + (Object.keys(e).length ? '' : ' disabled') + '>Put it back</button><button class="b s" data-a="del">Delete</button></div>';
  h += '<div class="one">' + F('Text on the sheet (empty = as the app writes it)', 'stx.t', e.t || '', TXT + ' placeholder="' + esc(orig) + '"') + '</div>';
  h += '<div class="lsz"><span>Size of this text</span>' + stxKGroup() + '</div><div class="lsz"><span>Highlight</span>' + hlPal(e.hl || null) + '</div>';
  return h + '<p class="hint">Drag it on the sheet to move it. Kept with the plan for this sheet: the PDF and the DXF print it so (on a CEF template, its own text in that place; if the template has none, the export says so). The plan\'s own data (Site details, the items) stay as they are.</p></div>';
}
/* ---------- (stage 37, item 138, Edit text) ----------
   The owner: "can you allow text edit same as the asplan? ... includes highlighter and a shadow color shading", on the CEF plan and the splicing details.
   A name of the plan (on the top view, the isometric or a sheet) or a text of a sheet opens Edit text, the As-Plan's dialog (modules/cmd/txtedit.js, shared
   with the splicing details): a double-click (a double-tap) on it, or the pencil in its form and in the bar over the drawing. Its text (an item's name is the
   item's own and is written into the item; a cable's note into the cable; the other names' words are the plan's, S.lab[key].t), alignment, wrap width (mm on
   a sheet), line spacing, font, bold, italic, underline, size, colour, highlight (item 113's palette) and shadow. This one (S.lab[key]) or All like it
   (S.labF[kind]: every name of that kind on this plan; labKind). One Undo step; kept with the plan; the sheets, the PDF and the DXF print it (50_export.js). A
   text of a sheet (S.site.stx[id]): its text, font, bold, italic, underline, size, colour, highlight and shadow; this one only. */
const TXTF = { align: 'al', wrap: 'wr', spacing: 'sp', font: 'fnt', bold: 'b', italic: 'it', underline: 'u', size: 'k', color: 'c', hl: 'hl', sh: 'sh' };
const TXT_OFF = { al: '', wr: 0, sp: 1, fnt: '', it: false, u: false, k: 1, c: '', hl: '', sh: '' };
const labKindHas = (key, f) => { const K = S.labF && S.labF[labKind(S, key)]; return !!K && K[f] !== undefined; };
/** what "All like it" is, in words */
function txtKindW(key) {
  const k = labKind(S, key), e = elById(key), r = runById(key); if (k === 'len') return 'every measured length';
  const nm = e ? tyOf(e).n : r ? RUNS[r.kind].n : (labInfo(key) || {}).name || 'name'; return 'every ' + String(nm).replace(/ · cable \d+$/, '').toLowerCase() + '’s name';
}
/** the dialog's value of a stored field, and back */
const txtCol = c => { const q = window.GeTxt && window.GeTxt.COLS.find(x => x[2] && x[2].toUpperCase() === String(c || '').toUpperCase()); return q ? q[0] : 0; };
function txtStore(k, v) { if (k === 'align') return v === 'l' || v === 'c' || v === 'r' ? v : ''; if (k === 'wrap') return +v > 0 ? +v : 0; if (k === 'spacing' || k === 'size') return +v > 0 ? +v : 1; if (k === 'font') return v || '';
  if (k === 'bold' || k === 'italic' || k === 'underline') return !!v; if (k === 'color') { const q = window.GeTxt.COLS.find(x => x[0] === +v); return q && q[2] ? q[2].toUpperCase() : ''; } return v ? String(v).toUpperCase() : ''; }
const txtIsOff = (f, v, b0) => f === 'b' ? v === b0 : v === TXT_OFF[f];
function txtEdit() {
  if (VIEW || !window.GeTxt || !sel || (sel.k !== 'lab' && sel.k !== 'stx') || (sel.k === 'stx' && S.room)) return false;
  if (sel.k === 'stx') return stxEdit();
  const key = sel.key, q = labInfo(key) || {}, F = labFmt(S, key) || {}, e = elById(key), r = runById(key), nk = /^note(~.+)?$/.test(key), b0 = key === 'tid', K = labKind(S, key);
  const cur = q.fixed ? '' : String(q.cur || ''), def = String(q.def || ''), shown = (cur || def), lines0 = (key === 'tid' && !cur ? titleAuto(S) : shown.split('\n'));
  const v0 = { align: F.al || '', wrap: F.wr || 0, spacing: F.sp || 1, font: F.fnt || '', bold: F.b != null ? F.b : b0, italic: !!F.it, underline: !!F.u, size: labK(S, key), color: txtCol(F.c), hl: labHl(S, key) || '', sh: F.sh || '' };
  const rec = e ? 'the ' + tyOf(e).n.toLowerCase() + '’s name: changed, it is written into the item (empty: the usual name)' : r ? 'the name of the ' + RUNS[r.kind].n.toLowerCase() + ': changed, it is written into it (empty: the usual name)' : nk ? 'the cable’s note: changed, it is written into the cable' : key === 'tid' ? 'from Site details: changed, it is this label’s own (empty: from Site details again)' : 'the plan’s own words for it (empty: the usual words)';
  const sub = q.fixed ? 'A length the app measured: its text cannot be retyped. Its format is yours.' : 'As it goes on the plan (the top view, the isometric and the sheets). Its text is ' + rec + '.';
  const had = !!(S.lab[key] && Object.keys(S.lab[key]).some(f => f === 't' || f === 'k' || f === 'hl' || LFMT.includes(f)));
  window.GeTxt.open({ doc: document, title: 'Edit text · ' + (q.name || 'Name'), sub, lines: lines0, v: v0, upper: true, units: 'mm', wrapDef: 40, sizes: LABK, scope: txtKindW(key), ro: !!q.fixed,
    auto: had, after: () => drawChrome(),
    onAuto: () => { push(); const o = S.lab[key]; if (o) { for (const f of ['t', 'k', 'hl'].concat(LFMT)) delete o[f]; if (!Object.keys(o).length) delete S.lab[key]; } needFit.sheets = true; say('Back to the plan’s own words and look (an item’s name stays: it is the item’s).'); refresh(true); },
    onSave: (L, X) => {
      const t1 = L.join('\n').trim(), tCh = !q.fixed && t1.toUpperCase() !== lines0.join('\n').trim().toUpperCase(), set = X.set, fs = Object.keys(set).filter(k => TXTF[k]);
      if (!tCh && !fs.length && X.scope === 'one') { say('Nothing changed'); return; }
      push(); const one = L.map(x => x.trim()).filter(Boolean).join(' ');
      if (tCh) { if (e) e.name = one === def ? '' : one; else if (r) r.name = one === def ? '' : one; else if (nk) { const sfx = key.slice(4), kq = Math.max(0, cables(S).findIndex((c, i) => cableKey(S, i) === sfx)); RTc(kq).note = one; }
        else { const o = S.lab[key] || (S.lab[key] = {}); if (!t1 || t1 === def || (key === 'tid' && t1 === titleAuto(S).join('\n'))) delete o.t; else o.t = t1.slice(0, 400); } }
      const own = () => S.lab[key] || (S.lab[key] = {});
      if (X.scope === 'kind') {      /* All like it: the whole format of this one, its size and highlight, for every name of its kind; theirs of these fields go */
        const all = Object.assign({}, v0, set), KF = (S.labF = S.labF && typeof S.labF === 'object' ? S.labF : {})[K] || {};
        for (const k of Object.keys(TXTF)) { const f = TXTF[k], v = txtStore(k, all[k]); if (txtIsOff(f, v, b0)) delete KF[f]; else KF[f] = v; }
        S.labF[K] = KF; for (const k2 of Object.keys(S.lab)) if (labKind(S, k2) === K && S.lab[k2]) { for (const f of Object.values(TXTF)) delete S.lab[k2][f]; if (!Object.keys(S.lab[k2]).length) delete S.lab[k2]; }
        if (!Object.keys(KF).length) delete S.labF[K]; if (!Object.keys(S.labF).length) delete S.labF;
      } else for (const k of fs) { const f = TXTF[k], v = txtStore(k, set[k]); if (txtIsOff(f, v, b0) && !labKindHas(key, f)) { if (S.lab[key]) delete S.lab[key][f]; } else own()[f] = v; }
      if (S.lab[key] && !Object.keys(S.lab[key]).length) delete S.lab[key];
      if (tCh || fs.some(k => k !== 'color' && k !== 'hl' && k !== 'sh' && k !== 'underline')) needFit.sheets = true;
      say((tCh ? 'Text changed' : 'Format changed') + (X.scope === 'kind' ? ' for ' + txtKindW(key) : '') + '. Undo brings it back.'); refresh(true);
    } });
  return true;
}
/** a text of a sheet in Edit text: one line, this one only */
function stxEdit() {
  const { id, p, pg, orig } = stxPicked(), e0 = stxRec(id) || {};      /* ((beta 7.57, CEF sheet texts) its words from the text itself: an id by its field alone has none) */
  const hx = v => typeof v === 'string' && HL_HEX.test(v) ? v.toUpperCase() : '';
  const v0 = { align: '', wrap: 0, spacing: 1, font: e0.fnt || '', bold: typeof e0.b === 'boolean' ? e0.b : !!(p && p.b), italic: e0.it === true, underline: e0.u === true, size: +e0.k > 0 ? +e0.k : 1, color: txtCol(e0.c), hl: hx(e0.hl), sh: hx(e0.sh) };
  window.GeTxt.open({ doc: document, title: 'Edit text · ' + pg.toLowerCase().replace(/^./, x => x.toUpperCase()), sub: 'A text of this sheet, as the sheets, the PDF and the DXF print it. The plan’s own data (Site details, the items) stay as they are.', lines: [(typeof e0.t === 'string' && e0.t.trim() ? e0.t.trim() : orig).toUpperCase()], v: v0, upper: true, sizes: LABK, only: ['font', 'bold', 'italic', 'underline', 'size', 'color', 'hl', 'sh'], auto: Object.keys(e0).some(f => f !== 'd'),
    after: () => drawChrome(),
    onAuto: () => { push(); const x = stxRec(id, true); for (const f of Object.keys(x)) if (f !== 'd') delete x[f]; stxTidy(id); say('The text is back as the app writes it (where you moved it, it stays).'); refresh(true); },
    onSave: (L, X) => {
      const t1 = L.map(x => x.trim()).filter(Boolean).join(' '), tCh = t1 !== (typeof e0.t === 'string' && e0.t.trim() ? e0.t.trim() : orig).toUpperCase(), fs = Object.keys(X.set).filter(k => TXTF[k] && k !== 'align' && k !== 'wrap' && k !== 'spacing');
      if (!tCh && !fs.length) { say('Nothing changed'); return; }
      push(); const x = stxRec(id, true); if (tCh) { if (!t1 || t1 === orig.toUpperCase()) delete x.t; else x.t = t1.slice(0, 200); }
      for (const k of fs) { const f = TXTF[k], v = txtStore(k, X.set[k]); if (f !== 'b' && v === TXT_OFF[f]) delete x[f]; else x[f] = v; }      /* (bold: kept as asked, the sheet's own weight not being known once changed) */
      stxTidy(id); say((tCh ? 'Text changed' : 'Format changed') + ' on the sheet. Undo brings it back.'); refresh(true);
    } });
  return true;
}
/* a double-click (a double-tap) on a name or a text of a sheet: the first click picks it, the second, on the same one within 450 ms, opens Edit text */
function txtDbl(n, svg) {
  let dn = null, last = null, two = false;
  const ok = () => !(VIEW || mode !== 'select' || focus), now = () => (sel && sel.k === 'lab' ? 'lab:' + sel.key : sel && sel.k === 'stx' ? 'stx:' + sel.id : null);
  const under = (x, y) => { const s = toSvg(n, x, y), m = [s[0], -s[1]], u = n === 'top' ? safeHit(() => labAt(topLabs, m)) : n === 'iso' ? safeHit(() => labAt(isoLabs, m)) : safeHit(() => spHit(m)); return u ? (u.k === 'stx' ? 'stx:' + u.id : 'lab:' + u.key) : null; };
  svg.addEventListener('pointerdown', e => { two = false; dn = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
  svg.addEventListener('mousedown', e => { two = e.button === 0 && e.detail >= 2; }); /* (the browser's own double-click: its second press; no dblclick comes, the plan is drawn again under it) */
  svg.addEventListener('pointerup', e => {
    const d = dn; dn = null; if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === 'mouse' ? 3 : 8) || !ok()) { last = null; return; }
    /* a computer: a double-click on the name it picked (two clicks apart are two clicks) */
    if (e.pointerType === 'mouse') { const uk = two ? under(e.clientX, e.clientY) : null; last = null; two = false; if (uk && uk === now()) txtEdit(); return; }
    /* a phone or a pen: two taps on the name, the first one leaving it picked (a tap that picks its item, then one that picks the name: two taps) */
    const uk = under(e.clientX, e.clientY), k = now(), t = Date.now();
    if (k && uk === k && last && last.uk === k && last.was === k && t - last.t < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) { last = null; txtEdit(); return; }
    last = uk ? { uk, was: k, t, x: e.clientX, y: e.clientY } : null;
  });
}
window.addEventListener('keydown', e => { if (e.key === 'Escape' && boxNow) { e.preventDefault(); e.stopPropagation(); boxNow.dead = true; boxNow = null; if (window.GeBox) window.GeBox.hide(document); } }, true);      /* Esc: the box being drawn put away (before the command line hears it) */
/** What is picked, ready to be dragged together: the elements (their Dummy NAPs and what stands on them, and the cable's points on them, each once) and the lines. */
function grpGrab(L, hit) {
  const mv = [], seen = new Set(), els = [], runs = [], add = o => { if (!o || seen.has(o)) return; seen.add(o); mv.push({ o, x: o.x, y: o.y }); };
  for (const k of L) { const c = cmdOf(k); if (!c.o) continue; if (c.t === 'run') runs.push({ l: c.o, pts: c.o.pts.map(q => [q[0], q[1]]) }); else if (!rackHost(S, c.o)) els.push(c.o); }
  for (const e of els) { add(e); riders(e).forEach(add); if (SNAPS.includes(e.t)) for (const RR of cables(S)) for (const f of ['ae', 'ug']) for (const p of RR[f].pts) if (Math.hypot(p.x - e.x, p.y - e.y) < 0.06) add(p); }
  const h = hit.k === 'el' ? elById(hit.id) : runById(hit.id), ref = !h ? [0, 0] : hit.k === 'el' ? [h.x, h.y] : h.pts[0] ? [h.pts[0][0], h.pts[0][1]] : [0, 0];
  return { mv, runs, els, ref, n: els.length + runs.length };
}
/** What is picked, dragged by (dx, dy) metres: on the grid of 0.1 m by the item held. */
function grpTo(G, dx, dy) {
  const ax = snap(G.ref[0] + dx) - G.ref[0], ay = snap(G.ref[1] + dy) - G.ref[1];
  for (const q of G.mv) { q.o.x = r2(q.x + ax); q.o.y = r2(q.y + ay); }
  for (const q of G.runs) q.l.pts = q.pts.map(p => [r2(p[0] + ax), r2(p[1] + ay)]);
  if (S.room) for (const e of G.els) if (e.t === 'ac' || e.t === 'port') toWall(e);
  dragNote = many(G.n, 'item', 'items') + ' moved ' + f2(Math.hypot(ax, ay)) + ' m';
}
/** The objects picked with a command or a box (cmdShift moves each once). */
const cmdSet = ids => new Set((ids || []).map(k => cmdOf(k).o).filter(Boolean));
/** What depends on the items L ('el:<id>', 'run:<id>') and is not in L: go, the elements that go with them (a pole's Dummy NAPs, the items in a rack); on, what
 *  stands on a pad or in a cabin (it stays); pts, the FOC route's points on them (they stay). */
function cefDeps(L) {
  const own = new Set(L.map(k => cmdOf(k)).filter(c => c.t === 'el' && c.o).map(c => c.o)), go = [], seen = new Set(); let on = 0, pts = 0;
  for (const e of own) {
    for (const q of S.els) if (q !== e && !own.has(q) && !seen.has(q) && ((NAP_ON.includes(e.t) && q.t === 'dnap' && napPole(S, q) === e) || rackHost(S, q) === e)) { seen.add(q); go.push(q); }
    if (['pad', 'cabin', 'odc', 'cow', 'box', 'rack'].includes(e.t)) for (const q of riders(e)) if (!own.has(q) && !seen.has(q) && !rackHost(S, q)) on++;
    if (SNAPS.includes(e.t)) for (const RR of cables(S)) for (const f of ['ae', 'ug']) for (const p of RR[f].pts) if (Math.hypot(p.x - e.x, p.y - e.y) < 0.06) pts++;
  }
  return { go, on, pts };
}
/** The question before deleting what others depend on (D: cefDeps), or null: nothing does. */
function cefDepAsk(L, D) {
  if (!D.go.length && !D.on && !D.pts) return null; const c = L.length === 1 ? cmdOf(L[0]) : null, nm = c && c.t === 'el' ? elLabel(S, c.o) : many(L.length, 'item', 'items');
  const P = []; if (D.go.length) { const nap = D.go.filter(q => q.t === 'dnap').length, rk = D.go.length - nap; if (nap) P.push(many(nap, 'Dummy NAP', 'Dummy NAPs') + ' on it go with it'); if (rk) P.push(many(rk, 'item', 'items') + ' in its rack go with it'); }
  if (D.on) P.push(many(D.on, 'item stands', 'items stand') + ' on it or in it and stay'); if (D.pts) P.push('the FOC route has ' + many(D.pts, 'point', 'points') + ' on it, kept where ' + (D.pts === 1 ? 'it is' : 'they are'));
  return { title: 'Delete ' + nm + '?', text: P.join('; ').replace(/^./, x => x.toUpperCase()) + '. Undo brings it all back.' };
}
/** The items L and the elements X deleted: one Undo step; how many. */
function cefDel(L, X) {
  const mk = hist.length; let n = 0; for (const k of L.concat(X.map(e => 'el:' + e.id))) { const c = cmdOf(k); if (!c.o) continue; sel = { k: c.t, id: c.id }; delSel(); n++; }
  if (hist.length > mk + 1) hist.splice(mk + 1); lastPush = { k: '', t: 0 }; CMDSEL = []; sel = null; return n;
}
/** Delete: all that is picked (one Undo step), what other things depend on asked first; a point, a photo, a gate ...: as before. */
function delPicks() {
  if (VIEW) return; if (sel && sel.k === 'lab') { labDel(sel.key); return; } if (sel && sel.k === 'stx') { stxDel(); return; }      /* (beta 7.41, items 112, 114) a name, a text of a sheet: asked first */
  const L = cefPicks(); if (!L.length) { delSel(); return; }
  const D = cefDeps(L), go = () => { const n = cefDel(L, D.go); say(many(n, 'item', 'items') + ' deleted (Undo brings ' + (n === 1 ? 'it' : 'them') + ' back)'); refresh(true); }, Q = cefDepAsk(L, D);
  if (!Q) { if (L.length === 1) { delSel(); CMDSEL = []; return; } go(); return; }
  askBox(Q.title, Q.text, [{ label: 'Delete', go }, { label: 'Cancel', go: () => { say('Not deleted'); drawChrome(); } }]);
}
/** Where copies go (ids at d metres from them): d, or the nearest free room where none lands on another element or line (the originals too): { d, moved, full }. */
function cefFree(ids, d) {
  if (!window.GeBox) return { d, moved: false, full: false }; const shp = k => { const c = cmdOf(k); return !c.o ? null : c.t === 'run' ? { pts: c.o.pts.map(q => [q[0], q[1]]), closed: false } : { pts: elPoly(c.o), closed: true }; };
  const copies = ids.map(shp).filter(Boolean), others = S.els.filter(e => !hidEl(S, e) && !rackHost(S, e)).map(e => 'el:' + e.id).concat(S.runs.filter(r => !r.hid && r.pts.length).map(r => 'run:' + r.id)).map(shp).filter(Boolean);
  return window.GeBox.free(copies, others, d, { step: S.room ? 0.3 : 0.5, rings: 40, grid: 0.1 });
}
/** The form's Copy on what is picked: a mouse (or a pen): the command line's COPY (base point, then the copies follow the pointer until a click; Esc cancels);
 *  a finger: copied at once into the free room beside it, the copies picked, ready to drag. */
function cefCopyGo() {
  const L = cefPicks(); if (!L.length || VIEW) return false;
  if (ptrLast !== 'touch' && CMD && CMD.run('COPY')) return true;
  const P = L.map(k => cmdOf(k)).filter(c => c.o).flatMap(c => c.t === 'run' ? c.o.pts : elPoly(c.o)); if (!P.length) return false; const w = Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0]));
  const r = CMD_OPS && CMD_OPS.copy ? CMD_OPS.copy(L, [snap(w + 0.5), 0], true) : null; if (r && r.say) { say(r.say); drawChrome(); } cefSee(cefPicks()); return true;
}
/** The view moved (not zoomed) so that the items ks are in it, when they are not. */
function cefSee(ks) {
  const v = VB.top, P = ks.map(k => cmdOf(k)).filter(c => c.o).flatMap(c => c.t === 'run' ? c.o.pts : elPoly(c.o)); if (!v || !P.length) return;
  const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = -Math.max(...P.map(p => p[1])), y1 = -Math.min(...P.map(p => p[1])), m = 0.1 * Math.min(v.w, v.h);
  if (x0 >= v.x + m && x1 <= v.x + v.w - m && y0 >= v.y + m && y1 <= v.y + v.h - m) return;
  v.x = (x0 + x1) / 2 - v.w / 2; v.y = (y0 + y1) / 2 - v.h / 2; applyVB('top'); drawOverlay(); relabel();
}
/** The arrow keys: all that is picked moved (one Undo step for the presses close together), else the picked item as before. */
function nudgePicks(dx, dy) {
  const L = cefPicks(); if (L.length < 2) return nudge(dx, dy); if (VIEW) return false;
  push('nudge'); const G = cmdSet(L); let n = 0; for (const k of L) if (cmdShift(k, dx, dy, G)) n++; dragNote = many(n, 'item', 'items') + ' moved'; refresh(false, true); return true;
}
/** An element moved by (dx, dy) as the arrow keys move it (its Dummy NAPs and the cable's points on it with it); a run's points. No Undo step of its own. */
function cmdShift(k, dx, dy, G) {      /* (stage 32, item 91) G: a Set of what is picked with it (moved on its own) and what has moved: each moved once */
  const c = cmdOf(k), mv = o => { if (G) { if (o !== c.o && G.has(o)) return; G.add(o); } o.x = r2(num(o.x, 0) + dx); o.y = r2(num(o.y, 0) + dy); }; if (!c.o) return false;
  if (c.t === 'run') { c.o.pts = c.o.pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]); return true; }
  const e = c.o; if (rackHost(S, e)) return false; const on = []; if (SNAPS.includes(e.t)) for (const RR of cables(S)) for (const f of ['ae', 'ug']) for (const p of RR[f].pts) if (Math.hypot(p.x - e.x, p.y - e.y) < 0.06) on.push(p);
  mv(e); riders(e).forEach(mv); on.forEach(mv); if (S.room && (e.t === 'ac' || e.t === 'port')) toWall(e); return true;
}
const cmdRot = (p, o, a) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
const cmdMid = P => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return [(x0 + x1) / 2, (y0 + y1) / 2]; };
function cmdAttach() {
  if (!window.GeCmd || CMD) return;
  const many = (n, a, b) => n + ' ' + (n === 1 ? a : b), stage = document.getElementById('views');
  CMD = window.GeCmd.attach({
    name: 'cef', bar: stage, ov: document.getElementById('vTop'), phone: () => document.body.classList.contains('phone'),
    on: () => !!(READY && ROOT && S && !MP && !focus && (shown('top') || shown('iso')) && !(window.GeTxt && window.GeTxt.isOpen(document))),      /* (stage 37, item 138: not while Edit text is open) */      /* (beta 7.41, item 112) on the isometric too: a command that takes points shows the top view (beside it on a computer) */
    keyOk: (e, how) => { const t = e.target; if (/^(INPUT|SELECT|TEXTAREA)$/.test((t && t.tagName) || '') || (t && t.isContentEditable)) return false; if (t && t.closest && t.closest('#tbpop, #askb, .gecmd-sheet, #mp')) return false;
      if (document.getElementById('askb')) return false;      /* (a question of the editor open: its keys) */
      if (how === 'repeat' || (how !== true && (e.key === ' ' || e.key === 'Enter'))) return !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab]'));
      return true; },
    toWorld: (x, y) => { const s = toSvg('top', x, y); return [s[0], -s[1]]; }, toScreen: p => { const m = SVG.top.getScreenCTM(); if (!m) return [0, 0]; const q = new DOMPoint(p[0], -p[1]).matrixTransform(m); return [q.x, q.y]; },
    sel: () => (CMDSEL.length && sel && CMDSEL.includes(sel.k + ':' + sel.id) ? CMDSEL.slice() : sel && (sel.k === 'el' || sel.k === 'run') && cmdOf(sel.k + ':' + sel.id).o ? [sel.k + ':' + sel.id] : []),
    selSet: cmdSel, has: k => !!cmdOf(k).o, pick: m => cmdHit(m), all: () => S.els.filter(e => !hidEl(S, e)).map(e => 'el:' + e.id).concat(S.runs.filter(r => !r.hid).map(r => 'run:' + r.id)),
    outline: k => { const c = cmdOf(k); if (!c.o) return null; return c.t === 'run' ? { pts: c.o.pts.map(q => [q[0], q[1]]), closed: false } : { pts: elPoly(c.o), closed: true }; },
    inBox: (p0, p1, md) => cefInBox(p0, p1, md),      /* (stage 32, item 91) "Select objects:" takes a window or a crossing (W, C, or a drag) */
    edit: () => { if (VIEW) { say('View only: ' + VIEW); drawChrome(); return false; } if (mode !== 'select') { mode = 'select'; draft = []; live = null; placing = null; } needTop(); return true; },
    mark: () => { lastPush = { k: '', t: 0 }; return hist.length; }, merge: mk => { if (hist.length > mk + 1) hist.splice(mk + 1); lastPush = { k: '', t: 0 }; },
    say: t => { say(t); drawChrome(); },
    words: { COPY: 'Copy: an element or a run to another place', MOVE: 'Move', ROTATE: 'Rotate (turn)', ERASE: 'Erase (delete)', HIDE: 'Hide (the eye)', SHOW: 'Show what is hidden', ID: 'ID point: metres from the site\'s corner' },
    ops: (CMD_OPS = {
      copy: (ids, d, pick) => { const FR = cefFree(ids.filter(k => { const c = cmdOf(k); return c.o && !(c.t === 'el' && rackHost(S, c.o)); }), d); d = FR.d; push(); let n = 0, rk = 0; const made = [];      /* (stage 32) never on top of other details: the nearest free room */
        for (const k of ids) { const c = cmdOf(k); if (!c.o) continue;
          if (c.t === 'run') { const l = JSON.parse(JSON.stringify(c.o)); l.id = uid(); l.pts = l.pts.map(q => [r2(q[0] + d[0]), r2(q[1] + d[1])]); S.runs.push(l); made.push('run:' + l.id); n++; continue; }
          const e = c.o; if (rackHost(S, e)) { rk++; continue; } const x = Object.assign(JSON.parse(JSON.stringify(e)), { id: uid(), x: r2(e.x + d[0]), y: r2(e.y + d[1]) }); delete x.u; S.els.push(x); settle(x); made.push('el:' + x.id); n++; }
        if (!n) { hist.pop(); return { say: rk ? 'An item in a rack is copied in its rack: Duplicate in its form' : 'Nothing to copy' }; }
        needFit.iso = needFit.sheets = true; if (pick) cmdSel(made); /* (a finger's Copy: the copies picked; the command's COPY keeps what it copies picked, as CAD) */ return { say: many(n, 'copy', 'copies') + ' made' + (FR.moved ? ', put in the free room nearby (not on other details)' : '') + (rk ? '; ' + many(rk, 'item', 'items') + ' in a rack not copied' : '') + ' (Undo takes ' + (n === 1 ? 'it' : 'them') + ' back)' }; },
      move: (ids, d) => { push(); let n = 0; const G = cmdSet(ids); for (const k of ids) if (cmdShift(k, d[0], d[1], G)) n++; if (!n) { hist.pop(); return { say: 'Nothing selected can be moved (an item in a rack moves with its rack)' }; } needFit.iso = needFit.sheets = true; refresh(true); return { say: many(n, 'item', 'items') + ' moved ' + f2(Math.hypot(d[0], d[1])) + ' m' }; },
      rotate: (ids, a, base) => { push(); let n = 0; const G = cmdSet(ids);
        if (!base && ids.length > 1) { const P = ids.map(k => cmdOf(k)).filter(c => c.o).flatMap(c => c.t === 'run' ? c.o.pts : elPoly(c.o)); if (P.length) base = cmdMid(P); }      /* (stage 32) a group is one unit: about its own middle */
        for (const k of ids) { const c = cmdOf(k); if (!c.o) continue;
          if (c.t === 'run') { const o = base || cmdMid(c.o.pts); c.o.pts = c.o.pts.map(q => cmdRot(q, o, a).map(r2)); n++; continue; }
          const e = c.o; if (rackHost(S, e)) continue; e.rot = r2((((num(e.rot, 0) + a) % 360) + 360) % 360);
          if (base) { const q = cmdRot([e.x, e.y], base, a); cmdShift(k, q[0] - e.x, q[1] - e.y, G); } n++; }
        if (!n) { hist.pop(); return { say: 'Nothing selected can be turned' }; } needFit.iso = needFit.sheets = true; refresh(true); return { say: many(n, 'item', 'items') + ' turned ' + f2(a) + '°' }; },
      erase: ids => new Promise(res => { const L = ids.filter(k => !!cmdOf(k).o), D = cefDeps(L), go = () => { const n = cefDel(L, D.go); refresh(true); res({ say: n ? many(n, 'item', 'items') + ' deleted (Undo brings ' + (n === 1 ? 'it' : 'them') + ' back)' : 'Nothing to delete' }); }, Q = cefDepAsk(L, D);      /* (stage 32) what others depend on: asked first */
        if (!Q) { go(); return; } askBox(Q.title, Q.text, [{ label: 'Delete', go }, { label: 'Cancel', go: () => res({ say: 'Not deleted' }) }]); }),
      hide: ids => { let n = 0; for (const k of ids) { const c = cmdOf(k); if (!c.o || (c.t === 'run' ? c.o.hid : hidEl(S, c.o))) continue; action('it-eye', { dataset: { kind: c.t === 'run' ? 'run' : 'el', id: c.id } }); n++; } CMDSEL = []; return n ? null : { say: 'Nothing to hide' }; },
      show: ids => { if (!ids) { if (!S.els.some(e => e.hid) && !S.runs.some(r => r.hid)) return { say: 'Nothing is hidden' }; action('hid-all'); return null; }
        let n = 0; for (const k of ids) { const c = cmdOf(k); if (!c.o || !(c.t === 'run' ? c.o.hid : hidEl(S, c.o))) continue; action('it-eye', { dataset: { kind: c.t === 'run' ? 'run' : 'el', id: c.id } }); n++; } return n ? null : { say: 'None of these is hidden' }; },
      undo: () => { if (!hist.length) return { say: 'Nothing to undo' }; undo(); return null; }, redo: () => { if (!fut.length) return { say: 'Nothing to redo' }; redo(); return null; },
      zoom: (k, a, b) => { const vn = shown('top') ? 'top' : 'iso';      /* (beta 7.41) the isometric alone: it zooms; a window or items: on the top view */
        if (k === 'e') { needFit[vn] = true; drawViews(); return null; } if (k === 'in' || k === 'out') { zoomAt(vn, k === 'in' ? 1 / 1.3 : 1.3); return null; } if (k === 'f') { zoomAt(vn, 1 / (+a > 0 ? +a : 1)); return null; } needTop();
        const P = k === 'w' ? [a, b] : a.map(x => (CMD && cmdOf(x).o ? (cmdOf(x).t === 'run' ? cmdOf(x).o.pts : elPoly(cmdOf(x).o)) : [])).flat(); if (!P.length) return { say: 'Nothing to zoom to' };
        const xs = P.map(p => p[0]), ys = P.map(p => p[1]); VB.top = fitBox([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], Math.max(0.3, 0.08 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)))); applyVB('top'); drawOverlay(); relabel(); return null; },
      pan: d => { const vn = shown('top') ? 'top' : 'iso', v = VB[vn]; if (!v) return null; v.x -= d[0]; v.y += d[1]; applyVB(vn); if (vn === 'top') drawOverlay(); else drawIsoOverlay(); relabel(); return null; },
      idSay: p => f2(p[0]) + ' m from the left, ' + f2(p[1]) + ' m from the bottom of the ' + (S.room ? RW() : 'site'),
      exportPlan: () => { action('open-tab', { dataset: { tab: 'export' } }); return null; },
    }),
    more: [['ROUTE', ['FOC', 'FIBER'], 'Route: draw the FOC cable', () => action('route-pen')], ['LADDER', ['LAD'], 'Cable ladder: draw one', () => action('run-draw', { dataset: { kind: 'ladder' } })],
      ['CONDUIT', ['CON'], 'Conduit pipe: draw one', () => action('run-draw', { dataset: { kind: 'conduit' } })], ['ENCASE', ['ENC'], 'Concrete-encased conduit: draw one', () => action('run-draw', { dataset: { kind: 'encase' } })],
      ['TRENCH', ['TR'], 'Open trench: draw one', () => action('run-draw', { dataset: { kind: 'trench' } })]].map(([name, alias, words, go]) => ({ name, alias, words, group: 'Edit', need: 'edit', fold: false, run: () => { if (S.room && name !== 'LADDER') { say('Outside, on the site: ' + words.split(':')[0]); drawChrome(); return; } go(); } })),
  });
  const b = document.getElementById('bCmd'); if (b) b.addEventListener('click', () => { if (CMD) CMD.list(); });
}
cmdAttach();
/* what the app and its tests reach on this page */
window.CEF = { ready: () => READY, placeOf: () => placeOf(), back: () => !!(window.GeTxt && window.GeTxt.close(document)) /* (stage 37, item 138) the phone's Back: Edit text closes first */, flush: saveNow, sketch: () => JSON.stringify(ROOT), cmd: () => (CMD ? CMD.state() : null) /* (beta 7.22, command line) */, box: () => ({ on: boxOn, picks: cefPicks(), now: window.GeBox ? window.GeBox.now(document) : null }), inBox: (p0, p1, md) => cefInBox(p0, p1, md) /* (stage 32, item 91) */, photoIds: () => (ROOT ? ROOT.photos.map(p => p.id) : []), setLogos: Lg => setLogos(Lg).then(() => refresh(true)), view: () => VIEW,
  test: { where: t => { if (!TYPES[t]) return null; const P = addPlace(t); return [P.x, P.y]; }, start: o => { setRoot(norm(o)); applyFixed(); stxOnce(); hist = []; lastPush = { k: '', t: 0 }; sel = null; mode = 'select'; tab = 'site'; refresh(true); saveNow(); }, load: (o, imgs) => { push(); setRoot(norm(o)); applyFixed(); if (imgs) Object.assign(IMG, imgs); sel = null; mode = 'select'; refresh(true); saveNow(); }, photo: (id, src, w, h) => { IMG[id] = src; ROOT.photos.push({ id, cap: '', x: 0, y: 0, dir: 0, placed: false, w: w || 4, h: h || 3 }); needFit.sheets = true; refresh(true); } } };
start();
