/* Regression test. What the user saw (the app scan of 2026-12-14, C1, C2, C5, C8, E17): a project's setting kept on one phone only, so the same
   project printed differently on a teammate's phone: the site details (siteFields), the existing cable's sheets (exSheets, xcPlan), the custom pole
   types, the photo stamp, the company CEF template.
   Fixed in 7.57 / 2.45.58: each goes with the project. This test lists every per-project setting the app keeps (read from app.js: the project's
   details, pmeta(…).key and S.meta[…].key, and the Plan style's exports S.exp.key) and fails if one is in none of the lists that say how it travels:
   DRW_PRJ, DRW_SH (the Drawing's pack), LOOK_EXP (the Plan style), IN_FILE below (the project's details in the file, opened as sent) or the
   commented "phone-only on purpose" lists below. A new setting must be put in one of them, on purpose: this catches the next siteFields / exSheets.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

const APP = R.src('app.js');

/* The project's details that go in the file as they are (shareMeta: points.json's meta) and open as sent (Replace, Keep both, a new project). */
const IN_FILE = ['mode', 'stage', 'links', 'linksAt', 'lsrc', 'lgone', 'fibers', 'fgone', 'excab', 'xcgone', 'xcAt', 'splice', 'splice2', 'cef', 'cable', 'notes', 'gone',
  'people', 'approval', 'completedAt', 'completedHow', 'noDefects', 'fromPat', 'fromStage', 'inspTypes', 'taskId', 'cid', 'creditM', 'sample', 'siteLink', 'xLeft',
  'planAt', 'exports', 'phSet', 'dupWait', 'syncIn' /* (what Sync brought in last: goes as it is, read only for a team project) */,
  'cefOdfSeen', 'cefCloOff' /* ((beta 7.61, D, E) what the CEF plans last put on the ODF records; the riser closures taken off: the project's, on every phone) */,
  'fromPlan' /* ((beta 7.61, H) the As-Plan an As-Built started from and its answers: the other phone's splicing says the same changes) */,
  'territory' /* ((beta 7.66, New project; listed in 7.67, when Undo first wrote it by name) the project's territory: the other phone files it in the same one) */];
/* Kept in the file's Drawing pack beside DRW_SH and DRW_PRJ (drwPack): the dates of the Drawing's edits, the roads, the KMZ reference. */
const IN_DRAWING = ['drwAt', 'drwGone', 'planRoads' /* (as drawing.roads) */];

/* ---- phone-only on purpose: each one stays on the phone it was made on, and why ---- */
const PHONE_ONLY = [
  'shares', 'recv', 'updates', // this phone's share numbers: what it sent and got (update N of whom)
  'team', 'chg', // the team mailbox's bookkeeping on this phone, and what the last update changed (shown here once)
  'folder', 'pfPath', // (7.57, part 5) the project's folder in this phone's Projects list
  'tplUse', 'logoUse', 'cefTplUse', // (7.57, part 3, C13, E17) which shared template / logo / CEF template this phone keeps for it: the file names its own (tpl)
  'tpl', // (beta 7.15) an old client-template choice, no longer read
  'dupOk', // the duplicates this phone's user said are not duplicates
  'plLock', // the plan's layout kept on this phone with its plan (made again from the Drawing's edits on another)
  'lookSaid', 'lookOut', // "made with its own Plan style" said once on this phone; this phone's own Plan style put aside
  'cefSwap', // (beta 7.61, G) the sites to check after this phone took a file's CEF plans alone: this phone's user's to-do
];
/* The exports' choices that are not the plan's look (what is exported, in which files, how big): each user's own. */
const EXP_PHONE_ONLY = ['dxfCef' /* (also the CEF plans in the plan's ZIP) */, 'dxfPdf' /* (also a PDF of the sheets) */, 'planOut', 'kmzData', 'kmzRoute' /* (beta 7.72: Export's tick Include the cable route, as before; the ODN KMZ reads it too) */, 'maxPx', 'quality', 'naming'];
/* Settings of the phone (not of a project) that change what is printed, and how each is handled. */
const PHONE_LEVEL = {
  dxfSeed: 'the plan template: goes with a whole share and is used for that project (tpl, 7.57 part 3)',
  logo: 'the company logo: goes with it (tpl.logo, 7.57 part 3, C13)',
  cefSeed: 'the company CEF template: goes with it (tpl.cef, 7.57, E17)',
  sig: 'the signature names of the plan and the CEF plan: in the Plan style (look.sig), so they go with it',
  zone: 'the UTM zone: in the Plan style (look.zone)',
  napSyms: 'the splicing NAP symbols: in the splicing details (napSyms)',
  cefDxf: 'phone-only on purpose: the CEF export\'s DXF choices (details, photos, the older layout): what this user exports, not how the plan looks',
  cefGuide: 'phone-only on purpose: the CEF editor\'s guide shown or not',
};

const scan = (re) => { const out = new Set(); for (const m of APP.matchAll(re)) out.add(m[1]); return out; };
const metaKeys = () => new Set([...scan(/pmeta\([^()]*\)\.(\w+)/g), ...scan(/S\.meta\[[^\]]+\]\.(\w+)/g), ...scan(/\{ ?\.\.\.pmeta\([^()]*\), (\w+):/g), ...scan(/\{ ?\.\.\.S\.meta\[[^\]]+\], (\w+):/g), ...scan(/rhRealOf\([^()]*\)\.(\w+)/g)]);
const expKeys = () => new Set([...scan(/S\.exp\.(\w+)/g), ...scan(/S\.exp\[['"](\w+)['"]\]/g)]);
const lists = () => { const DRW_MAP = R.listOf(APP, 'DRW_MAP'), DRW_ONE = R.listOf(APP, 'DRW_ONE'); return { DRW_SH: R.listOf(APP, 'DRW_SH', { DRW_MAP, DRW_ONE }), DRW_PRJ: R.listOf(APP, 'DRW_PRJ'), LOOK_EXP: R.listOf(APP, 'LOOK_EXP') }; };

test('every per-project setting in the project\'s details travels, or is phone-only on purpose', () => {
  const L = lists(), known = new Set([...L.DRW_SH, ...L.DRW_PRJ, ...IN_FILE, ...IN_DRAWING, ...PHONE_ONLY]), found = metaKeys();
  assert.ok(found.size >= 60, `the scan finds the project's settings (${found.size})`);
  const loose = [...found].filter((k) => !known.has(k)).sort();
  assert.deepEqual(loose, [], `a project setting in none of DRW_PRJ, DRW_SH, IN_FILE, IN_DRAWING or PHONE_ONLY: decide how it travels (${loose.join(', ')})`);
  for (const k of ['siteFields', 'poleTypes', 'exSheets', 'exSheetsKept', 'xcPlan', 'look', 'refPick']) assert.ok(L.DRW_PRJ.includes(k), `${k} goes with the project (DRW_PRJ)`);
  const both = PHONE_ONLY.filter((k) => L.DRW_SH.includes(k) || L.DRW_PRJ.includes(k) || IN_FILE.includes(k)); assert.deepEqual(both, [], 'none both travels and is phone-only');
});

test('every Plan style choice that changes the plan travels with it; the others are phone-only on purpose', () => {
  const L = lists(), found = expKeys(), loose = [...found].filter((k) => !L.LOOK_EXP.includes(k) && !EXP_PHONE_ONLY.includes(k)).sort();
  assert.deepEqual(loose, [], `an export setting in neither LOOK_EXP nor EXP_PHONE_ONLY: decide (${loose.join(', ')})`);
  for (const k of ['stamp', 'stampOnPlan', 'stampFields', 'dxfLabels', 'dxfPhotos']) assert.ok(L.LOOK_EXP.includes(k), `${k} goes with the Plan style`);
  assert.match(APP, /const lookNow = \(\) => JSON\.parse\(JSON\.stringify\(\{ plStyle: S\.plStyle \|\| \{\}, exp: [^\n]*sig: S\.sig \|\| \{\}, zone: S\.zone \}\)\);/, 'the Plan style carries the signature names and the zone');
});

test('what is phone-only on purpose never goes in a file', () => {
  const sm = APP.slice(APP.indexOf('function shareMeta('), APP.indexOf('\n', APP.indexOf('function shareMeta('))), head = /const \{ ([^}]*), \.\.\.m \} = pmeta\(name\);/.exec(sm);
  assert.ok(head, 'shareMeta takes the share bookkeeping out first');
  const out = new Set([...head[1].split(',').map((x) => x.trim()), ...[...sm.matchAll(/(?<!\{ )delete m\.(\w+);/g)].map((m) => m[1])]);
  const sent = PHONE_ONLY.filter((k) => !out.has(k)); assert.deepEqual(sent, [], `phone-only, yet sent in the file: ${sent.join(', ')}`);
});

test('the phone\'s own settings that change a print: each handled (sent with the project, in the Plan style, or phone-only on purpose)', () => {
  const tplOut = APP.slice(APP.indexOf('async function tplOut('), APP.indexOf('async function tplTake('));
  assert.match(tplOut, /seedText\(proj\)/, 'the plan template goes with it'); assert.match(tplOut, /T\.logo = /, 'the logo'); assert.match(tplOut, /T\.cef = /, 'the CEF template');
  assert.match(APP, /napSyms: splSymC\.syms/, 'the NAP symbols in the splicing details');
  for (const k of Object.keys(PHONE_LEVEL)) assert.ok(APP.includes(k), `${k} is still a setting of the app`);
});
