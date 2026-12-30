/* Regression test (data link 49; the owner, 26 Dec 2026: "add also an option if the user wants OLT_NAP ID or LCP ID"; "LCP ID … must be based on the odf ports it leads to", and it follows a port changed by hand).
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: with the OLT ID in front, every output says the IDs the same: the records, the ODN network page, the splicing, the KMZ, the BOQ and the power meter form; the app's own KMZ brings the boxes back with their
   numbers. An LCP put on another ODF port on the splicing page has that port's number on the records and the ODN network page too; Undo there brings both back.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-ids-with-the-olt-id-in-every-output.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), G = require('./_odnkml.cjs'); let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ids = (page) => page.evaluate(() => { const V = window.__polecam; return Object.fromEntries(V.points.filter((p) => p.project === V.S.project && p.nap).map((p) => [p.poleId, p.nap2 ? `${p.napId}/${p.nap2Id}` : p.napId]).sort()); }), PRE = 'DMO1-OLT-07_', WANT = { 'DP-A2': 'L901/L901_N01', 'DP-A3': 'L901_N02', 'DP-A5': 'L902/L902_N01', 'DP-A6': 'L902_N02', 'DP-A7': 'L902_N03', 'DP-B2': 'L906/L906_N01', 'DP-B3': 'L906_N02', 'DP-D1': 'L901_N03', 'DP-D2': 'L901_N04' };
/** The LCP of an ODF port fed from another port, on the drawing: the port tapped, the other one picked (they change places). */
async function put(page, fr, P, from, port) {
  await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${W.toApp(P).id('odf')}`); await fr.waitForSelector('[data-eown="name"]'); await fr.evaluate((f) => { document.querySelector(`#elp [data-act="efb"][data-f="${f}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, from); await fr.waitForSelector('[data-eport="of"]');
  await fr.selectOption('[data-eport="of"]', await fr.evaluate((n) => [...document.querySelectorAll('[data-eport="of"] option')].find((o) => new RegExp(`^Port ${n}( |$)`).test(o.textContent)).value, port)); await page.waitForTimeout(250);
}
const withPre = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/').map((x) => PRE + x).join('/')])), project = (P, o) => { const L = W.toApp(P); Object.assign(L.meta, { odn: { ver: 2, nap: 16, ord: 1, ...o }, siteFields: [['Project Name', P], ['PLA ID', ''], ['OLT ID', 'DMO1-OLT-07'], ['OLT Name', 'DEMO OLT'], ['Site Name', '']] }); return { [P]: { recs: L.recs, meta: L.meta } }; };

test('in front of every ID: records, network page, splicing, power meter form, KMZ; the KMZ brings the boxes back', { timeout: 300000 }, async () => {
  const P = 'DEMO OLT IDS'; let kml = ''; { const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: project(P, { pre: 1 }) }); try {
    await N.synced(page); await page.waitForTimeout(700); assert.deepEqual(await ids(page), withPre(WANT)); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnlcp'); assert.deepEqual(await page.$$eval('#odnNetB .odnlcp b', (L) => L.map((e) => e.textContent)), ['L901', 'L902', 'L906'].map((x) => PRE + x)); await R.closeAll(page);
    kml = await page.evaluate(() => window.__polecam.xc.kmz()); const all = Object.values(withPre(WANT)).flatMap((x) => x.split('/')).sort(), pins = [...kml.matchAll(/<Placemark><name>([^<]*)<\/name><styleUrl>#odn_(?:nap|lcp)</g)].map((m) => m[1]).sort(); assert.deepEqual(pins, all.filter((x) => /_N\d\d$/.test(x)), 'its NAP pins'); assert.match(kml, /DMO1-OLT-07_L901[^_]/, 'and the LCP in its N01’s box');
    const fr = await Q.openSplicing(page); assert.deepEqual(await fr.evaluate(() => { const B = window.AskPage.state.B; return B.lcps.map((l) => l.id).concat(B.naps.map((z) => z.id)).sort(); }), all, 'the splicing'); await fr.click('[data-by="loss"]'); assert.ok((await fr.textContent('.olist')).includes(`${PRE}L901_N02`)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); } }
  const E = 'DEMO OLT BACK', L = project(E)[E], { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: E, projects: { [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver: 2, nap: 16, ord: 1, pre: 1 }, siteFields: L.meta.siteFields } } } }); try {
    await G.load(page, kml, 'DEMO OWN.kml'); await G.go(page); const a = await G.asks(page); assert.match(a.text, /^It has 9 NAPs, 3 LCPs, /); await G.press(page, a.b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page); await page.waitForTimeout(900); const flat = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/').sort().join('/')])); assert.deepEqual(flat(await ids(page)), flat(withPre(WANT)), 'each on its own pole, with its number'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an LCP put on another ODF port on the splicing page: its number, and its NAPs’, are that port’s everywhere; Undo', { timeout: 200000 }, async () => {
  const P = 'DEMO PORT IDS', { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: project(P) }); try {
    await N.synced(page); await page.waitForTimeout(500); assert.deepEqual(await ids(page), WANT); const fr = await Q.openSplicing(page), names = () => fr.evaluate(() => window.AskPage.state.B.lcps.map((l) => `${l.id} ${l.feed.port}`)); assert.deepEqual(await names(), ['L901 2', 'L902 3', 'L906 14']);
await put(page, fr, P, 2, 14); assert.deepEqual(await names(), ['L906 14', 'L902 3', 'L901 2']); assert.match(await fr.textContent('#toast'), /L901 on ODF port 14 · L901 is now L906, L906 is now L901/); await Q.saved(page, fr);
    await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(1800); const now = await ids(page); assert.deepEqual([now['DP-A2'], now['DP-A3'], now['DP-B2'], now['DP-B3'], now['DP-A5']], ['L906/L906_N01', 'L906_N02', 'L901/L901_N01', 'L901_N02', 'L902/L902_N01']); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnlcp'); await page.waitForTimeout(400); assert.match(await page.textContent('#odnNetB .odnlcp'), /^L906F2 · ODF F14 · at DP-A2 · port set on the splicing/); await R.closeAll(page);
    const f2 = await Q.openSplicing(page); await put(page, f2, P, 14, 2); await Q.saved(page, f2); await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(1800); assert.deepEqual(await ids(page), WANT, 'back on its own port'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
