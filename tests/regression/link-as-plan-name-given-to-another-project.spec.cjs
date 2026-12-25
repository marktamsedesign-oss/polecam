/* Regression test (data links 20 and 40; the owner's gap 33, 25 Dec 2026). What the user saw: an As-Plan was deleted, and another project later got its name. The As-Built then said that its As-Plan "has changed
   since", listed the other project's quantities and offered "Take the As-Plan as it is now": one tap would have put them in the planned column.
   Found: 2026-12-25. Fixed in: Beta 7.79 / 2.45.81 (it corrects gap 28 of beta 7.78, which looked by the records first and then by the name).
   The rule: a project is an As-Built's As-Plan only when it holds one of the records the As-Built came from (fromPlan). The name kept says which one is meant, and never finds one. An As-Built with none of those
   records left is not compared: its kept planned figures stay, with a note. No planned figure kept at the start changes by itself; an As-Plan that really changed is said, with the button, as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-as-plan-name-given-to-another-project.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO PLAN', B = 'DEMO PLAN BUILT', X = 'DEMO OTHER', TAKE = 'Take the As-Plan as it is now', SPL = { 'Fiber splice | Fusion': 21, 'Fiber termination | Port': 24 }, PLANNED = { 'NAP | 16 ports (1 × 1:16)': 9, ...SPL };
const net1 = (net) => ({ box: (id) => (/^(a2|a5|b2)$/.test(id) ? { nap: true, nap2: false, nap2Id: '', boq: { napType: 'NAP 1x16', napSt: 'New' } } : null), meta: { net, odn: undefined } });
const fig = (f, i) => Object.fromEntries(f.rows.filter((r) => /^(Fiber splice|Fiber termination|NAP)$/.test(r[0])).map((r) => [`${r[0]} | ${r[1]}`, r[i]])), about = (f) => f.notes.filter((t) => /As-Plan “|That As-Plan|which has them/.test(t));
const built = async (page) => { await R.openProject(page, B); await N.synced(page); return K.boqFile(page); }, button = async (page) => { await K.exportChecks(page); await page.waitForTimeout(900); return (await K.exportChecks(page)).filter((x) => x.b === TAKE); };
/** A project renamed, and one deleted, as a person does: Projects › Project details. */
async function rename(page, from, to) {
  await R.openProject(page, from); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500); await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { if (d.querySelector('#renameProject')) d.open = true; }); });
  await page.fill('#renameProject', to); await page.click('#doRename'); for (let i = 0; i < 60 && (await page.evaluate(() => window.__polecam.S.project)) !== to; i++) await page.waitForTimeout(100); assert.equal(await page.evaluate(() => window.__polecam.S.project), to, 'renamed'); await R.settled(page); await R.closeAll(page);
}
async function remove(page, n) { await R.openProject(page, n); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); await page.click(`button.tmtool.del[aria-label="Delete ${n}"]`); await R.asked(page); await R.press(page, 'Delete'); for (let i = 0; i < 40 && await page.evaluate((x) => window.__polecam.S.projects.includes(x), n); i++) await page.waitForTimeout(150); assert.ok(!await page.evaluate((x) => window.__polecam.S.projects.includes(x), n), 'deleted'); await R.settled(page); await R.closeAll(page); }
/** DEMO PLAN (an ODN's with its splicing kept, as a person's export keeps it), its As-Built, and DEMO OTHER: the same network, two NAPs fewer. */
async function start(dev, net) {
  const o = net ? net1(net) : undefined, L = W.toApp(P, o), M = W.toApp(X, o); M.recs.filter((r) => /^DP-(A7|B3)$/.test(r.poleId)).forEach((r) => { Object.assign(r, { nap: false, napId: '', nap2: false, nap2Id: '', boq: { ...r.boq, napType: '', nap2Type: '' } }); });
  const e = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, [X]: { recs: M.recs, meta: M.meta } } }), { page } = e; await N.synced(page); if (!net) { const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(500); }
  await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); return e;
}
const swap = async (page) => { await remove(page, P); await rename(page, X, P); };

test('the As-Plan deleted, its name given to another project: the kept planned figures, “not on this computer”, no button', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await start(R.COMPUTER); try {
    const f0 = await K.boqFile(page); assert.deepEqual(fig(f0, 3), PLANNED); await swap(page); const f = await built(page); assert.deepEqual(fig(f, 3), PLANNED); assert.deepEqual(f.rows, f0.rows, 'no figure changed'); assert.equal(about(f).length, 1, `${f.notes}`); assert.match(about(f)[0], /That As-Plan is not on this computer/); assert.doesNotMatch(about(f)[0], /has changed since/); assert.deepEqual(await button(page), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('phone, one started before 7.76.1 (nothing kept): the planned splices and terminations empty, for its own As-Plan is not on the phone; its loss budget is not the other’s', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await start(R.PHONE); try {
    await page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], F = { ...m.fromPlan }; delete F.boq; delete F.loss; V.S.meta[n] = { ...m, fromPlan: F }; V.persist(); }, B); await swap(page); const f = await built(page), s = fig(f, 3); Object.keys(SPL).forEach((k) => assert.ok(s[k] == null || s[k] === '', `${k}: ${s[k]}`)); const a = about(f); assert.equal(a.length, 1, `${f.notes}`); assert.match(a[0], /“DEMO PLAN”, which has them, is not on this phone/); assert.deepEqual(await button(page), []);
    const fr = await Q.openSplicing(page); assert.deepEqual(await fr.evaluate(() => Object.keys(window.AskPage.state.lossPlan || (window.AskPage.state.ctx || {}).lossPlan || {})), [], 'no planned budget from the other project'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const net of ['core', 'access']) test(`${net.toUpperCase()}: the same: planned NAP 9, nothing about a change, no button`, { timeout: 300000 }, async () => {
  const n16 = (f) => f.rows.filter((r) => r[0] === 'NAP' && r[1] === 'NAP 1x16').map((r) => r.slice(3, 6)), { page, ctx, errors } = await start(R.COMPUTER, net); try {
    assert.deepEqual(n16(await K.boqFile(page)), [[9, 9, 0]]); await swap(page); const f = await built(page); assert.deepEqual(n16(f), [[9, 9, 0]]); assert.ok(!f.notes.some((t) => /has changed since/.test(t)), `${f.notes}`); assert.deepEqual(await button(page), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('none of the As-Plan’s records left in the As-Built: its planned figures stay, not compared, and said; the As-Plan renamed: the note has the new name', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await start(R.COMPUTER), day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); try {
    await page.evaluate(async (n) => { const V = window.__polecam; V.points.filter((p) => p.project === n).forEach((p) => { delete p.fromPlan; }); await V.renderPoles(); }, B); await R.openProject(page, P); await N.synced(page); await K.takeBoxes(page, 'DP-A7'); const f = await built(page); assert.deepEqual(fig(f, 3), PLANNED); const at = (await R.metaOf(page, B)).fromPlan.at;
    const note = (n) => `The planned figures are the As-Plan “${n}”’s as of ${day(at)}, when this As-Built started. None of its records is left in this As-Built, so it is not compared with the As-Plan now.`; assert.deepEqual(about(f), [note(P)]); assert.deepEqual(await button(page), []);
    await rename(page, P, 'DEMO PLAN REV1'); assert.deepEqual(about(await built(page)), [note('DEMO PLAN REV1')], 'a rename still reaches it'); await page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], F = { ...m.fromPlan }; delete F.boq; V.S.meta[n] = { ...m, fromPlan: F }; V.persist(); }, B); const g = await built(page), s = fig(g, 3); Object.keys(SPL).forEach((k) => assert.ok(s[k] == null || s[k] === '', `${k}: ${s[k]}`)); assert.equal(about(g).length, 1, `${g.notes}`); assert.match(about(g)[0], /None of the As-Plan “DEMO PLAN REV1”’s records is left in this As-Built/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a guard: the As-Plan really changed: “9, now 8” and the button, as before', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await start(R.COMPUTER); try {
    await R.openProject(page, P); await N.synced(page); await K.takeBoxes(page, 'DP-A7'); const f = await built(page); assert.deepEqual(fig(f, 3), PLANNED); assert.equal(about(f).length, 1); assert.match(about(f)[0], /has changed since[^]* 9, now 8/); assert.equal((await button(page)).length, 1); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
