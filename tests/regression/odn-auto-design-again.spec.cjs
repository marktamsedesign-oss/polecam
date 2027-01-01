/* Auto design pressed again after a change (the owner, 26 Dec 2026: "if there is an update, allow user to click auto design as needed to recompute based design possible"): all of it is worked out anew, with the fewest LCPs;
   what it replaces is said first, nothing is written before Accept, and one Undo gives the design before back. Only what is missing is one tap away, as before. A made-up town.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Changed on purpose in Beta 8.3 / 2.46.3 (the owner, 1 Jan 2027: "can you propose the lowest cost by design?"): this town's lowest cost has no main feeder and no closure, each sub-feeder from the ODF.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });
async function open(P, I, dev) { const L = W.toApp(I, P), V = await env.open({ dev: dev || R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); await V.page.route('**/api/interpreter', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(W.osm(I)) })); await N.synced(V.page); return { ...V, id: L.id }; }
const state = (page) => page.evaluate(() => { const p = window.__polecam, m = p.S.meta[p.S.project]; return JSON.stringify({ r: p.points.filter((x) => x.project === p.S.project).map((x) => { const { updated, updatedBy, ...y } = x; return y; }).sort((a, b) => (a.id < b.id ? -1 : 1)), l: m.links, f: (m.fibers || []).map((f) => [f.n, f.cab, f.path]), ord: m.odn.ord, lock: m.odn.lock || null }); });
const go = async (page) => { await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="auto"]'); await page.waitForFunction(() => window.__polecam.odn.design() && !document.getElementById('odlCard').hidden, null, { timeout: 20000 }); await page.waitForTimeout(300); return page.evaluate(() => window.__polecam.odn.design()); };
const accept = async (page) => { await page.click('#odlOk'); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); await page.waitForTimeout(300); };
const net = (page) => page.evaluate(() => { const T = window.__polecam.odn.tree(); return { lcps: T.lcps.map((l) => l.naps.length), naps: T.naps.map((z) => z.id), notes: T.notes.map((x) => x.t), boxes: window.__polecam.points.filter((p) => /^LCP/.test((p.boq || {}).napType || '') || /^LCP/.test((p.boq || {}).nap2Type || '')).length }; });
const addNap = (page, ids) => page.evaluate(async (K) => { const p = window.__polecam; for (const k of K) { const r = p.points.find((x) => x.id === k); r.nap = true; r.napId = ''; r.boq = { ...(r.boq || {}), napType: 'NAP 1x16', napSt: 'New' }; } }, ids);

for (const dev of ['COMPUTER', 'PHONE']) test(`designed again after two NAPs more (${dev.toLowerCase()}): all four on one LCP, none left over, one Undo back to the design before`, async () => {
  /* the network as an earlier version left it: an LCP for each street, put by the app */
  const I = W.nap(W.town({ nx: 4, ny: 1, step: 120 }), ['s1_1', 's2_1']), P = `DEMO AGAIN ${dev}`, { page, ctx, errors, id } = await open(P, I, R[dev]);
  try {
    let d = await go(page); assert.equal(await page.$('#odlB .odlhow'), null, 'no design yet: nothing to choose'); assert.equal(await page.textContent('#odlB .odlfill'), '1 LCP for 2 NAPs.'); await accept(page); let n = await net(page); assert.deepEqual(n.lcps, [2]); assert.deepEqual(n.notes, []);
    await addNap(page, [id('s3_1'), id('s4_1')]); const was = await state(page);
    d = await go(page); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#odlB .odlhow button')].map((b) => [b.textContent, b.getAttribute('aria-pressed'), Math.round(b.getBoundingClientRect().height) >= 44])), [['All again', 'true', true], ['Only what is missing', 'false', true]]);
    assert.equal(await page.textContent('#odlB .odlfill'), '1 LCP for 4 NAPs; as many as before.'); assert.match(await page.textContent('#odlB .odlgone'), /^In place of the design before: \d new cables and 1 LCP\. The NAPs, the poles, what is existing and what you put by hand stay\.$/); assert.equal(await state(page), was, 'nothing written yet');
    /* only what is missing: the LCP there stays */
    await page.click('#odlB [data-again="0"]'); await page.waitForTimeout(200); assert.equal(await page.$('#odlB .odlgone'), null); assert.equal(await page.evaluate(() => document.activeElement.dataset.again), '0'); await page.click('#odlB [data-again="1"]'); await page.waitForTimeout(200);
    const b = await page.evaluate(() => { const c = document.getElementById('odlCard').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1; }); assert.ok(b, 'the card fits');
    await accept(page); assert.match(await page.textContent('#cloBarText'), /^Designed again: RUN 1/); n = await net(page); assert.deepEqual(n.lcps, [4], 'all four NAPs on one 1:4'); assert.equal(n.boxes, 1, 'no LCP left over'); assert.deepEqual(n.notes, []); assert.deepEqual(n.naps, ['L901_N01', 'L901_N02', 'L901_N03', 'L901_N04']);
    assert.ok(await page.evaluate(() => { const p = window.__polecam, F = p.fibers(), K = new Set(); F.forEach((f) => f.path.slice(1).forEach((b2, i) => K.add([f.path[i], b2].sort().join()))); const L = p.S.meta[p.S.project].links.map((l) => [l[0], l[1]].sort().join()); return L.length === new Set(L).size && L.every((x) => K.has(x)) && [...K].every((x) => L.includes(x)); }), 'the spans are the new cables’, none left of the old ones');
    await page.click('#cloBar [data-clo="odlundo"]'); await page.waitForTimeout(900); assert.deepEqual(JSON.parse(await state(page)), JSON.parse(was), 'the design before, whole'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the farthest a NAP may be from its LCP is typed on the card: worked out again, kept with the project when it is accepted', async () => {
  const I = W.nap(W.town({ nx: 1, ny: 4 }), ['s1_1', 's1_4', 's1_7', 's1_10']), P = 'DEMO FAR', { page, ctx, errors } = await open(P, I, R.PHONE), odn = () => page.evaluate((p) => window.__polecam.S.meta[p].odn, P);
  try {
    await go(page); assert.equal(await page.inputValue('#odlFar'), '500'); assert.equal(await page.textContent('#odlB .odlfill'), '1 LCP for 4 NAPs.', '360 m from the first to the last'); await page.fill('#odlFar', '150'); await page.press('#odlFar', 'Tab'); await page.waitForTimeout(300); assert.equal(await page.textContent('#odlB .odlfill'), '2 LCPs for 4 NAPs.', '150 m, 100 m more allowed'); assert.equal((await odn()).rules, undefined, 'nothing written yet');
    await page.fill('#odlFar', '9'); await page.press('#odlFar', 'Tab'); assert.equal(await page.inputValue('#odlFar'), '150', 'not under 50'); assert.ok(await page.evaluate(() => { const c = document.getElementById('odlCard').getBoundingClientRect(), f = document.getElementById('odlFar').getBoundingClientRect(), o = document.getElementById('odlOk').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1 && f.right <= innerWidth && o.right <= innerWidth && o.height >= 43.5; }), 'it fits a phone');
    await accept(page); assert.deepEqual((await odn()).rules, { span: 150 }); assert.deepEqual((await net(page)).lcps, [2, 2]); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
