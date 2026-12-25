/* Regression: a NAP's splitters changed on the ODN splicing page (two 1:8s to one 1:16, or the other way): from its panel on the drawing, its output in Fibers, or its right-click
   (long press) menu. One Undo step; kept in the project; the drawings, the loss budget, the counts and the BOQ follow, and an As-Built made from the As-Plan has it too.
   View only: seen, not changed. (Beta 7.77: a third choice, 1 × 1:8, link-odn-nap-box-one-1x8.spec.cjs; the BOQ's words say the box's 16 ports.)
   (Beta 7.78, the owner's gap 26: the ODN network page, which said 1:16 for a NAP on two 1:8s, says them too.)
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78. The owner (photo 4): "is there a way wherein user can change the splitter used from 2pcs of 1:8 into 1pc of 1:16? or vice versa?"
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up networks of both versions. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const seg = (fr, box) => fr.evaluate((b) => [...document.querySelectorAll(`${b} .osplt button`)].map((e) => `${e.textContent}${e.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`), box);
const state = (fr, key) => fr.evaluate((k) => { const B = window.AskPage.compute(), z = B.nap[k], l = B.lcp[z.lcp]; return { n: z.split, from: z.from.length, loss: window.GeOdnLoss.trace(B, k).split, outs: [1, 2, 3, 4].map((o) => (l.outs[o].cap ? '-' : B.nap[l.outs[o].to].id)), undo: window.AskPage.state.undo.length }; }, key);
const keptSplit = (page, P) => page.evaluate((p) => { const o = window.__polecam.S.meta[p].odn || {}; return o.split ? JSON.parse(JSON.stringify(o.split)) : null; }, P);
/* on the ODN network page: as it was, and with the other splitters (a NAP on its version's usual ones reads as always) */
const NET = { 2: ['L902_N01 · 1:16 · at DP-A5', 'L902_N01 · 2 × 1:8 · at DP-A5'], 1: ['L901_N02 · 16 ports · at DP-D1 · on SUB-FEEDER 1 BRANCH 1', 'L901_N02 · 16 ports (1 × 1:16) · at DP-D1 · on SUB-FEEDER 1 BRANCH 1'] }, lines = (n) => n.words.split('\n').map((x) => x.trim()).filter((x) => / · at DP-/.test(x));
const napRows = async (page) => { const B = await K.boq(page); return Object.fromEntries(Object.entries(B).filter(([k]) => /^NAP\|/.test(k))); };

for (const [ver, D, pole, slot, to, was, now, say] of [[1, V, 'd1', 1, 1, [2, 2, [4, 8], ['L901_N02', 'L901_N02', 'L901_N01', 'L901_N01']], [1, 1, [4, 16], ['L901_N02', '-', 'L901_N01', 'L901_N01']], '16 ports (1 × 1:16)'], [2, W, 'a5', 2, 2, [1, 1, [4, 16], ['L902_N02', 'L902_N03', '-', 'L902_N01']], [2, 2, [4, 8], ['L902_N02', 'L902_N03', 'L902_N01', 'L902_N01']], '16 ports (2 × 1:8)']])
  for (const [dn, dev, phone] of [['computer', R.COMPUTER, false], ['phone', R.PHONE, true]]) test(`Version ${ver}, ${dn}: changed in its panel, its output and its menu; undone; kept; in the BOQ and in the As-Built`, { timeout: 180000 }, async () => {
    const P = `DEMO SPLITTER V${ver}`, B = `DEMO SPLITTER BUILT V${ver}`, L = D.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }), key = `${L.id(pole)}:${slot}`, is = async (fr, X) => { const s = await state(fr, key); assert.deepEqual([s.n, s.from, s.loss, s.outs], X); };
    try {
      await N.synced(page); const row0 = await napRows(page), net0 = lines(await K.networkPage(page)); let fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await is(fr, was);
      /* its panel, on the drawing */
      await fr.evaluate((k) => window.AskPage.panel().open('nap:' + k), key); assert.deepEqual(await seg(fr, '#elp'), ['2 × 1:8', '1 × 1:16', '1 × 1:8'].map((t, i) => t + ([2, 1, 8][i] === was[0] ? ' *' : ''))); const h = await fr.evaluate(() => Math.min(...[...document.querySelectorAll('#elp .osplt button')].map((e) => e.getBoundingClientRect().height))); assert.ok(h >= (phone ? 43.5 : 27), `easy to press: ${h}`);
      await fr.click(`#elp .osplt [data-n="${to}"]`); await is(fr, now); assert.equal((await state(fr, key)).undo, 1, 'one step'); assert.equal(await fr.evaluate(() => document.querySelectorAll('#elp .oetm').length), now[0], 'its ports, by splitter'); await fr.click('#elp [data-act="eundo"]'); await is(fr, was); await fr.evaluate(() => window.AskPage.panel().close());
      /* its menu: right-click, or a long press on a phone (the same menu) */
      await fr.evaluate((k) => window.AskPage.menu(200, 200, 'nap:' + k), key); const mi = await fr.evaluate(() => [...document.querySelectorAll('#ctxm .cmi')].map((e) => e.querySelector('.cmt').textContent)); assert.ok(mi.includes(to > 1 ? 'Use 2 × 1:8' : 'Use 1 × 1:16'), mi.join()); await fr.click(`#ctxm [data-act="nsplit"][data-n="${to}"]`); await is(fr, now); assert.equal(await fr.evaluate(() => !!document.getElementById('ctxm')), false, 'the menu is closed'); await fr.evaluate(() => document.getElementById('undoBtn').click()); await is(fr, was);
      /* its output, in Fibers */
      await fr.click('[data-view="fib"]'); const lcp = await fr.evaluate((k) => window.AskPage.compute().nap[k].lcp, key), out = now[3].indexOf(now[3].filter((t) => was[3].includes(t) && /N0[12]$/.test(t))[ver === 1 ? 0 : 1]) + 1, o1 = await fr.evaluate(([l, k]) => [1, 2, 3, 4].find((n) => window.AskPage.compute().lcp[l].outs[n].to === k), [lcp, key]); assert.ok(out); await fr.click(`[data-act="out"][data-lcp="${lcp}"][data-out="${o1}"]`); assert.equal((await seg(fr, '#ovl')).length, 3); await fr.click(`#ovl .osplt [data-n="${to}"]`); await is(fr, now); assert.deepEqual((await seg(fr, '#ovl')).filter((t) => / \*$/.test(t)), [to > 1 ? '2 × 1:8 *' : '1 × 1:16 *'], 'the box shows it'); await fr.click('#ovl [data-act="close"]');
      assert.match(await Q.row(fr, lcp, o1), ver === 1 ? /1:16/ : /1:8/); assert.match(await fr.textContent('.osum'), ver === 1 ? /1 on one 1:16/ : /1 on two 1:8s/);
      /* kept, in the BOQ, there again */
      await Q.saved(page, fr); assert.deepEqual(await keptSplit(page, P), { [key]: to }); await fr.click('#doneBtn'); await page.waitForTimeout(500); const row1 = await napRows(page), nm = Object.keys(row1).find((k) => k.startsWith(`NAP|${say}`)); assert.ok(nm, JSON.stringify(row1)); assert.equal(row1[nm], 1); const sum = (r) => Object.values(r).reduce((a, b) => a + b, 0); assert.equal(sum(row1), sum(row0), 'as many NAPs as before');
      /* (beta 7.78, the owner's gap 26) the ODN network page says what is in the box; every other line reads as before the change */
      const net = lines(await K.networkPage(page)), [old, own] = NET[ver]; assert.equal(net0.filter((t) => t === old).length, 1, net0.join(' / ')); assert.deepEqual(net.filter((t) => t.startsWith(own.split(' · ')[0] + ' · ')), [own], 'its own splitters, once'); assert.deepEqual(net, net0.map((t) => (t === old ? own : t)), 'the others as before');
      /* the As-Built made from it: on its own records */
      await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); const k2 = `${await K.idOf(page, `DP-${pole.toUpperCase()}`)}:${slot}`; assert.notEqual(k2, key); assert.deepEqual(await keptSplit(page, B), { [k2]: to }); fr = await Q.openSplicing(page); const s = await state(fr, k2); assert.deepEqual([s.n, s.from, s.loss, s.outs], now, 'the same splitters and outputs');
      /* view only: shown, not changed */
      await fr.evaluate((k) => { window.AskPage.state.viewOnly = 'DEMO'; window.AskPage.menu(200, 200, 'nap:' + k); }, k2); assert.equal(await fr.evaluate(() => !!document.querySelector('#ctxm [data-act="nsplit"]')), false); assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
