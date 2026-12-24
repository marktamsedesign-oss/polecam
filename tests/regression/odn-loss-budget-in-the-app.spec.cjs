/* What the owner asked (24 Dec 2026, photos of an output's box and of the company's power meter form): "on this part, can we set the port budget loss of each NAP? … this is
   essential both for planning stage and asbuilt for reference/comparison. … export excel requirements for each NAP during asbuilt or asplan if needed."
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards, in the app (vendor/odn/splpage.js, app.js odnSetOpm, odnXlsx, odnLossPlan):
   - an output's box shows its NAP's loss budget; one tap sets it: the OTDR length, the splices, the test readings; By pole and Loss show it too;
   - readings are typed one after the other, the cursor going on by Enter or Tab; the loss and the result follow at once; a minus is put where a phone has none;
   - it is kept on the NAP's own record (it goes with a share; editing the record keeps it), one Undo a step; the loss values are the project's;
   - an As-Built made from the As-Plan shows the As-Plan's budget beside its own, and none of its readings;
   - the Excel file is saved; a project that can't be changed shows all of it and changes nothing; on a phone all fits, and is big enough to tap.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-loss-budget-in-the-app.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), R = require('./_app.cjs'), Q = require('./_odnpage.cjs'), W = require('./_odnnet.cjs'), N = require('./_odn.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO LOSS', one = (o) => { const L = W.toApp(P); Object.assign(L.meta, o || {}); return { [P]: { recs: L.recs, meta: L.meta } }; }, text = (fr, s) => fr.$eval(s, (e) => e.textContent.replace(/\s+/g, ' ').trim());
const opm = (page, p, id) => page.evaluate(([n, k]) => { const r = window.__polecam.points.find((x) => x.project === n && x.poleId === k); return r && r.opm ? JSON.parse(JSON.stringify(r.opm)) : null; }, [p, id]);
const type = async (page, fr, f, v, key) => { await fr.fill(`[data-opm="${f}"]`, v); await fr.press(`[data-opm="${f}"]`, key || 'Enter'); };
const active = (fr) => fr.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-opm'));

test('set on an output\u2019s box: the length, the splices, the readings; kept on the NAP\u2019s record; Undo', async () => {
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: one() }); try {
    /* the map's message bar (Designed ... Undo) never covers the splicing page */
    const bar = () => page.$eval('#cloBar', (e) => getComputedStyle(e).display); await page.evaluate(() => { document.getElementById('cloBar').hidden = false; }); assert.equal(await bar(), 'flex', 'on the map');
    let fr = await Q.openSplicing(page); assert.equal(await bar(), 'none', 'not over the splicing page'); await page.evaluate(() => { document.getElementById('cloBar').hidden = true; }); assert.match(await text(fr, '.olcp [data-out="2"] .odb'), /^−22\.\d\d dB$/); await fr.click('.olcp [data-act="out"][data-out="2"]'); assert.match(await text(fr, '.dlg .olrow'), /km · 4 splices · 1:4 \+ 1:16.*−22\.\d\d dB/); await fr.click('.dlg [data-act="loss"]'); assert.match(await text(fr, '.dlg h2'), /^L901_N03 · loss budget$/);
    assert.equal(await fr.$eval('#olTest', (e) => e.open), false, 'an As-Plan: the test is there if needed, folded'); assert.equal((await fr.$$('#olSp li')).length, 4); await type(page, fr, 'km', '5.081'); assert.match(await text(fr, '#olFig'), /−24\.02 dB/); await fr.click('[data-act="lsp"][data-d="1"]'); await fr.click('[data-act="lsp"][data-d="1"]'); assert.match(await text(fr, '#olFig'), /−24\.32 dB/); assert.match(await text(fr, '[data-row="splice"]'), /Set by hand; on the plan 4/);
    await fr.click('#olTest summary'); await type(page, fr, 'ref', '3'); await fr.focus('[data-opm="t.1.0"]'); for (let p = 1; p <= 16; p++) { assert.equal(await active(fr), `t.${p}.0`); await page.keyboard.type((19 + p / 20).toFixed(2)); await page.keyboard.press(p % 2 ? 'Enter' : 'Tab'); assert.equal(await active(fr), `t.${p}.1`, 'on to the next one'); await page.keyboard.type((19.1 + p / 20).toFixed(2)); await page.keyboard.press('Enter'); }
    assert.equal(await fr.inputValue('[data-opm="t.16.1"]'), '-19.9'); assert.match(await text(fr, '.olp[data-port="16"] .la'), /^−22\.85 dB$/); assert.match(await text(fr, '#olFig'), /Read, average ?−22\.48 dB.*Within the budget/); await type(page, fr, 'by', 'A. DEMO', 'Tab'); assert.equal(await active(fr), 'byd'); await Q.saved(page, fr);
    const k = await opm(page, P, 'DP-D1'); assert.deepEqual(Object.keys(k), ['1']); assert.deepEqual([k[1].km, k[1].sp, k[1].ref, k[1].by, Object.keys(k[1].t).length, k[1].t[1]], [5.081, 6, 3, 'A. DEMO', 16, [-19.05, -19.15]]);
    await fr.click('.dlg .x'); await fr.click('#undoBtn'); await Q.saved(page, fr); assert.equal((await opm(page, P, 'DP-D1'))[1].by, undefined, 'one step back'); await fr.click('#redoBtn'); await Q.saved(page, fr); assert.equal((await opm(page, P, 'DP-D1'))[1].by, 'A. DEMO');
    /* another NAP: the same reference and names in one tap; a reading past the budget is named */
    await fr.click('[data-by="loss"]'); assert.equal((await fr.$$('.olrow')).length, 9); assert.match(await text(fr, '.oprog'), /^1 of 9 NAPs read/); await fr.click('.olrow[data-nap$="a3:1"]'); await fr.click('#olTest summary'); await fr.click('[data-act="lsame"]'); assert.deepEqual([await fr.inputValue('[data-opm="ref"]'), await fr.inputValue('[data-opm="by"]')], ['3', 'A. DEMO']); await type(page, fr, 't.4.0', '24.5'); assert.match(await text(fr, '#olFig .msg'), /Port 4: more loss than the budget/); await fr.click('.dlg .x'); assert.match(await text(fr, '.olrow[data-nap$="a3:1"]'), /Port 4: more loss/);
    /* the loss values: the project's, for every NAP */
    await fr.click('.olbar [data-act="lossvals"]'); await fr.fill('[data-k="s4"]', '7'); await fr.press('[data-k="s4"]', 'Enter'); await fr.click('.dlg [data-act="wave"][data-w="1550"]'); await fr.click('.dlg .x'); await Q.saved(page, fr); assert.deepEqual((await R.metaOf(page, P)).odn.loss, { wl: 1550, s4: 7 });
    /* the page opened again, and the record changed in the app: all still there */
    await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(600); fr = await Q.openSplicing(page); assert.equal(await fr.getAttribute('[data-by="loss"]', 'aria-pressed'), 'true'); assert.match(await text(fr, '.olrow[data-nap$="d1:1"]'), /5\.081 km by OTDR · 6 splices.*−23\.92 dB/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the Excel file is saved; a share takes the readings with it; the record edited keeps them', async () => {
  const pj = one(), rec = pj[P].recs.find((r) => r.poleId === 'DP-A3'); rec.opm = { 1: { ref: 3, t: { 1: [-19, -19.2] }, by: 'A. DEMO' } }; const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: pj }), B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: {} }); try {
    const fr = await Q.openSplicing(A.page); await fr.click('#exportBtn'); assert.match(await text(fr, '[data-ex="opm"]'), /Excel/); const [dl] = await Promise.all([A.page.waitForEvent('download'), (async () => { await fr.click('[data-ex="opm"]'); for (let i = 0; i < 80; i++) { await A.page.waitForTimeout(150); if (await A.page.evaluate(() => { const b = document.getElementById('sendBox'); return b && !b.hidden; })) { await A.page.evaluate(() => document.getElementById('sendSave').click()); break; } } })()]);
    assert.match(dl.suggestedFilename(), /AS-PLAN_OPM_test.*\.xlsx$/); const f = env.tmp('opm.xlsx'); await dl.saveAs(f); const z = Object.fromEntries(R.zipFiles(require('node:fs').readFileSync(f))); assert.equal(Object.keys(z).filter((n) => /worksheets\/sheet\d+\.xml$/.test(n)).length, 10, 'a summary and nine NAPs'); assert.match(z['xl/workbook.xml'].toString('utf8'), /name="L901_N02"/); assert.equal((await R.metaOf(A.page, P)).odn.lock, undefined, 'a test form locks no fiber');
    await A.page.evaluate(() => window.__spliceHost.close()); await A.page.waitForTimeout(500); await R.closeAll(A.page); await A.page.evaluate((i) => window.__polecam.openEditorFor(i), rec.id); await A.page.waitForSelector('#editor:not([hidden])'); await A.page.waitForTimeout(400); await A.page.evaluate(() => { document.getElementById('svRemarks').value = 'DEMO'; }); await A.page.click('#edSave'); await A.page.waitForTimeout(700); await R.closeAll(A.page); assert.deepEqual(await opm(A.page, P, 'DP-A3'), rec.opm, 'the record saved in its form keeps them');
    const s = await R.share(env, A.page, P, 'loss.zip'); await R.offer(B.page, s); await R.press(B.page, 'Open'); await R.settled(B.page); assert.deepEqual(await opm(B.page, P, 'DP-A3'), rec.opm); assert.deepEqual([...A.errors, ...B.errors], []);
  } finally { await A.ctx.close(); await B.ctx.close(); }
});

test('an As-Built made from the As-Plan: the As-Plan\u2019s budget beside its own, none of its readings', async () => {
  const pj = one(), rec = pj[P].recs.find((r) => r.poleId === 'DP-A3'); rec.opm = { 1: { km: 0.9, ref: 3, t: { 1: [-19, -19.2] } } }; const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: pj }); try {
    await N.newProject(page, { name: 'DEMO LOSS AB', purpose: 'As-built', from: P }); const S = await page.evaluate(() => window.__polecam.S.project); assert.notEqual(S, P); assert.equal(await opm(page, S, 'DP-A3'), null); const M = (await R.metaOf(page, S)).fromPlan.loss, id = await page.evaluate((n) => window.__polecam.points.find((r) => r.project === n && r.poleId === 'DP-A3').id, S); assert.equal(Object.keys(M).length, 9); assert.equal(M[`${id}:1`][0], 0.9, 'as the As-Plan had it');
    const fr = await Q.openSplicing(page); await fr.click('[data-by="loss"]'); assert.match(await text(fr, `.olrow[data-nap="${id}:1"]`), /As-Plan −22\.\d\d dB.*Not read yet/); await fr.click(`.olrow[data-nap="${id}:1"]`); assert.match(await text(fr, '#olFig'), /As-Built budget.*As-Plan budget.*less loss/); assert.equal(await fr.$eval('#olTest', (e) => e.open), true, 'an As-Built: the test is open'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('on a phone it fits and is big enough to tap; a project that can\u2019t be changed shows it all', async () => {
  const pj = one({ purpose: 'As-built' }), rec = pj[P].recs.find((r) => r.poleId === 'DP-A3'); rec.opm = { 1: { ref: 3, t: { 1: [-19, -19.2] } } }; const { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, projects: pj }); try {
    const fr = await Q.openSplicing(page), fit = (box) => fr.evaluate((s) => { const b = document.querySelector(s); return { over: b.scrollWidth - b.clientWidth, page: document.documentElement.scrollWidth - innerWidth, small: [...b.querySelectorAll('button,input,summary')].filter((e) => e.offsetParent && e.offsetHeight < 40).map((e) => e.outerHTML.slice(0, 80)) }; }, box);
    assert.ok(await fr.$('.ostop .olossb'), 'on the NAP\u2019s own pole'); await fr.click('[data-by="loss"]'); let m = await fit('#fib'); assert.deepEqual([m.over, m.page, m.small], [0, 0, []]); await fr.click('.olrow[data-nap$="a3:1"]'); m = await fit('.dlg'); assert.deepEqual([m.over, m.page, m.small], [0, 0, []]); assert.equal(await fr.getAttribute('[data-opm="t.1.0"]', 'inputmode'), 'decimal'); await type(page, fr, 'ref', '3'); await fr.click('[data-act="lpm"]'); assert.equal(await fr.inputValue('[data-opm="ref"]'), '-3', 'a phone\u2019s number keys have no minus');
    await fr.evaluate(() => { window.AskPage.state.viewOnly = 'approved'; }); await fr.click('.dlg .x'); await fr.click('.olrow[data-nap$="a3:1"]'); assert.equal(await fr.$eval('.dlg', (d) => [...d.querySelectorAll('input')].every((e) => e.disabled)), true); assert.match(await text(fr, '#olFig'), /Read, average/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
