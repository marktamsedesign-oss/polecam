/* Regression test (the owner's ODN prompts, session 2, D1). What was asked: New project and Project details have a network type, CORE, ACCESS or
   ODN; it is kept in the project (meta.net). A project made before has none kept and is an ACCESS project, as it was: nothing is written on it
   until the user chooses. PAT, Defects and FAT have no network type. The cable ID on the splicing page has the type's letter in its example (C,
   A; ODN's D comes later) and an ID typed by the template is checked: said, one tap to put it right, never blocked.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('New project: CORE, ACCESS (chosen to start with) and ODN; kept in the project; PAT has none; changed in Project details', async () => {
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { 'DEMO BEFORE': { recs: R.poles('DEMO BEFORE', 2), meta: { mode: 'survey', purpose: 'As-plan' } } } });
  try {
    await R.openProject(page, 'DEMO BEFORE'); await N.openDetails(page);
    assert.equal(await page.inputValue('#curNet'), 'access', 'a project made before: ACCESS'); assert.equal((await R.metaOf(page, 'DEMO BEFORE')).net, undefined, 'and nothing written on it');
    const seen = await N.newProject(page, { name: 'DEMO CORE', net: 'core', see: async (p) => ({ net: await N.chips(p, 'npNetChips'), odn: await N.shown(p, 'npOdnRows') }) });
    assert.deepEqual(seen, { net: ['CORE*', 'ACCESS', 'ODN'], odn: false }); assert.equal((await R.metaOf(page, 'DEMO CORE')).net, 'core');
    await N.newProject(page, { name: 'DEMO ACCESS', net: 'access' }); const a = await R.metaOf(page, 'DEMO ACCESS'); assert.equal(a.net, 'access'); assert.equal(a.odn, undefined, 'no ODN settings on an ACCESS project');
    await N.newProject(page, { name: 'DEMO ODN', net: 'odn' }); const o = await R.metaOf(page, 'DEMO ODN'); assert.equal(o.net, 'odn'); assert.deepEqual(o.odn, { ver: 2, nap: 16, ord: 1 }); /* (beta 7.80, ord: its NAPs are numbered along the route) */
    const pat = await N.newProject(page, { name: 'DEMO PAT', cat: 'PAT', see: async (p) => ({ chips: await N.chips(p, 'npNetChips'), off: await p.evaluate(() => [...document.querySelectorAll('#npNetChips .chip')].every((b) => b.disabled)), say: await N.shown(p, 'npNetNone'), odn: await N.shown(p, 'npOdnRows') }) }); assert.deepEqual(pat, { chips: ['CORE!', 'ACCESS!', 'ODN!'], off: true, say: true, odn: false }, 'PAT: no network type asked (since beta 7.74 the row stays, with nothing to choose)'); assert.equal((await R.metaOf(page, 'DEMO PAT')).net, undefined);
    await R.openProject(page, 'DEMO BEFORE'); await N.openDetails(page); await page.selectOption('#curNet', 'odn'); await page.waitForTimeout(300);
    assert.equal((await R.metaOf(page, 'DEMO BEFORE')).net, 'odn', 'changed in Project details'); assert.equal(await N.shown(page, 'curOdnRows'), true, 'its ODN rows shown');
    await page.selectOption('#curNet', 'access'); await page.waitForTimeout(300); assert.equal((await R.metaOf(page, 'DEMO BEFORE')).net, 'access'); assert.equal(await N.shown(page, 'curOdnRows'), false);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the splicing page: the cable ID\'s example has the network type\'s letter; a typed ID is checked, one tap puts it right, a name of the user\'s own is left alone', async () => {
  const mk = (n, net) => N.lineProject(n, 'L12', 0.6, { net }, 'DEMO SITE B');
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { 'DEMO C': mk('DEMO C', 'core'), 'DEMO O': mk('DEMO O', 'odn') } });
  try {
    const cable = async (name) => {
      await R.openProject(page, name); await page.evaluate(() => { window.__polecam.splice.open(); });
      let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
      await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 }); await page.waitForTimeout(800);
      await fr.evaluate(() => window.UI.openPanel('cab:df1')); await fr.waitForSelector('#cidIn'); return fr;
    };
    let fr = await cable('DEMO C'); const eg = () => fr.evaluate(() => document.getElementById('cidIn').placeholder); const y = String(new Date().getFullYear()).slice(-2);
    assert.equal(await eg(), `e.g. 12C7Y${y}-00001`, 'CORE: C');
    const type = async (v) => { await fr.fill('#cidIn', v); await fr.press('#cidIn', 'Enter'); await page.waitForTimeout(900); return fr.evaluate(() => ({ v: document.getElementById('cidIn').value, say: [...document.querySelectorAll('#cidChk span')].map((e) => e.textContent), fix: (document.querySelector('#cidChk button') || {}).textContent || '' })); };
    assert.deepEqual(await type('24A7Y25-1'), { v: '24A7Y25-1', say: ['It says 24C; the cable is 12C', 'Its letter is A; a CORE project\'s is C', 'The number of the year is five digits (00001)'], fix: 'Use 12C7Y25-00001' }, 'said, and kept as typed');
    await fr.click('#cidChk button'); await page.waitForTimeout(900);
    assert.deepEqual(await fr.evaluate(() => [document.getElementById('cidIn').value, !!document.getElementById('cidChk')]), ['12C7Y25-00001', false], 'one tap puts it right');
    assert.deepEqual(await type('MY OWN CABLE'), { v: 'MY OWN CABLE', say: [], fix: '' }, 'a name of the user\'s own: nothing said');
    /* an ODN project has its own splicing page (modules/odn/splice.html, session 8): its cable IDs in one folded list, checked the same way, with one Undo each, and written on the RUN */
    await R.closeAll(page); await R.openProject(page, 'DEMO O'); await page.evaluate(() => { window.__polecam.splice.open(); }); fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())); }
    await fr.waitForSelector('#oCids', { timeout: 30000 }); await fr.click('#oCids > summary'); const I = '.ocidin >> nth=0', odn = () => fr.evaluate(() => ({ v: document.querySelector('.ocidin').value, say: [...document.querySelectorAll('.ocidchk span')].map((e) => e.textContent), fix: (document.querySelector('.ocidchk button') || {}).textContent || '' }));
    assert.equal(await fr.getAttribute(I, 'placeholder'), `e.g. 127Y${y}-00001`, 'ODN: its letter comes later'); const put = async (v) => { await fr.fill(I, v); await fr.press(I, 'Enter'); await page.waitForTimeout(900); return odn(); }, run = () => page.evaluate(() => window.__polecam.fibers()[0].cableId || '');
    assert.deepEqual((await put('12D7Y25-00001')).say, [], 'ODN: no letter asked for'); assert.equal(await run(), '12D7Y25-00001', 'written on the RUN');
    assert.deepEqual(await put('24D7Y25-2'), { v: '24D7Y25-2', say: ['It says 24C; the cable is 12C', 'The number of the year is five digits (00001)'], fix: 'Use 12D7Y25-00002' }, 'said, and kept as typed');
    await fr.click('.ocidchk button'); await page.waitForTimeout(900); assert.deepEqual([await odn(), await run()], [{ v: '12D7Y25-00002', say: [], fix: '' }, '12D7Y25-00002'], 'one tap puts it right');
    await fr.click('#undoBtn'); await page.waitForTimeout(900); assert.equal(await run(), '24D7Y25-2', 'Undo'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
