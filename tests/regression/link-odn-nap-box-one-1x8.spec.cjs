/* Regression (data link): a new NAP box has 16 ports, on 1 × 1:16, 2 × 1:8, or 1 × 1:8 with 8 ports active and 8 for a future upgrade. A box changed to 1 × 1:8 on the ODN splicing page, or upgraded from it: its
   record's type, its LCP output given back or kept, the loss budget, the ports, the BOQ (its boxes, its splitters, its lines), one Undo, and an As-Built made from the As-Plan follow.
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79. The owner: "NAP box only holds 16 ports, meaning it is either 1 1:16 or 2 1:8, both includes 1:4"; "NAP boxes has 16 ports default, but on a 1x8 only the
   8 ports is active and the other is not use and awaits future upgrades. So we leave the 1x8 to 8ports active with addtl 8for future upgrades".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with the made-up networks of both versions. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const seg = (fr) => fr.evaluate(() => [...document.querySelectorAll('#elp .osplt button')].map((e) => `${e.textContent}${e.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`));
const state = (fr, key) => fr.evaluate((k) => { const B = window.AskPage.compute(), z = B.nap[k], l = B.lcp[z.lcp]; return { size: z.size, n: z.split, lines: B.counts.lines, loss: window.GeOdnLoss.trace(B, k).split, outs: [1, 2, 3, 4].map((o) => l.outs[o].to).filter((t) => t === k).length, bad: B.issues.filter((x) => x.bad).length }; }, key);
const typeOf = (page, id, f) => page.evaluate(([i, g]) => { const p = window.__polecam.points.find((x) => String(x.id) === i); return p ? p.boq[g] : 'no record'; }, [id, f]);
const boq = async (page, re) => { const B = await K.boq(page); return Object.fromEntries(Object.entries(B).filter(([k]) => re.test(k))); }, sum = (o, re) => Object.entries(o).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + v, 0);

for (const [ver, D, id, n0] of [[1, V, 'L903_N02', 2], [2, W, 'L902_N03', 1]]) test(`Version ${ver}: a 16-port NAP to one 1:8 and back up, in its record, the splicing, the BOQ and the As-Built`, async () => {
  const P = `DEMO UPGRADE V${ver}`, B = `DEMO UPGRADE BUILT V${ver}`, L = D.toApp(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const b0 = await boq(page, /^(NAP|Splitter|Lines)\|/); let fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg');
    const z = await fr.evaluate((i) => { const q = window.AskPage.compute().naps.find((x) => x.id === i); return { key: q.key, rec: q.rec, slot: q.slot }; }, id), f = z.slot === 2 ? 'nap2Type' : 'napType', s0 = await state(fr, z.key); assert.deepEqual([s0.size, s0.n, s0.outs, s0.bad], [16, n0, n0, 0]);
    await fr.evaluate((k) => window.AskPage.panel().open('nap:' + k), z.key); assert.deepEqual(await seg(fr), ['2 × 1:8', '1 × 1:16', '1 × 1:8'].map((t, i) => t + ([2, 1][i] === n0 ? ' *' : '')));
    /* to one 1:8 */
    await fr.click('#elp .osplt [data-n="8"]'); await fr.waitForFunction((k) => window.AskPage.compute().nap[k].size === 8, z.key); let s = await state(fr, z.key); assert.deepEqual([s.size, s.n, s.outs, s.loss, s.lines, s.bad], [8, 1, 1, [4, 8], s0.lines - 8, 0]); assert.match(await fr.textContent('#elp'), /8 of its 16 ports are active/);
    await Q.saved(page, fr); assert.equal(await typeOf(page, z.rec, f), 'NAP 1x8', 'on its record'); assert.equal(await fr.evaluate((k) => window.AskPage.compute().nap[k].size, z.key), 8, 'still so after it is saved');
    /* one Undo, and again */
    await fr.evaluate(() => document.getElementById('undoBtn').click()); await fr.waitForTimeout(150); assert.deepEqual(await state(fr, z.key), s0); await Q.saved(page, fr); assert.equal(await typeOf(page, z.rec, f), 'NAP 1x16'); await fr.evaluate(() => document.getElementById('redoBtn').click()); await fr.waitForTimeout(150); await Q.saved(page, fr); assert.equal(await typeOf(page, z.rec, f), 'NAP 1x8');
    /* the BOQ: as many boxes, eight lines fewer, its splitter */
    await fr.click('#doneBtn'); await page.waitForTimeout(500); const b1 = await boq(page, /^(NAP|Splitter|Lines)\|/); assert.equal(sum(b1, /^NAP\|/), sum(b0, /^NAP\|/)); assert.equal(sum(b1, /^NAP\|16 ports \(1 × 1:8, 8 active\)/), sum(b0, /^NAP\|16 ports \(1 × 1:8, 8 active\)/) + 1, JSON.stringify(b1));
    assert.equal(sum(b1, /^Lines\|NAP/), sum(b0, /^Lines\|NAP/) - 8); assert.equal(sum(b1, /^Splitter\|1:8/), sum(b0, /^Splitter\|1:8/) + (n0 === 2 ? -1 : 1)); assert.equal(sum(b1, /^Splitter\|1:16/), sum(b0, /^Splitter\|1:16/) - (n0 === 2 ? 0 : 1)); assert.equal(sum(b1, /^Splitter\|1:4/), sum(b0, /^Splitter\|1:4/));
    /* the As-Built made from it: 8 active too; there, upgraded with its right-click menu to two 1:8s: the As-Plan stays */
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); const y = await fr.evaluate((i) => { const q = window.AskPage.compute().naps.find((x) => x.id === i); return { key: q.key, rec: q.rec, size: q.size }; }, id); assert.equal(y.size, 8); assert.notEqual(y.rec, z.rec);
    await fr.evaluate((k) => window.AskPage.menu(200, 200, 'nap:' + k), y.key); assert.deepEqual(await fr.evaluate(() => [...document.querySelectorAll('#ctxm [data-act="nsplit"] .cmt')].map((e) => e.textContent)), ['Use 2 × 1:8', 'Use 1 × 1:16']); await fr.click('#ctxm [data-act="nsplit"][data-n="2"]'); await fr.waitForFunction((k) => window.AskPage.compute().nap[k].size === 16, y.key); s = await state(fr, y.key); assert.deepEqual([s.size, s.n, s.loss], [16, 2, [4, 8]]);
    await Q.saved(page, fr); assert.equal(await typeOf(page, y.rec, f), 'NAP 1x16'); assert.equal(await typeOf(page, z.rec, f), 'NAP 1x8', 'the As-Plan as it was'); assert.equal(await fr.evaluate((k) => window.AskPage.compute().nap[k].split, y.key), 2, 'kept'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
