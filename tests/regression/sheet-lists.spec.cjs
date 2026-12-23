/* Regression test. What the user saw (Found: 2026-12-15 (second interface review)): the ten dropdown lists an admin can change (pole owners,
   clamp sizes, pole heights and classes, ODF sizes, connectors, closures, pole details, arms, guying) were typed one per line in boxes deep in
   Administration, at most 40 each, and reached the phones only with a whole new signed list version: adding one clamp size meant finding that
   box, then sending the whole list.
   Fixed in: Beta 7.59 / 2.45.60 (with the online sheet script v2.43.10): the online sheet's Lists tab (a column per list, its name in row 1)
   is read with the sheet (sent again only when it changed) and kept on the phone. A list with choices there comes first, from this company
   list's own sheet only; else the company list's; else the built-in list. Blank cells and repeats are dropped. Offline, the lists read last
   stay. A record keeps its value when that value is no longer on a list. With an older script (no lists in its answer) the company list's
   lists apply. A field user's Your company card says "Lists from the online sheet, today <time>", and Sync now "Synced: lists up to date"
   (offline: "Offline: keeping the lists from <time>"). Admin settings › Dropdown lists: when the sheet was read, each list's count and
   where it comes from, a column that is no list's name ("Did you mean"), Open the online sheet, Read the sheet now, and Copy these lists
   into the sheet while its tab is empty; the old boxes folded under them.
   The owner (16 Dec: "yes, if all in one tab is ok"): the inspection types, the extra pole prefixes and the deficiency checklist come from
   the same Lists tab, in the same order (the sheet's, else the company list's, else the built-in ones): a column "Inspection types" (10 of
   60 characters), "Extra pole prefixes" (20, "PLDT PLDT pole" each) and a column "Deficiency: <category>" per category (20 categories of 60
   defects of 120 characters): the sheet's defects replace that category's, a category only the sheet has is added. A project keeps the
   inspection types it has ticked, a record its defects and its pole prefix. Admin settings › Dropdown lists has a row for each, with
   where it comes from; a "Deficiency:" column without a category and a prefix the phones cannot read are named; Copy writes them too.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/sheet-lists.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require('./_app.cjs');
const H = require('../tpl-admin.cjs');

const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.10.gs'));
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const NAME = 'DEMO LISTS SURVEY', T0 = '2026-12-01T08:00:00.000Z', LA0 = 7.10465, LO0 = 125.6010;
const pole = (id, i, boq, more) => ({ id, project: NAME, element: 'Pole', poleId: `CC-${9500 + i}`, poleType: 'Concrete', status: 'Proposed', lat: LA0, lon: LO0 + i * 0.0004, accuracy: 4.2,
  created: `2026-12-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: JUAN.name, boq, ...(more || {}) });
const RECS = [pole('s1', 1, { owner: 'Electric', clamp: '8-10' }), pole('s2', 2, { owner: 'Electric' }), pole('s3', 3, { owner: 'Electric', clo: '96C', cloSt: 'New' }, { closure: true, closureId: 'HC-9503' })];
const BUILT_CLAMP = ['3-5', '5-7', '6-8', '7-9', '8-10', '9-11', '10-12', '11-13', '12-14', '13-15', '14-16', '18-20', '19-21', '20-22', '23-25'];
const HEADS = ['Pole owner', 'Clamp size', 'Pole height', 'Pole class', 'ODF size', 'Connector', 'Closure', 'Pole details', 'Arm type', 'Guying'];
const PAT = 'DEMO LISTS PAT'; // (beta 7.59, the owner's answers of 16 Dec) a PAT project: its inspection types, a record's defect and pole prefix
const PRECS = [{ id: 'pa1', project: PAT, kind: 'acceptance', element: 'Pole', poleId: 'CC-9601', poleType: 'Concrete', lat: LA0 + 0.001, lon: LO0, created: T0, updated: T0, takenAt: T0, by: JUAN.name, photos: [], details: [],
  defs: [{ id: 'pd1', cat: 'Pole', item: 'Old defect text', sev: 'Minor', notes: '', pid: null, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: JUAN.name, remarks: '' }] },
{ id: 'pa2', project: PAT, kind: 'acceptance', element: 'Pole', poleId: 'OLD-0007', poleType: 'Old type', typeP: 'OLD', lat: LA0 + 0.001, lon: LO0 + 0.0004, created: T0, updated: T0, takenAt: T0, by: JUAN.name, photos: [], details: [], defs: [] }];
let env, ADMIN = null, MOD = null;
const READS = [], reads = () => READS.filter((q) => q.area === '1'); // (the phone's reads of the sheet)
before(async () => { env = await R.start(); ADMIN = await H.makeAdmin(env.browser, env.base, SH); });
after(async () => { if (env) await env.stop(); });

/** The Lists tab: row 1 the names (more: extra columns), then each column's cells as given (blank: ''). */
function setLists(cols, more) {
  const t = SH.tab('Lists'), heads = HEADS.concat(more || []), n = Math.max(t.getLastRow(), 30);
  t.getRange(1, 1, n, Math.max(heads.length, t.getLastColumn())).setValues(Array.from({ length: n }, (_, r) => Array.from({ length: Math.max(heads.length, t.getLastColumn()) }, (_, c) => (r ? (cols[heads[c]] || [])[r - 1] || '' : heads[c] || ''))));
}
/** The online sheet's answers; MOD changes the read answer (a stand-in for what a sheet could send). */
const SHX = { url: SH.url, route: (ctx) => ctx.route(`${SH.url}**`, async (r) => {
  if (SH.net.down) return r.abort();
  const post = r.request().method() === 'POST', q = Object.fromEntries(new URL(r.request().url()).searchParams);
  let out = (post ? SH.gs.doPost({ postData: { contents: r.request().postData() || '' } }) : SH.gs.doGet({ parameter: q })).getContent();
  if (!post) { READS.push(q); if (MOD) { const j = JSON.parse(out); MOD(j, q); out = JSON.stringify(j); } }
  return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out });
}) };
/** A phone (state: what it keeps) with the made-up survey project; its first read of the sheet done when it has a list (o.noRead: not). */
async function phone(state, o) {
  o = o || {};
  const p = await H.open(env.browser, env.base, { records: o.records || RECS, sheet: o.sheet || SHX, state: { sampleDone: true, saveCheck: false, projects: [NAME], project: NAME, zone: 51, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
    meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' } }, ...state } });
  if (state.team && !o.noRead) { await p.page.evaluate(() => window.__polecam.cloudSync(true)).catch(() => {}); await H.until(p.page, () => !!(window.__polecam.S.cloud && window.__polecam.S.cloud.sv), null, 20); }
  return p;
}
/** A record's form opened: its clamp choice (a dropdown or chips) and its closure size, as the form shows them. */
async function form(page, id) {
  await H.closeAll(page); await page.evaluate((x) => window.__polecam.openEditorFor(x), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
  return page.evaluate(() => {
    const sel = document.querySelector('#editor select.boqsel[data-k="clamp"]'), ch = document.querySelector('#editor .chips[data-k="clamp"]'), clo = document.getElementById('cloSzSel');
    const clamp = sel ? { opts: [...sel.options].map((o) => o.value).filter(Boolean), on: sel.value } : ch ? { opts: [...ch.querySelectorAll('.chip')].map((b) => b.textContent), on: ([...ch.querySelectorAll('.chip')].find((b) => b.getAttribute('aria-pressed') === 'true') || {}).textContent || '' } : null;
    return { clamp, clo: clo && !document.getElementById('cloBox').hidden ? { opts: [...clo.options].map((o) => o.value).filter(Boolean), on: clo.value } : null };
  });
}
const of = (page, k) => page.evaluate((x) => [window.__polecam.lists.of(x), window.__polecam.lists.src(x)], k);
async function settings(page) { await H.closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(600); }
const toastSeen = (page, re) => page.evaluate((s) => (window.__toasts || []).some((t) => new RegExp(s).test(t)), re.source);
async function listsPage(page) {
  await settings(page); await page.click('#goAdmin'); await page.waitForTimeout(400);
  await H.until(page, () => !document.getElementById('admHome').hidden || !!document.getElementById('admPin').offsetParent, null, 20);
  if (await page.evaluate(() => !!document.getElementById('admPin').offsetParent)) { await page.fill('#admPin', H.PIN); await page.click('#admUnlock'); }
  await H.until(page, () => !document.getElementById('admHome').hidden, null, 20); await page.click('#admGoLists'); await page.waitForTimeout(600);
}
const listsShown = (page) => page.evaluate(() => ({ info: document.getElementById('admListsInfo').textContent,
  rows: [...document.querySelectorAll('#admListsRows .invrow')].map((r) => `${r.querySelector('b').textContent}: ${r.querySelector('b + span').textContent}`),
  bad: document.getElementById('admListsBad').hidden ? [] : [...document.querySelectorAll('#admListsBad p')].map((p) => p.textContent),
  btns: ['admListsOpen', 'admListsSync', 'admListsCopyRow'].filter((x) => !document.getElementById(x).hidden), hint: document.getElementById('admListsHint').textContent,
  old: document.querySelector('#admBoqBox > summary').textContent, oldOpen: document.getElementById('admBoqBox').open }));

test('the sheet\'s Lists tab: the clamp choice shows exactly its choices (blank cells and repeats dropped); an empty column: the built-in list; Sync now: lists up to date', async () => {
  setLists({ 'Clamp size': ['1-2', '', '3-5', '1-2', ' 3-5 '] });
  MOD = (j) => { if (j.lists) { j.lists.arm = ['Single arm', '', 'single arm', 42, 'X'.repeat(80)]; j.lists.bogus = ['Made-up']; } }; // (what a sheet could send: the phone keeps known lists, strings only, no repeats, 60 characters)
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team });
  try {
    const q = reads().pop();
    assert.equal(q.ls, '1', 'the read asks for the lists');
    assert.deepEqual(await of(page, 'clamp'), [['1-2', '3-5'], 'sheet']);
    assert.deepEqual(await of(page, 'height'), [['7.5m', '9.14m', '10.6m'], 'built'], 'an empty column: the built-in list');
    assert.deepEqual(await of(page, 'arm'), [['Single arm', 'X'.repeat(60)], 'sheet'], 'blanks, repeats and what is not text dropped; 60 characters');
    assert.equal(await page.evaluate(() => 'bogus' in window.__polecam.S.cloud.lists), false, 'a list the phone does not know: not kept');
    assert.equal(await page.evaluate(() => 'listsBad' in window.__polecam.S.cloud || 'sheetLink' in window.__polecam.S.cloud), false, 'a field user: no column names, no sheet address');
    const f = await form(page, 's2');
    assert.deepEqual(f.clamp, { opts: ['1-2', '3-5'], on: '' }, 'the record form: exactly the sheet\'s clamp sizes');
    // Settings: the card says so; Sync now reads again (the same lists: not sent again) and says the lists are up to date
    await settings(page);
    assert.match(await page.evaluate(() => (document.getElementById('coLists').hidden ? '' : document.getElementById('coLists').textContent)), /^Lists from the online sheet, today \d{1,2}:\d\d/);
    const h0 = await page.evaluate(() => window.__polecam.S.cloud.listsH), n0 = READS.length;
    MOD = null; await page.click('#cloudSyncBtn');
    await H.until(page, () => (window.__toasts || []).some((t) => /^Synced: lists up to date$/.test(t)), null, 20);
    assert.ok(READS.length > n0 && reads().pop().lh === h0, 'the read sends the hash of the lists it has');
    assert.deepEqual(await of(page, 'clamp'), [['1-2', '3-5'], 'sheet'], 'the same lists: kept');
    assert.deepEqual(errors, []);
  } finally { MOD = null; await ctx.close(); }
});

test('offline after a read: the sheet\'s lists stay (the card says offline now; Sync now: keeping the lists); a read that fails keeps them too', async () => {
  setLists({ 'Clamp size': ['1-2', '3-5'], Closure: ['12C', '24C'] });
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team });
  try {
    assert.deepEqual(await of(page, 'clamp'), [['1-2', '3-5'], 'sheet']);
    SH.net.down = true; // the sheet does not answer
    assert.equal(await page.evaluate(() => window.__polecam.cloudSync(true)), false);
    assert.deepEqual(await of(page, 'clamp'), [['1-2', '3-5'], 'sheet'], 'a failed read: the lists stay');
    SH.net.down = false;
    await ctx.setOffline(true); await page.waitForTimeout(300);
    await settings(page);
    assert.match(await page.evaluate(() => document.getElementById('coLists').textContent), /^Lists from the online sheet, today \d{1,2}:\d\d.* · offline now$/);
    await page.evaluate(() => { window.__toasts = []; document.getElementById('cloudSyncBtn').click(); });
    await H.until(page, () => (window.__toasts || []).some((t) => /^Offline: keeping the lists from today \d/.test(t)), null, 20);
    const f = await form(page, 's2');
    assert.deepEqual(f.clamp, { opts: ['1-2', '3-5'], on: '' }, 'offline: the form still has the sheet\'s clamp sizes');
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).cloud.lists.clamp), ['1-2', '3-5'], 'kept on the phone');
    assert.deepEqual(errors, []);
  } finally { SH.net.down = false; await ctx.close(); }
});

test('a record whose value is no longer on the list still shows it, chosen', async () => {
  setLists({ 'Clamp size': ['1-2', '3-5'], Closure: ['12C', '24C'] });
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team });
  try {
    const f1 = await form(page, 's1');
    assert.deepEqual(f1.clamp, { opts: ['1-2', '3-5', '8-10'], on: '8-10' }, 'the clamp size 8-10 (no longer on the list) still chosen');
    const f3 = await form(page, 's3');
    assert.ok(f3.clo, 'the closure size shows');
    assert.deepEqual(f3.clo, { opts: ['12C', '24C', '96C'], on: '96C' }, 'the closure size 96C (not on the list) still chosen');
    assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 's1').boq.clamp), '8-10', 'the record keeps its value');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('lists read from another list\'s online sheet are not used', async () => {
  setLists({}); // (this list's own sheet: no lists either)
  const other = { src: 'https://script.google.com/macros/s/DEMO-OTHER-SHEET-0002/exec', at: new Date().toISOString(), name: 'Other', companies: [], admins: [], tasks: [], packs: [], scope: '', strict: false, you: '', sv: '2.43.10',
    lists: { clamp: ['99-99'] }, listsH: 'demo0000demo0000' };
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team, syncMode: 'manual', cloud: other }, { noRead: true });
  try {
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.src), other.src, 'the other sheet\'s answer is on the phone');
    assert.deepEqual(await of(page, 'clamp'), [BUILT_CLAMP, 'built'], 'not used: the built-in list');
    const f = await form(page, 's2');
    assert.deepEqual(f.clamp.opts, BUILT_CLAMP);
    await settings(page);
    assert.equal(await page.evaluate(() => document.getElementById('coLists').hidden), true, 'no "Lists from the online sheet"');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Admin settings › Dropdown lists: when read, each list\'s count and where it comes from, Copy these lists into the sheet while it is empty, a column that is no list\'s with "Did you mean"', async () => {
  setLists({});
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await listsPage(page);
    let s = await listsShown(page);
    assert.match(s.info, /^Read from the online sheet at .+\.$/);
    assert.deepEqual(s.rows.slice(0, 3), ['Pole owner: 4 choices · built-in list', 'Clamp size: 15 choices · built-in list', 'Pole height: 3 choices · built-in list']);
    assert.equal(s.rows.length, 20, 'the ten lists, the inspection types, the extra pole prefixes and the eight categories of this list\'s checklist');
    assert.deepEqual(s.btns, ['admListsOpen', 'admListsSync', 'admListsCopyRow'], 'Open the online sheet, Read the sheet now, Copy these lists into the sheet (the tab is empty)');
    assert.equal(s.hint, 'Empty column: the built-in list. Blank cells and repeats are dropped. Old records keep their values.');
    assert.deepEqual([s.old, s.oldOpen], ['Lists kept in the company list (used when the sheet\'s column is empty)', false], 'the old boxes: folded under them');
    assert.deepEqual(s.bad, []);
    // Copy these lists into the sheet: the lists the phones use today, written in the tab; read again
    await page.click('#admListsCopy');
    await H.until(page, () => (window.__toasts || []).some((t) => /^19 lists copied into the online sheet's Lists tab$/.test(t)), null, 30); // (the ten, the inspection types, the eight categories with defects; no extra pole prefix to copy)
    const t = SH.tab('Lists'), V = t.getRange(1, 1, 20, 10).getDisplayValues(), col = (n) => V.slice(1).map((r) => r[HEADS.indexOf(n)]).filter(Boolean);
    assert.deepEqual(col('Clamp size'), BUILT_CLAMP, 'the built-in clamp sizes in the sheet');
    await H.until(page, () => /from the sheet/.test(document.getElementById('admListsRows').textContent), null, 20);
    s = await listsShown(page);
    assert.equal(s.rows[1], 'Clamp size: 15 choices · from the sheet');
    assert.deepEqual(s.btns, ['admListsOpen', 'admListsSync'], 'no Copy once the tab has choices');
    // the sheet edited: one clamp size more, a column with a misspelt list name and one that is no list's
    setLists({ 'Clamp size': ['1-2', '3-5', '5-7'] }, ['Pole hieght', 'Remarks']);
    await page.click('#admListsSync');
    await H.until(page, () => !document.getElementById('admListsBad').hidden, null, 20);
    s = await listsShown(page);
    assert.equal(s.rows[1], 'Clamp size: 3 choices · from the sheet');
    assert.equal(s.rows[0], 'Pole owner: 4 choices · built-in list', 'an empty column: the built-in list');
    assert.deepEqual(s.bad, ['“Pole hieght” is not a list name, so phones ignore it. Did you mean “Pole height”?', '“Remarks” is not a list name, so phones ignore it.']);
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.sheetLink), 'https://docs.google.com/spreadsheets/d/TEST-SPREADSHEET/edit', 'Open the online sheet: the sheet\'s address');
    assert.ok(await toastSeen(page, /^Synced: lists up to date$/), 'Read the sheet now');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('no lists in the answer (an older script, v2.43.9): the lists kept in the company list apply, and Dropdown lists says to update the script', async () => {
  const gs9 = SH.env.load(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.9.gs'));
  const S9 = { url: SH.url, route: (ctx) => ctx.route(`${SH.url}**`, async (r) => { const post = r.request().method() === 'POST', q = Object.fromEntries(new URL(r.request().url()).searchParams);
    const out = post ? gs9.doPost({ postData: { contents: r.request().postData() || '' } }) : gs9.doGet({ parameter: q }); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out.getContent() }); }) };
  setLists({ 'Clamp size': ['1-2', '3-5'] });
  let team = null;
  { // the admin keeps two clamp sizes in the company list and sends them (version 2)
    const { ctx, page, errors } = await phone(ADMIN, { sheet: S9 });
    try {
      assert.equal(await page.evaluate(() => window.__polecam.S.cloud.sv), '2.43.9');
      assert.equal(await page.evaluate(() => 'lists' in window.__polecam.S.cloud), false, 'no lists in the answer');
      await listsPage(page);
      assert.equal((await listsShown(page)).info, 'Update the online sheet\'s script to v2.43.10 to keep these lists in the sheet.');
      await page.evaluate(() => { document.getElementById('admBoqBox').open = true; }); await page.waitForTimeout(200);
      await page.fill('#admBoqClamp', '5-7\n6-8'); await page.waitForTimeout(300);
      await page.click('#admSave'); await H.until(page, () => window.__polecam.S.team.rev === 2, null, 30);
      await H.until(page, () => !document.getElementById('askBox').hidden, null, 20); await H.answer(page, 'OK');
      await listsPage(page);
      assert.equal((await listsShown(page)).rows[1], 'Clamp size: 2 choices · from the company list');
      team = await page.evaluate(() => window.__polecam.S.team);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
  const { ctx, page, errors } = await phone({ user: JUAN, team }, { sheet: S9 });
  try {
    assert.deepEqual(await of(page, 'clamp'), [['5-7', '6-8'], 'company'], 'the company list\'s clamp sizes');
    assert.deepEqual((await form(page, 's2')).clamp, { opts: ['5-7', '6-8'], on: '' });
    await settings(page);
    assert.equal(await page.evaluate(() => document.getElementById('coLists').hidden), true, 'no "Lists from the online sheet"');
    await page.evaluate(() => { window.__toasts = []; document.getElementById('cloudSyncBtn').click(); });
    await H.until(page, () => (window.__toasts || []).some((t) => t === 'Online sheet read'), null, 20);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the Lists tab\'s inspection types, extra pole prefixes and deficiency checklist: the project\'s types, the pole types, the defect form; a value no longer on a list stays; kept when a read fails', async () => {
  setLists({ 'Inspection types': ['Physical', 'Fiber test', 'physical'], 'Extra pole prefixes': ['MER Meralco pole', 'CC Concrete again'], 'Deficiency: Pole': ['Pole cracked', 'Pole leaning'], 'Deficiency: Manhole': ['Cover broken'] },
    ['Inspection types', 'Extra pole prefixes', 'Deficiency: Pole', 'Deficiency: Manhole']);
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team, projects: [NAME, PAT], project: PAT,
    meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' }, [PAT]: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', inspTypes: ['Physical', 'Grounding'] } } }, { records: RECS.concat(PRECS) });
  try {
    assert.deepEqual(await of(page, 'insp'), [['Physical', 'Fiber test'], 'sheet'], 'the inspection types of the sheet (a repeat dropped)');
    assert.deepEqual(await of(page, 'prefix'), [['MER Meralco pole'], 'sheet'], 'the extra pole prefixes of the sheet (a built-in one not added again)');
    assert.ok(await page.evaluate(() => window.__polecam.poleTypes().some((t) => t.p === 'MER' && t.n === 'Meralco pole')), 'MER is a pole type');
    const D = await page.evaluate(() => { const L = window.__polecam.lists; return { pole: L.defects().Pole, man: L.defects().Manhole, src: ['Pole', 'Manhole', 'NAP'].map((c) => L.defSrc(c)), cats: L.cats('Pole') }; });
    assert.deepEqual(D.pole, ['Pole cracked', 'Pole leaning'], 'the sheet\'s Pole defects replace the list\'s');
    assert.deepEqual(D.man, ['Cover broken'], 'a category only the sheet has');
    assert.deepEqual(D.src, ['sheet', 'sheet', 'built'], 'NAP: the company list\'s (the built-in defects)');
    assert.deepEqual(D.cats, ['Pole', 'Cable / strand', 'MLoop', 'NAP', 'Closure', 'Manhole', 'Other'], 'a pole\'s categories: Manhole before Other');
    // the PAT project: its inspection types: the sheet's, and Grounding (ticked before, no longer on the list) stays ticked
    await H.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#mTypes .chip')].map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? ' (ticked)' : ''}`)),
      ['Physical (ticked)', 'Fiber test', 'Grounding (ticked)']);
    // the defect form: the sheet's defects; the record keeps its defect
    await H.closeAll(page); await page.evaluate(() => window.__polecam.openEditorFor('pa1')); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
    assert.match(await page.evaluate(() => document.getElementById('defList').textContent), /Old defect text/, 'the record\'s defect, no longer on the checklist, is still listed');
    await page.evaluate(() => document.getElementById('addDefBtn').click()); await page.waitForTimeout(400);
    const chips = async (cat) => { await page.selectOption('#defCatSel', cat); await page.waitForTimeout(200); if (await page.evaluate(() => document.getElementById('defItems').hidden)) await page.click('#defItemsBtn');
      return page.evaluate(() => [...document.querySelectorAll('#defItems .chip')].map((b) => b.textContent)); };
    assert.deepEqual(await page.evaluate(() => [...document.getElementById('defCatSel').options].map((o) => o.value)), D.cats, 'the categories offered');
    assert.deepEqual(await chips('Pole'), ['Pole cracked', 'Pole leaning']);
    assert.deepEqual(await chips('Manhole'), ['Cover broken']);
    assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'pa1').defs[0].item), 'Old defect text');
    await page.evaluate(() => document.getElementById('defCancel').click());
    // a pole of a prefix no longer on any list keeps its type and prefix
    await H.closeAll(page); await page.evaluate(() => window.__polecam.openEditorFor('pa2')); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
    assert.deepEqual(await page.evaluate(() => { const t = document.getElementById('typeSel'); return [t.value, [...t.options].some((o) => o.value === 'Old type')]; }), ['Old type', true], 'the record keeps its pole type');
    assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'pa2').typeP), 'OLD');
    // a read that fails: the lists stay (kept on the phone)
    await H.closeAll(page);
    SH.net.down = true;
    assert.equal(await page.evaluate(() => window.__polecam.cloudSync(true)), false);
    assert.deepEqual([await of(page, 'insp'), await of(page, 'prefix')], [[['Physical', 'Fiber test'], 'sheet'], [['MER Meralco pole'], 'sheet']]);
    assert.deepEqual(await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('polecam.settings')).cloud.lists; return [c.insp, c.prefix, c.defects]; }),
      [['Physical', 'Fiber test'], ['MER Meralco pole', 'CC Concrete again'], { Pole: ['Pole cracked', 'Pole leaning'], Manhole: ['Cover broken'] }], 'kept on the phone');
    assert.deepEqual(errors, []);
  } finally { SH.net.down = false; await ctx.close(); }
});

test('Dropdown lists (admin): the inspection types, the extra pole prefixes and a row per deficiency category with where each comes from; a "Deficiency:" column without a category, a misspelt one and a prefix the phones cannot read are named; Copy writes them too', async () => {
  setLists({});
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await listsPage(page);
    let s = await listsShown(page);
    assert.deepEqual(s.rows.slice(10), ['Inspection types: 3 choices · built-in list', 'Extra pole prefixes: none · built-in list', 'Deficiency: Pole: 5 defects · built-in list', 'Deficiency: Cable / strand: 5 defects · built-in list',
      'Deficiency: MLoop: 4 defects · built-in list', 'Deficiency: NAP: 5 defects · built-in list', 'Deficiency: Closure: 4 defects · built-in list', 'Deficiency: ODF: 4 defects · built-in list', 'Deficiency: ODC: 5 defects · built-in list',
      'Deficiency: Rack: 4 defects · built-in list']);
    await page.click('#admListsCopy');
    await H.until(page, () => (window.__toasts || []).some((t) => /^19 lists copied into the online sheet's Lists tab$/.test(t)), null, 30);
    const t = SH.tab('Lists'), w = t.getLastColumn(), V = t.getRange(1, 1, 20, w).getDisplayValues(), col = (n) => V.slice(1).map((r) => r[V[0].indexOf(n)]).filter(Boolean);
    assert.deepEqual(col('Inspection types'), ['Physical', 'Grounding', 'Electrical / Optical'], 'the inspection types in the sheet');
    assert.deepEqual(col('Deficiency: NAP').length, 5, 'a column per category with its defects');
    assert.equal(V[0].includes('Deficiency: Other'), false, 'a category with no defects: no column written');
    await H.until(page, () => /Inspection types 3 choices · from the sheet/.test(document.getElementById('admListsRows').textContent), null, 20);
    // the sheet edited: one inspection type, the Pole defects, prefixes (one the phones cannot read, FDU), a "Deficiency:" column without a category, a misspelt one
    setLists({ 'Inspection types': ['Physical'], 'Deficiency: Pole': ['Pole cracked'], 'Extra pole prefixes': ['MER Meralco pole', 'FDU Not a pole', '9X'], 'Deficiency:': ['x'], 'Deficiency Pole': ['y'] },
      ['Inspection types', 'Extra pole prefixes', 'Deficiency: Pole', 'Deficiency:', 'Deficiency Pole']);
    await page.click('#admListsSync');
    await H.until(page, () => /Inspection types 1 choice · from the sheet/.test(document.getElementById('admListsRows').textContent), null, 20);
    s = await listsShown(page);
    assert.deepEqual(s.rows.slice(10, 14), ['Inspection types: 1 choice · from the sheet', 'Extra pole prefixes: 1 prefix · from the sheet', 'Deficiency: Pole: 1 defect · from the sheet', 'Deficiency: Cable / strand: 5 defects · built-in list']);
    assert.deepEqual(s.bad, ['“Deficiency:” has no category, so phones ignore it. Write the category after it, e.g. “Deficiency: Pole”.', '“Deficiency Pole” is not a list name, so phones ignore it. Did you mean “Deficiency: Pole”?',
      '“FDU Not a pole” (Extra pole prefixes) is not used: a prefix is 2 to 6 letters, then a name (FDU and the built-in CC, WP, SP, GT, BT are not added again).', '“9X” (Extra pole prefixes) is not used: a prefix is 2 to 6 letters, then a name (FDU and the built-in CC, WP, SP, GT, BT are not added again).']);
    // the company list's own boxes say which of them the sheet overrides now
    assert.deepEqual(await page.evaluate(() => ['admInspSheet', 'admPrefSheet', 'admDefSheet'].map((id) => (document.getElementById(id).hidden ? '' : document.getElementById(id).textContent))), [
      'The online sheet’s Lists tab has inspection types: phones use those (Dropdown lists). This box applies when that column is empty.',
      'The online sheet’s Lists tab has extra pole prefixes: phones use those (Dropdown lists). This box applies when that column is empty.',
      'The online sheet’s Lists tab has defects for Pole: phones use those for that category (Dropdown lists).']);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
