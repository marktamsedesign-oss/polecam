/* Regression test (data links 20 and 40; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: the BOQ of an As-Built said planned 0 for the lines in clusters, the fiber splices
   and the terminations, though its As-Plan, on the same phone, has them; the difference said that all of them were extra.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: a reference KMZ has no cluster lines and no splicing. Those rows (and the patch cords) take their planned number from the BOQ of the As-Plan the As-Built was started from, when it is
   on the device; when it is not, their planned and difference are empty, with a note why: never 0. ODN, ACCESS and CORE, in the Excel file and in the completion report. The other rows and what
   was built stay as they were.
   (Changed on purpose in Beta 7.76.1 / 2.45.78, the owner's choice "Kept from the start": an As-Built keeps those figures now, so the As-Plan taken off the phone empties them only for one that has none
   kept, as those started before 7.76.1: here they are taken out first. link-as-built-planned-figures-kept-from-the-start.spec.cjs has the rule.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, ../odn-guard-fixture.cjs).
   Run: node --test tests/regression/link-as-built-boq-planned-numbers.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), A = require('../link-guard-as-built.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (pts) => pts.map(([x, y]) => { const q = N.at(x, y); return [q.lat, q.lon]; }), OWN = /^(Lines \| In clusters|Fiber splice|Fiber termination|Patch cord)/;
/* { 'item | size': [planned, built, difference] } of those rows; of the other rows */
const own = (rows) => Object.fromEntries(rows.filter((r) => OWN.test(`${r[0]} | ${r[1]}`)).map((r) => [`${r[0]} | ${r[1]}`, r.slice(3, 6)])), rest = (rows) => rows.filter((r) => !OWN.test(`${r[0]} | ${r[1]}`));
/** The BOQ page of the completion report, as it goes into the PDF. */
const report = (page) => page.evaluate(async () => { const X = window.PoleReports, V = window.__polecam, n = V.S.project; if (!X.__cp) { X.__cp = X.completionPdf; X.completionPdf = function (o) { window.__rep = o.tables; return X.__cp.apply(this, arguments); }; } window.__rep = null; V.S.meta[n] = { ...V.S.meta[n], completedAt: '2026-12-20T08:00:00.000Z' };
  document.getElementById('doCompletion').click(); for (let i = 0; i < 200 && !(window.__rep && !document.getElementById('resultBox').hidden); i++) await new Promise((f) => setTimeout(f, 100)); document.getElementById('resultBox').hidden = true; const T = window.__rep[0]; return { rows: T.rows.map((r) => r.cells), tones: T.rows.map((r) => r.tones && r.tones[5]), notes: T.notes.map((x) => x.t) }; });
/** The As-Built name as one started before 7.76.1: no figures kept with it. */
const unkept = (page, name) => page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], F = { ...m.fromPlan }; if (!F.boq) throw new Error('none kept'); delete F.boq; V.S.meta[n] = { ...m, fromPlan: F }; V.persist(); }, name);
/** The As-Plan deleted from the device (Projects › its card › Delete), the As-Built open again. */
async function off(page, plan, built) {
  await R.openProject(page, plan); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); await page.click(`button.tmtool.del[aria-label="Delete ${plan}"]`); await R.asked(page); await R.press(page, 'Delete');
  for (let i = 0; i < 40 && await page.evaluate((n) => window.__polecam.S.projects.includes(n), plan); i++) await page.waitForTimeout(150); await R.openProject(page, built);
}
const emptied = (f, was, why) => { const o = own(f.rows), w = own(was.rows); assert.deepEqual(Object.keys(o), Object.keys(w)); for (const k of Object.keys(o)) assert.deepEqual(o[k], ['', w[k][1], ''], `${k}: empty, never 0`); assert.ok(f.notes.some((t) => why.test(t)), `the note: ${f.notes.join(' | ')}`); assert.deepEqual(rest(f.rows), rest(was.rows), 'the other rows as they were'); };

test('ODN: a cluster of 40 lines and its splicing, an As-Built with nothing changed: planned = built; the As-Plan taken off the phone: empty, with a note', { timeout: 300000 }, async () => {
  const P = 'DEMO LINK PLANNED', B = `${P} BUILT`, L = W.toApp(P, { meta: { odn: { ver: 2, nap: 16, areas: [{ id: 'cl1', k: 'cluster', name: 'cluster1 - 40L', lines: 40, pts: ll([[-20, 40], [270, 40], [270, 440], [-20, 440]]) }] } } });
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); const f = await K.boqFile(page), want = { 'Lines | In clusters': [40, 40, 0], 'Fiber splice | Fusion': [21, 21, 0], 'Fiber termination | Port': [24, 24, 0] };
    assert.deepEqual(own(f.rows), want, 'the BOQ file'); const r = await report(page); assert.deepEqual(own(r.rows), want, 'the completion report'); assert.deepEqual(rest(f.rows).filter((x) => x[0] === 'NAP').map((x) => x.slice(3, 6)), [[9, 9, 0]]);
    await unkept(page, B); await off(page, P, B); emptied(await K.boqFile(page), f, /DEMO LINK PLANNED.*not on this computer/); const r2 = await report(page); emptied(r2, r, /DEMO LINK PLANNED.*not on this computer/); assert.ok(r2.rows.every((x, i) => (x[5] === '' ? r2.tones[i] == null : true)), 'an empty difference is not green'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
for (const net of ['access', 'core']) test(`the guard's As-Plan as ${net.toUpperCase()}: planned as its own BOQ says; taken off the phone: empty, with a note`, { timeout: 300000 }, async () => {
  const { errors, out, more } = await A.asBuilt(R, env, net, async (page, b) => {
    const built = await page.evaluate(() => window.__polecam.S.project), f = await K.boqFile(page), r = await report(page); await R.openProject(page, b.name); const own1 = await page.evaluate(() => window.__polecam.splice.boq()); await unkept(page, built); await off(page, b.name, built); return { f, r, own1, name: b.name, f2: await K.boqFile(page) }; });
  assert.deepEqual(errors, []); const plan = Object.fromEntries(more.own1.filter((r) => OWN.test(`${r[0]} | ${r[1]}`)).map((r) => [`${r[0]} | ${r[1]}`, r[3]])), o = own(more.f.rows); assert.ok(plan['Fiber splice | Fusion'] > 0 && plan['Fiber termination | Port'] > 0, JSON.stringify(plan));
  assert.deepEqual(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[0]])), plan, 'planned: the As-Plan\'s own BOQ'); for (const v of Object.values(o)) assert.equal(v[2], v[1] - v[0]); assert.deepEqual(own(more.r.rows), o, 'the completion report'); assert.ok(out.boqFile.rows.length); emptied(more.f2, more.f, /not on this computer/);
});
