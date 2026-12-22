/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/pane-ticks-overlay.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B11): a tick on every task row and every project folder (all its tasks; part ticked shows a dash), on a phone and a
   computer. A tick only shows: the task is drawn faded on the map, in its own colour, view only, with a small legend of what is shown; it is
   never opened (S.project stays, no Drawing, CEF plan or splicing). From zoom 12 its spans, from 15 its poles too, as the computer's pane draws
   another project. A phone: the Projects heading's map button says how many are ticked and opens the map on them; at most 10 at once (the 11th
   is said). Ticks are kept on the phone (a reload keeps them). On a computer the pane's heading tick (#ppSel), Show all and Hide all still work,
   and the folders' ticks follow them. (The Globe view's hide of the working project is guarded by its own tests.)
   No page errors. Uses isolated browser profiles and a local HTTP server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fsp = require('node:fs/promises');
const path = require('node:path');
const A = require('./_app.cjs');

const SHOTS = process.env.SHOTS_DIR || '';
let env;
before(async () => { env = await A.start(); });
after(async () => { if (env) await env.stop(); });

const F = 'DEMOTCK_S31_PLA31_FOXTROT', G = 'DEMOCAP_S32_PLA32_GOLF';
const SF = (p, s, l, n) => [['Project Name', p], ['Serial Number', s], ['PLA ID', l], ['Site name', n]];
const N = { plan: `${F}_ASPLAN`, built: `${F}_ASBUILT`, pat: `${F}_PAT` };
const GN = Array.from({ length: 11 }, (_, i) => `${G}_ASPLAN${i ? i + 1 : ''}`);
const OTHER = 'DEMO OTHER SURVEY';
function data() {
  const surv = (name, tag, la, purpose) => { const recs = A.poles(name, 3, { tag, la }); return { recs, meta: { mode: 'survey', purpose, siteFields: SF('DEMOTCK', 'S31', 'PLA31', 'FOXTROT'), territory: 'T6', links: A.row(recs) } }; };
  const P = {
    [N.plan]: surv(N.plan, 'tkpln', 7.1046, 'As-plan'),
    [N.built]: surv(N.built, 'tkblt', 7.1050, 'As-built'),
    [N.pat]: { recs: A.poles(N.pat, 1, { tag: 'tkpat', la: 7.1054 }).map((r) => ({ ...r, status: undefined, details: [], defs: [] })), meta: { mode: 'acceptance', stage: 'PAT', siteFields: SF('DEMOTCK', 'S31', 'PLA31', 'FOXTROT'), territory: 'T6' } },
    [OTHER]: { recs: A.poles(OTHER, 1, { tag: 'tkoth', la: 7.30 }), meta: { mode: 'survey', purpose: 'As-plan' } },
  };
  GN.forEach((n, i) => { P[n] = { recs: A.poles(n, 1, { tag: `tkg${String(i).padStart(2, '0')}`, la: 7.1060 + i * 0.0002 }), meta: { mode: 'survey', purpose: 'As-plan', siteFields: SF('DEMOCAP', 'S32', 'PLA32', 'GOLF'), territory: 'T6' } }; });
  return P;
}
const PHONE = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true };
async function open(dev) {
  const o = await env.open({ projects: data(), project: OTHER, dev: dev || PHONE });
  await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  return o;
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
async function openProjects(page) { await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }
const fid = (page, name) => page.evaluate((n) => (window.__polecam.pfold.list().find((f) => f.name === n) || {}).id || '', name);
const taskTick = (box, name) => (box === 'taskList' ? `#taskList .taskcard[data-name="${name}"] input.pf-tk` : `#ppRows .pp-row[data-name="${name}"] input.pf-tk`);
const foldTick = async (page, box, name) => `#${box} [data-pf="f:${await fid(page, name)}"] input.pf-tk`;
const tickOf = (page, sel) => page.evaluate((q) => { const c = document.querySelector(q); return c ? (c.indeterminate ? 'part' : c.checked ? 'on' : 'off') : null; }, sel);
const shown = (page) => page.evaluate(() => Object.keys(window.__polecam.S.pane.show || {}).filter((k) => window.__polecam.S.pane.show[k]).sort());
const overlay = (page) => page.evaluate(() => window.__polecam.pfAuto.overlay());
const legend = (page) => page.evaluate(() => { const d = document.getElementById('ppLegend'); return !d || d.hidden ? null : { rows: [...d.querySelectorAll('.pp-lg')].map((x) => x.textContent), far: !!d.querySelector('em') }; });
const mapBtn = (page) => page.evaluate(() => { const b = document.getElementById('pfMapBtn'); return b.hidden ? null : b.querySelector('b').textContent; });
const nothingOpened = async (page) => assert.deepEqual(await page.evaluate(() => [window.__polecam.S.project, document.getElementById('drawing').hidden]), [OTHER, true], 'nothing opened: the open task stays, no Drawing');
const zoom = async (page, z) => { await page.evaluate((zz) => { const m = window.__polecam.map; m.setView([7.1052, 125.6014], zz, { animate: false }); }, z); await page.waitForTimeout(500); };

test('a phone: a task\'s tick and a folder\'s tick show them faded on the map, never open them; the map button; the zoom limits; at most 10; kept after a reload', async () => {
  const { ctx, page, errors } = await open();
  try {
    await openProjects(page);
    assert.equal(await mapBtn(page), null, 'no tick: no map button');
    assert.equal(await page.evaluate((q) => { const c = document.querySelector(q); const r = c.parentElement.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }, taskTick('taskList', N.built)), true, 'a 44 px tick on the task row');
    await page.click(taskTick('taskList', N.built)); await page.waitForTimeout(300);
    await nothingOpened(page);
    assert.equal(await page.evaluate(() => !document.getElementById('projects').hidden), true, 'Projects stays open');
    assert.deepEqual(await shown(page), [N.built]);
    assert.equal(await tickOf(page, await foldTick(page, 'taskList', F)), 'part', 'its folder: part ticked (a dash)');
    assert.equal(await mapBtn(page), '1', 'the map button: 1');
    await page.click(await foldTick(page, 'taskList', F)); await page.waitForTimeout(300);
    assert.deepEqual(await shown(page), [N.built, N.pat, N.plan].sort(), 'the folder\'s tick: every task of it');
    assert.equal(await tickOf(page, await foldTick(page, 'taskList', F)), 'on');
    for (const n of Object.values(N)) assert.equal(await tickOf(page, taskTick('taskList', n)), 'on', `${n} ticked`);
    assert.equal(await mapBtn(page), '3');
    await nothingOpened(page);
    await shot(page, 'ticks-phone-list');
    // the map button: the map on them; each faded in its own colour (spans and poles), with the legend
    await page.click('#pfMapBtn'); await until(page, () => document.getElementById('projects').hidden, null, 10); await page.waitForTimeout(600);
    let o = await overlay(page);
    assert.equal(o.filter((x) => x.kind === 'span').length, 4, 'the two surveys\' spans');
    assert.equal(o.filter((x) => x.kind === 'pole').length, 7, 'and their poles');
    assert.ok(o.every((x) => x.op < 1), 'faded');
    const cols = await page.evaluate((L) => L.map((n) => window.__polecam.pfAuto.color(n)), Object.values(N));
    assert.deepEqual([...new Set(o.map((x) => x.col))].sort(), [...new Set(cols)].sort(), 'each in its own colour');
    let lg = await legend(page);
    assert.deepEqual(lg.rows.sort(), [`As-Built · ${F}`, `As-Plan · ${F}`, `PAT · ${F}`], 'the legend says what is shown'); assert.equal(lg.far, false);
    await nothingOpened(page);
    await shot(page, 'ticks-phone-map');
    // the zoom limits: far out nothing (the legend says to zoom in); from 12 the spans; from 15 the poles too
    await zoom(page, 11); o = await overlay(page); assert.equal(o.length, 0, 'zoom 11: nothing'); lg = await legend(page); assert.equal(lg.far, true, 'zoom in to see them');
    await zoom(page, 13); o = await overlay(page); assert.deepEqual([o.filter((x) => x.kind === 'span').length, o.filter((x) => x.kind === 'pole').length], [4, 0], 'zoom 13: the spans');
    await zoom(page, 16); o = await overlay(page); assert.deepEqual([o.filter((x) => x.kind === 'span').length, o.filter((x) => x.kind === 'pole').length], [4, 7], 'zoom 16: the poles too');
    // at most 10 on a phone: GOLF's 11 tasks ticked: 7 more, the rest said
    await openProjects(page);
    await page.click(await foldTick(page, 'taskList', G)); await page.waitForTimeout(400);
    assert.equal((await shown(page)).length, 10, 'at most 10 at once');
    assert.ok((await A.said(page)).some((t) => /^At most 10 tasks on the map at once on a phone/.test(t)), JSON.stringify(await A.said(page)));
    assert.equal(await tickOf(page, await foldTick(page, 'taskList', G)), 'part');
    assert.equal(await mapBtn(page), '10');
    const ten = await shown(page);
    // a reload keeps them
    await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    assert.deepEqual(await shown(page), ten, 'the ticks kept on the phone');
    await openProjects(page);
    assert.equal(await tickOf(page, await foldTick(page, 'taskList', F)), 'on'); assert.equal(await mapBtn(page), '10');
    await page.click(await foldTick(page, 'taskList', F)); await page.waitForTimeout(300);
    assert.equal((await shown(page)).length, 7, 'unticked: its tasks off the map'); assert.equal(await tickOf(page, await foldTick(page, 'taskList', F)), 'off');
    await nothingOpened(page);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a computer: the pane\'s ticks and its folders\' ticks agree; #ppSel, Show all and Hide all still work', async () => {
  const { ctx, page, errors } = await open({ viewport: { width: 1366, height: 900 } });
  try {
    await page.waitForSelector('#ppRows .pf-row', { timeout: 20000 });
    const ft = await foldTick(page, 'ppRows', F);
    assert.equal(await tickOf(page, ft), 'off');
    await page.click(taskTick('ppRows', N.plan)); await page.waitForTimeout(300);
    assert.equal(await tickOf(page, ft), 'part', 'a task ticked in the pane: its folder part ticked');
    await nothingOpened(page);
    await page.click(ft); await page.waitForTimeout(300);
    assert.deepEqual(await shown(page), [N.built, N.pat, N.plan].sort(), 'the folder\'s tick: every task of it (no cap on a computer)');
    await zoom(page, 16); assert.equal((await overlay(page)).length, 11);
    await page.click(await foldTick(page, 'ppRows', G)); await page.waitForTimeout(300);
    assert.equal((await shown(page)).length, 14, 'a computer: no cap');
    await shot(page, 'ticks-computer');
    // #ppSel: untick: none shown; the folders' ticks follow
    await page.evaluate(() => { const c = document.getElementById('ppSel'); c.checked = false; c.dispatchEvent(new Event('change')); }); await page.waitForTimeout(400);
    assert.deepEqual(await shown(page), [], '#ppSel unticked: none'); assert.equal(await tickOf(page, await foldTick(page, 'ppRows', F)), 'off');
    assert.equal((await overlay(page)).length, 0);
    await page.evaluate(() => document.getElementById('ppAll').click()); await page.waitForTimeout(400);
    assert.equal((await shown(page)).length, 14, 'Show all: every task'); assert.equal(await tickOf(page, await foldTick(page, 'ppRows', F)), 'on'); assert.equal(await tickOf(page, await foldTick(page, 'ppRows', G)), 'on');
    await page.evaluate(() => document.getElementById('ppNone').click()); await page.waitForTimeout(400);
    assert.deepEqual(await shown(page), [], 'Hide all: none');
    await nothingOpened(page);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
