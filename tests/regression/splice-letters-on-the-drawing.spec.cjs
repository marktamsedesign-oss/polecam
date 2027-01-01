/* Regression test (the owner, 31 Dec 2026, photo 4: the panel of CL-0001 on the ODN shows A, B and C on its ports and lists, the single line beside it shows no letter).
   The owner: "i want also to see the label A, B and C where it is on the Single line diagram or on the detaild splicing as a reference. same as before but correct it this time."
   Before: the ODN's drawings had no letters; on ACCESS and CORE only the two open sides had theirs, a third cable none.
   Found: 2026-12-31. Fixed in: Beta 8.0 / 2.46.0.
   The rules (modules/splice/page/letters.js, one file for all network types): while a closure, a box or an ODF is open in the panel, every cable end of it has its letter on the drawing, single line and detailed: the same letter as on its port and in the lists, directly above that cable, on the side the cable goes; never over words, never over another letter. It goes when the panel is closed, and is on no sheet, PDF or DXF.
   Changed on purpose in Beta 8.1 / 2.46.1 (the owner, 31 Dec 2026: "on the ODF for termination, can we make the fiber to port termination and deletion be the same with the Access/Core?"): an ODF has no letters, in its panel or on the drawing, as on ACCESS.
   Changed on purpose in Beta 8.2 / 2.46.2 (the owner, 1 Jan 2027, with a photo of CL-0001): "C label on the left has a line that i think poiting to subfeeder 1, can we remove the Line and place the Letter directly above its cable that referring to?": no line from a letter; it stands directly above
   its own cable, touching it, close to the closure; over the cable's own tag, or directly under or on the cable, only where words are in the way.
   Changed on purpose in Beta 8.2 / 2.46.2 (the owner, 1 Jan 2027: "add 1 for cable Entry model for ODF same with the closures"; "removing unnecessary text"): an ODF's cables have their letters again, on the drawing as in its Cable Entry.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (tests/splice-fixture.cjs, _odnnet.cjs).
   Run: node --test tests/regression/splice-letters-on-the-drawing.spec.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), P = require('./_splice-app.cjs'), H = P.H, W = require('./_odnnet.cjs'), V1 = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs'), R = require('./_app.cjs');
/** The letters on the ODN's drawing: [{ sheet, end, l, over: the words or letters it covers, off: how far its edge is from its cable's line (or on past the line's end, over the cable's tag), line: a line drawn to it }]. */
const onDrawing = (fr) => fr.evaluate(() => {
  const SP = window.Splice, ST = window.AskPage.state, S = ST.sheets[ST.view], H = SP.SHEET.H, p = window.AskPage.panel().place(), seg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, m = 6 / Math.sqrt(L || 1), t = L ? Math.max(-m, Math.min(1 + m, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t); };
  return [...document.querySelectorAll('.otl [data-end]')].map((g) => { const n = +g.closest('.osh').dataset.sheet, c = g.querySelector('circle'), x = +c.getAttribute('cx'), y = H - c.getAttribute('cy'), r = +c.getAttribute('r'), foot = [x, y], e = p.ends[g.dataset.end];
    const lines = S[n].prims.filter((q) => q.k === 'pl' && !q.close && q.tr && (Array.isArray(q.tr[0]) ? q.tr : [q.tr]).some((t) => t[1] === e.fid)), off = e.t === 'cab' ? Math.min(...lines.flatMap((q) => q.pts.slice(1).map((b, i) => seg(foot, q.pts[i], b)))) : 0;
    return { sheet: n, end: g.dataset.end, l: g.querySelector('text').textContent, off: Math.max(0, off - r), line: !!g.querySelector('line'), x, y, r, over: S[n].prims.filter((q) => { if (q.k !== 'tx' || !String(q.s).trim()) return false; const b = SP.primBox([q]); return x - r * 0.8 < b[2] && x + r * 0.8 > b[0] && y - r * 0.8 < b[3] && y + r * 0.8 > b[1]; }).map((q) => q.s) }; });
});
test('on a phone too: every letter whole on its sheet, also where the drawing is small', { timeout: 100000 }, async (t) => {
  const env = await R.start(); t.after(() => env.stop()); const name = 'DEMO LETTERS PHONE', L = W.toApp(name), { page, errors } = await env.open({ dev: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, user: R.JUAN, project: name, projects: { [name]: { recs: L.recs, meta: L.meta } } }), fr = await Q.openSplicing(page); let n = 0;
  for (const v of ['sld', 'det']) { await fr.evaluate((x) => document.querySelector(`[data-view="${x}"]`).click(), v); await fr.waitForSelector('.osh svg'); const refs = await fr.evaluate(() => { const B = window.AskPage.state.B; return B.joints.map((j) => 'clo:' + j.fid).concat(B.lcps.map((l) => 'lcp:' + l.key), 'pt:' + (B.odf.rec || B.olt.id)); });
    for (const ref of refs) { await fr.evaluate((r) => window.AskPage.panel().open(r), ref); await page.waitForTimeout(140); const S = await fr.evaluate(() => [window.Splice.SHEET.W, window.Splice.SHEET.H]); for (const g of await onDrawing(fr)) { n++; assert.ok(g.x - g.r >= 0 && g.y - g.r >= 0 && g.x + g.r <= S[0] && g.y + g.r <= S[1], `${v} ${ref}: ${g.l} at ${g.x}, ${g.y} is off the sheet`); assert.deepEqual(g.over, [], `${v} ${ref}: ${g.l} over words`); } } }
  assert.ok(n >= 12, `${n} letters`); assert.deepEqual(errors, []);
});
for (const [ver, N] of [[2, W], [1, V1]]) test(`ODN, Version ${ver}: every closure and LCP: each cable end has its letter on both drawings, the panel’s own; the ODF’s cables too`, { timeout: 110000 }, async (t) => {
  const env = await R.start(); t.after(() => env.stop()); const name = `DEMO ODN LETTERS ${ver}`, L = N.toApp(name), { page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: name, projects: { [name]: { recs: L.recs, meta: L.meta } } }), fr = await Q.openSplicing(page); let n = 0, near = 0;
  for (const v of ['sld', 'det']) {
    await fr.click(`[data-view="${v}"]`); await fr.waitForSelector('.osh svg'); const refs = await fr.evaluate(() => { const B = window.AskPage.state.B; return B.joints.map((j) => 'clo:' + j.fid).concat(B.lcps.map((l) => 'lcp:' + l.key), 'pt:' + (B.odf.rec || B.olt.id)); });
    for (const ref of refs) {
      await fr.evaluate((r) => window.AskPage.panel().open(r), ref); await page.waitForTimeout(140); const tag = await fr.evaluate(() => { const p = window.AskPage.panel().place(); return Object.fromEntries(p.order.filter((k) => p.ends[k].t === 'cab').map((k) => [k, p.tag[k]])); }), G = await onDrawing(fr); n += G.length; if (ref.startsWith('pt:')) assert.deepEqual(G.map((g) => g.l), ['A'], `${v}: the ODF’s cable`);
      assert.deepEqual(Object.fromEntries(G.filter((g) => g.end in tag).map((g) => [g.end, g.l]).sort()), Object.fromEntries(Object.entries(tag).sort()), `${v} ${ref}: every cable end, with the panel’s letter`);
      G.forEach((g) => { assert.deepEqual(g.over, [], `${v} ${ref}: ${g.l} over words`); assert.ok(g.off < 3, `${v} ${ref}: ${g.l} is ${g.off} from its cable`); assert.equal(g.line, false, `${v} ${ref}: ${g.l} has a line`); }); near += G.filter((g) => g.off < 0.35).length; G.forEach((a, i) => G.slice(i + 1).forEach((b) => assert.ok(a.sheet !== b.sheet || Math.hypot(a.x - b.x, a.y - b.y) >= (a.r + b.r) * 0.95, `${v} ${ref}: ${a.l} over ${b.l}`)));
    }
  }
  assert.ok(n > 20, `${n} letters`); assert.ok(near >= n * 0.7, `${near} of ${n} touch their cable`); await fr.evaluate(() => window.AskPage.panel().close()); await page.waitForTimeout(100); assert.equal(await fr.evaluate(() => document.querySelectorAll('.otl').length), 0, 'gone with the panel'); assert.deepEqual(errors, []);
});
test('ACCESS: all three cable ends of a closure have their letters on the drawing, the two open ones lit', { timeout: 100000 }, async (t) => {
  const env = await P.start(); t.after(() => env.stop()); const edit = (b) => { b.meta.net = 'ACCESS'; }, b0 = H.F.build(); edit(b0); const pr = H.AK.fromApp(H.F.hostData(b0)), A = Object.assign(H.AK.freshAnswers(pr), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 3, countDone: true });
  const { page, errors } = await P.openApp(env, { edit, splice2: P.kept({ A, set: { stage: 'plan', tube: 'lowest', rows: 3, sldRows: 2, ports: 1 } }) }), f = await P.openSplicing(page), S = (fn, a) => f.evaluate(fn, a);
  for (const v of ['sld', 'det']) {
    await S((k) => { window.UI.setView(k); window.UIstage.fit(); window.UIpanel.openPanel('enc:d7tp20'); }, v); await page.waitForTimeout(600); const o = await S(() => { const q = (s) => [...document.querySelectorAll(s)]; return { ports: Object.fromEntries(q('#cxFace .fport[data-cx="port"]').map((g) => [g.getAttribute('data-v'), g.querySelector('.fsz').textContent]).sort()), on: Object.fromEntries(q('#selL .sidelit, #selL .sideoth').map((g) => [g.getAttribute('data-key'), (g.querySelector('.sdbadge text') || {}).textContent]).sort()), lit: q('#selL .sidelit').length }; });
    assert.equal(Object.keys(o.ports).length, 3); assert.deepEqual(o.on, o.ports, `${v}: the drawing says the ports’ letters`); assert.equal(o.lit, 2);
  } assert.deepEqual(errors, []);
});
