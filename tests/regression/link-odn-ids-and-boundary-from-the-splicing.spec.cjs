/* Regression test (data links 24 and 27; the owner, 29 Dec 2026: "Allow also the user to edit NAP ID, LCP ID and NAP Boundary from the splicings and be reflected or should sync on all parts of the plan the changes").
   Before: a NAP's and an LCP's ID could only be typed on the record or the ODN network page, a boundary only drawn on the Map, the Drawing or that page; the splicing's panel showed them and could not change them.
   Found: 2026-12-29. Fixed in: Beta 7.83 / 2.45.85.
   The rule: in the splicing's panel, This NAP: its ID and its boundary (drawn or shaped on the map with ‹ Back to splicing, its details over the page); This LCP: its number (the project's own range) or a name, its NAPs' own IDs follow.
   Typed there it is the same on the records, the ODN network page, the plan, the KMZ, the drawings, the fiber table and the loss form; the splices, the outputs and the ODF ports stay; Undo on the page takes it back; empty: the
   app's own again. An ID that is there already is said and not taken. An accepted plan's is only read.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-ids-and-boundary-from-the-splicing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** The splicing's panel of a box, opened from its menu; what is typed as its ID. */
const panel = async (page, fr, id, kind = 'naps') => { const t = await fr.evaluate(([n, k]) => { const z = window.AskPage.compute()[k].find((x) => x.id === n); if (!z) throw new Error(`no ${n}`); window.AskPage.menu(200, 200, `${k === 'naps' ? 'nap' : 'lcp'}:${z.key}`); const b = document.querySelector('#ctxm [data-act="eopen"]'); if (!b) return null; const w = b.querySelector('.cmt').textContent; b.click(); return w; }, [id, kind]); assert.equal(t, kind === 'naps' ? 'ID and boundary' : 'ID'); await fr.waitForSelector('#elp [data-eid]'); };
const type = async (page, fr, v) => { await fr.fill('#elp [data-eid]', v); await fr.press('#elp [data-eid]', 'Enter'); await Q.saved(page, fr); };
const areas = (page) => page.evaluate(() => { const V = window.__polecam; return ((V.S.meta[V.S.project].odn || {}).areas || []).map((a) => [a.k, a.nap, a.pts.length, (a.d || {}).homes || 0]); });
const sld = async (page) => { const fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); return fr; };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a NAP's ID, an LCP's number and name, typed on the splicing: the same everywhere`, { timeout: 240000 }, async () => {
  const P = `DEMO SPL IDS ${dn}`, L = W.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const everywhere = async (want, own, gone) => {
    const X = { records: await K.onRecords(page) }, n = await K.networkPage(page); X.network = n.names; X.plan = await K.onPlan(page); const kmz = await K.inKmz(page); X.kmz = kmz.names; const fr = await Q.openSplicing(page), s = await K.onSplicing(fr), F = await K.lossForm(page, fr); X.splicing = s.names; X.form = F.names; await fr.click('#doneBtn'); await page.waitForTimeout(400);
    for (const [k, o] of Object.entries(X)) assert.deepEqual(o, k === 'form' ? K.naps(want) : want, k); assert.deepEqual([s.ports['DP-A2'], s.ports['DP-A5']], [2, 3], 'the ODF ports as they were');
    for (const k of ['sld', 'det']) { for (const id of own) assert.ok(s.draw[k].some((t) => t.toUpperCase().includes(id)), `${id} on the ${k} drawing`); for (const g of gone) assert.ok(!s.draw[k].some((t) => t.includes(g)), `${g} not on the ${k} drawing`); } for (const g of gone) { assert.ok(!JSON.stringify(s.ftp).includes(g), `${g} not in the fiber table`); assert.ok(!kmz.kml.includes(g), `${g} not in the KMZ`); }
  };
  try {
    let fr = await sld(page); const cut0 = JSON.stringify(await fr.evaluate(() => window.AskPage.compute().lcps.map((l) => l.outs.map((o) => [o.nap || o.z || '', o.f || 0]))));
    await panel(page, fr, 'L902_N02'); if (dn === 'phone') assert.ok(await fr.evaluate(() => [...document.querySelectorAll('#elp [data-eid],#elp [data-act="earea"]')].every((e) => e.getBoundingClientRect().height >= 44)), 'a finger’s size'); await type(page, fr, 'typed-07'); assert.equal((await K.onRecords(page))['DP-A6 NAP'], 'TYPED-07');
    await panel(page, fr, 'L906', 'lcps'); await type(page, fr, 'L908'); let r = await K.onRecords(page); assert.deepEqual([r['DP-B2 LCP'], r['DP-B2 NAP'], r['DP-B3 NAP']], ['L908', 'L908_N01', 'L908_N02'], 'its NAPs follow');
    await type(page, fr, 'LCP-DEMO'); const want = K.sorted({ ...K.DEMO, 'DP-A6 NAP': 'TYPED-07', 'DP-B2 LCP': 'LCP-DEMO', 'DP-B2 NAP': 'LCP-DEMO_N01', 'DP-B3 NAP': 'LCP-DEMO_N02' }); assert.deepEqual(await K.onRecords(page), want);
    assert.equal(JSON.stringify(await fr.evaluate(() => window.AskPage.compute().lcps.map((l) => l.outs.map((o) => [o.nap || o.z || '', o.f || 0])))), cut0, 'the outputs and their fibers stay');
    /* one that is there already, a number there is none of: said, nothing changed */
    await type(page, fr, 'L901'); assert.match(await fr.textContent('body'), /L901 is there already/); await type(page, fr, 'L100'); assert.match(await fr.textContent('body'), /An LCP number is L901 to L960/); assert.equal(await fr.inputValue('#elp [data-eid]'), 'LCP-DEMO'); assert.deepEqual(await K.onRecords(page), want);
    await fr.click('#doneBtn'); await page.waitForTimeout(400); await everywhere(want, ['TYPED-07', 'LCP-DEMO'], ['L902_N02', 'L906', 'L908']);
    if (dn === 'computer') { /* emptied: the app's own; Undo on the page: typed again */
      fr = await sld(page); await panel(page, fr, 'TYPED-07'); await type(page, fr, ''); await panel(page, fr, 'LCP-DEMO', 'lcps'); await type(page, fr, ''); r = await K.onRecords(page); assert.equal(r['DP-A6 NAP'], 'L902_N02'); assert.match(r['DP-B2 LCP'], /^L9\d\d$/); assert.equal(r['DP-B3 NAP'], `${r['DP-B2 LCP']}_N02`);
      await fr.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('Control+z'); await Q.saved(page, fr); await page.keyboard.press('Control+z'); await Q.saved(page, fr); assert.deepEqual(await K.onRecords(page), want, 'Undo');
    }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a NAP's boundary from the splicing: drawn on the map, back, its details, its shape; an accepted plan's only read`, { timeout: 240000 }, async () => {
  const P = `DEMO SPL AREA ${dn}`, L = W.toApp(P), phone = dn === 'phone', { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const back = async () => { await page.click('#hlList'); await page.waitForSelector('#spliceSheet:not([hidden])'); let fr = null; for (let i = 0; i < 80 && !fr; i++) { fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())) || null; if (!fr) await page.waitForTimeout(100); } await fr.waitForFunction(() => window.AskPage && window.AskPage.state.ready); await page.waitForTimeout(400); return fr; };
  try {
    let fr = await sld(page); await panel(page, fr, 'L902_N02'); assert.match(await fr.textContent('#elp .oearea'), /^None yet/); await fr.click('#elp [data-act="earea"]'); await page.waitForSelector('#arBar:not([hidden])'); await page.waitForTimeout(600); assert.match(await page.textContent('#arBar'), /Boundary of L902_N02/);
    const at = await page.evaluate(() => { const V = window.__polecam, p = V.points.find((x) => x.poleId === 'DP-A6'), c = V.map.getContainer().getBoundingClientRect(), q = V.map.latLngToContainerPoint([p.lat, p.lon]); return [q.x + c.left, q.y + c.top]; });
    for (const [x, y] of [[-50, -50], [50, -50], [50, 50], [-50, 50]]) { if (phone) await page.touchscreen.tap(at[0] + x, at[1] + y); else await page.mouse.click(at[0] + x, at[1] + y); await page.waitForTimeout(350); } await page.click('#arBarDone'); await page.waitForTimeout(500);
    const A = await areas(page); assert.equal(A.length, 1); assert.equal(A[0][0], 'nap'); assert.match(A[0][1], /:1$/); assert.equal(A[0][2], 4);
    /* back where it was, the panel open on that NAP, its boundary there */
    fr = await back(); assert.equal(await fr.inputValue('#elp [data-eid]'), 'L902_N02'); assert.match(await fr.textContent('#elp .oearea'), /m²/); await fr.click('#elp [data-act="earea"][data-v="details"]'); await page.waitForSelector('#arBox:not([hidden])'); await page.fill('#arB_homes', '14'); await page.fill('#arB_brgy', 'DEMO BRGY'); await page.click('#arBoxOk'); await page.waitForTimeout(400);
    assert.equal((await areas(page))[0][3], 14); assert.match(await fr.textContent('#elp .oearea'), /14 homes · DEMO BRGY/, 'the panel says it at once');
    /* its ID typed: the boundary has it, in the KMZ too */
    await type(page, fr, 'TYPED-09'); await fr.click('#elp [data-act="earea"][data-v="details"]'); await page.waitForSelector('#arBox:not([hidden])'); assert.equal(await page.textContent('#arBoxT'), 'Boundary of TYPED-09'); await page.click('#arBoxShape'); await page.waitForSelector('#arBar:not([hidden])'); assert.match(await page.textContent('#arBar'), /TYPED-09/); await page.click('#arBarCancel'); await page.waitForTimeout(300); assert.equal((await areas(page)).length, 1); fr = await back(); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const kml = (await K.inKmz(page)).kml; assert.match(kml, /TYPED-09/); assert.doesNotMatch(kml, /L902_N02/);
    /* accepted by the coordinator: read, not changed */
    await page.evaluate((p) => { const V = window.__polecam; V.S.meta[p] = { ...V.S.meta[p], team: { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } } }; }, P); fr = await sld(page); assert.equal(await fr.evaluate(() => { const z = window.AskPage.compute().naps.find((x) => x.id === 'TYPED-09'); window.AskPage.menu(200, 200, `nap:${z.key}`); const b = !!document.querySelector('#ctxm [data-act="eopen"]'); window.AskPage.back(); window.AskPage.panel().open(`nap:${z.key}`); return b; }), false, 'not offered'); assert.equal(await fr.isDisabled('#elp [data-eid]'), true); assert.equal(await fr.$('#elp [data-act="earea"]'), null); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
