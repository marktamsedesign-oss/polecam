/* What the owner saw (24 Dec 2026, on beta 7.72): "i do not see any Network type selection, version and nap size? please check" (New project, before a
   Task is chosen, and on a Survey) and "i do not see any 'Projects → ODN network → Auto design'" (it stood only at the foot of the project's details).
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   The rule it guards:
   - New project: Network type stands above Task from the start, with ODN's version and NAP size under it once ODN is chosen; PAT, Defects and FAT have none;
   - Projects: the open ODN task has two buttons under its row, ODN network and Auto design; its menu (right-click, or ⋯) has them too, with Link like a
     planner; a CORE or ACCESS task has none of them;
   - on a phone the open task's card has them on its ODN network row (Open, Auto design), 44 px to tap and inside the screen.
   Every name, number and place is made up. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const pane = async (page) => { await R.closeAll(page); if (await page.evaluate(() => !document.querySelector('#ppRows') || document.querySelector('#ppRows').offsetParent === null)) await page.click('#projectBtn'); await page.waitForTimeout(400); };
const btns = (page, at) => page.evaluate((q) => [...document.querySelectorAll(`${q} button`)].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: Math.round(r.height), in: r.left >= 0 && r.right <= innerWidth + 0.5, odn: b.dataset.odn || '' }; }), at);
const words = (page) => page.evaluate(() => [...document.querySelectorAll('#pfMenu button')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()));
const odnPage = (page) => page.waitForFunction(() => [...document.querySelectorAll('[data-odl="auto"]')].some((e) => e.offsetParent), null, { timeout: 10000 }), proposal = (page) => page.waitForFunction(() => window.__polecam.odn.design() && !document.getElementById('odlCard').hidden, null, { timeout: 20000 });
/** A made-up town as an ODN task (its roads answered from here), and a CORE task. */
async function town(dev) {
  const I = W.nap(W.town({ nx: 2, ny: 1 }), ['s1_2', 's2_2']), L = W.toApp(I, 'DEMO TOWN'), v = await env.open({ dev, user: R.JUAN, project: 'DEMO TOWN', projects: { 'DEMO TOWN': { recs: L.recs, meta: L.meta }, 'DEMO CORE': N.lineProject('DEMO CORE', 'L12', 0.3, { net: 'core' }) } });
  await v.page.route('**/api/interpreter', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(W.osm(I)) })); await N.synced(v.page); return v;
}

test('New project: the network type is there before a Task is chosen; ODN shows its version and NAP size', async () => {
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { 'DEMO BEFORE': { recs: R.poles('DEMO BEFORE', 2), meta: { mode: 'survey', purpose: 'As-plan' } } } });
  try {
    await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300); assert.equal(await N.shown(page, 'npNetBox'), true, 'as the form opens, before any detail (beta 7.74)'); await page.fill('#npName', 'DEMO NEW'); await page.waitForTimeout(300);
    assert.equal(await N.shown(page, 'npNetBox'), true, 'before anything is chosen'); assert.equal(await N.shown(page, 'npOdnRows'), false);
    assert.ok(await page.evaluate(() => document.getElementById('npNetBox').getBoundingClientRect().top < document.getElementById('npCatCards').getBoundingClientRect().top), 'above Task'); assert.equal(await page.evaluate(() => { const L = [...document.querySelectorAll('#newProj .npform .field')].filter((e) => e.offsetHeight).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top); return L[0].id; }), 'npNetBox', 'the first of the form, before Territory (beta 7.74)');
    await page.click('#npNetChips [data-v="odn"]'); await page.waitForTimeout(200); assert.equal(await N.shown(page, 'npOdnRows'), true); assert.deepEqual(await N.chips(page, 'npOdnNap'), ['1 × 1:16*', '2 × 1:8', '1 × 1:8']);
    await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200); assert.deepEqual([await N.shown(page, 'npNetBox'), await N.shown(page, 'npOdnRows')], [true, true], 'a Survey: as chosen'); assert.ok((await N.chips(page, 'npNetChips')).includes('ODN*'));
    await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200); assert.deepEqual([await N.shown(page, 'npNetNone'), await N.shown(page, 'npOdnRows'), await page.evaluate(() => document.querySelectorAll('#npNetChips .chip:not([disabled])').length)], [true, false, 0], 'PAT has none'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('Projects on a computer: ODN network and Auto design under the open ODN task, and in its menu; a CORE task has none', async () => {
  const { page, errors, ctx } = await town(R.COMPUTER);
  try {
    await pane(page); const b = await btns(page, '.pp-odn'); assert.deepEqual(b.map((x) => x.t), ['ODN network', 'Auto design']); assert.ok(b.every((x) => x.in), 'inside the screen');
    await page.click('.pp-odn [data-odn="open"]'); await odnPage(page);
    await pane(page); await page.click('#ppRows .pp-row.on .pp-name', { button: 'right' }); await page.waitForTimeout(300); const menu = await words(page); for (const w of ['ODN network…', 'Auto design…', 'Link like a planner…']) assert.ok(menu.includes(w), `${w} in ${menu}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); await pane(page); await page.click('.pp-odn [data-odn="auto"]'); await proposal(page); await page.click('#odlNo');
    await R.openProject(page, 'DEMO CORE'); await pane(page); assert.deepEqual(await btns(page, '.pp-odn'), [], 'a CORE task has none'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('Projects on a phone: Open and Auto design on the task\'s ODN network row, 44 px to tap; a CORE task has none', async () => {
  const { page, errors, ctx } = await town(R.PHONE), list = async () => { await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.waitForTimeout(400); };
  try {
    await list(); const b = await btns(page, '#curCef .cefrow'); assert.deepEqual(b.filter((x) => x.odn).map((x) => x.t), ['Open', 'Auto design']); assert.ok(b.every((x) => x.in && x.h >= 44), JSON.stringify(b));
    await page.click('#curCef [data-odn="open"]'); await odnPage(page); await list(); await page.click('#curCef [data-odn="auto"]'); await proposal(page); await page.click('#odlNo');
    await R.openProject(page, 'DEMO CORE'); await list(); assert.deepEqual((await btns(page, '#curCef .cefrow')).filter((x) => x.odn), [], 'a CORE task has none'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
