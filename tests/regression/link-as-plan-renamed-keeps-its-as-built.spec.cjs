/* Regression test (data links 20 and 40; the owner's gap 28, 25 Dec 2026). What the user saw: an As-Plan that has an As-Built was renamed. From then on the As-Built's BOQ said "That As-Plan is not on this
   phone", although it was; when the plan changed, nobody was told, and the button that takes it as it is now was not there; an As-Built started before 7.76.1 lost its planned splices and terminations;
   and when another project got the old name, the As-Built compared itself with that one.
   Found: 2026-12-25. Fixed in: Beta 7.78 / 2.45.80.
   The rule: an As-Built finds its As-Plan by its records (each one's fromPlan, the As-Plan record's id) first, then by the name kept (meta.fromPlan.name). Renaming the As-Plan writes the new name in its
   As-Builts; one that an earlier rename cut off is found again without anything written. No figure changes by it, no approval ends, nothing is taken by itself. An As-Plan deleted: as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-as-plan-renamed-keeps-its-as-built.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO PLAN', P2 = 'DEMO PLAN REV1', B = 'DEMO PLAN BUILT', TAKE = 'Take the As-Plan as it is now';
/** A project renamed as a person does: Projects › Project details › Rename. */
async function rename(page, from, to) {
  await R.openProject(page, from); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500); await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { if (d.querySelector('#renameProject')) d.open = true; }); });
  await page.fill('#renameProject', to); await page.click('#doRename'); for (let i = 0; i < 60 && (await page.evaluate(() => window.__polecam.S.project)) !== to; i++) await page.waitForTimeout(100); assert.equal(await page.evaluate(() => window.__polecam.S.project), to, 'renamed'); await R.settled(page); await R.closeAll(page);
}
const nameOf = (page) => page.evaluate((n) => window.__polecam.S.meta[n].fromPlan.name, B), about = (f) => f.notes.filter((t) => /As-Plan “|That As-Plan|which has them/.test(t));
const NAP = 'NAP | 16 ports (1 × 1:16)', fig = (f, i) => Object.fromEntries(f.rows.filter((r) => /^(Fiber splice|Fiber termination|NAP)$/.test(r[0])).map((r) => [`${r[0]} | ${r[1]}`, r[i]])), PLANNED = { [NAP]: 9, 'Fiber splice | Fusion': 21, 'Fiber termination | Port': 24 };
const built = async (page) => { await R.openProject(page, B); await N.synced(page); return K.boqFile(page); }, checks = async (page) => { await K.exportChecks(page); await page.waitForTimeout(900); return K.exportChecks(page); };
/** The As-Plan with its splicing kept (as a person's export keeps it), and the As-Built started from it. */
async function start(dev, more) {
  const L = W.toApp(P), o = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, ...(more || {}) } }), { page } = o;
  await N.synced(page); const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(500); await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); return o;
}
const said = (page, f, w) => { const a = about(f); assert.equal(a.length, 1, `${f.notes}`); assert.ok(a[0].includes(`“${P2}”`), a[0]); assert.match(a[0], /has changed since/); assert.match(a[0], w); assert.doesNotMatch(a[0], /not on this/); };

test('renamed: the As-Built follows; the plan changed later is said with its new name; one cut off by an earlier rename; the old name used again; deleted', { timeout: 300000 }, async () => {
  const five = { recs: [0, 1, 2, 3, 4].map((i) => N.pole('DEMO OTHER', `other${i}`, `DX-${i}`, 900 + i * 40, 0)), meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', net: 'odn', odn: { ver: 2, nap: 16 }, links: [], fibers: [] } };
  const { page, ctx, errors } = await start(R.COMPUTER, { 'DEMO OTHER': five });
  try {
    const f0 = await K.boqFile(page); assert.deepEqual(fig(f0, 3), PLANNED); assert.deepEqual(about(f0), []); const m0 = await R.metaOf(page, B);
    /* 1: straight after the rename */
    await rename(page, P, P2); assert.equal(await nameOf(page), P2, 'the new name in its As-Built'); const f1 = await built(page); assert.deepEqual(f1.rows, f0.rows, 'no figure changed'); assert.deepEqual(about(f1), [], 'nothing to say'); const m1 = await R.metaOf(page, B); assert.deepEqual({ ...m1.fromPlan, name: P }, m0.fromPlan, 'the name alone'); assert.equal(await page.evaluate((n) => window.__polecam.S.refs[n].name, B), `${P} (As-Plan)`, 'the reference keeps the name of its day');
    /* 2: the plan changed after it */
    await R.openProject(page, P2); await N.synced(page); await K.takeBoxes(page, 'DP-A7'); const f2 = await built(page); assert.deepEqual(fig(f2, 3), PLANNED, 'planned as at the start'); said(page, f2, /NAP 16 ports \(1 × 1:16\)[^;]* 9, now 8/); const c2 = (await checks(page)).find((x) => x.b === TAKE); assert.ok(c2, 'the button'); assert.ok(c2.t.includes(`“${P2}”`) && /9, now 8/.test(c2.t), c2.t);
    /* 3: cut off by a rename of an earlier version */
    await page.evaluate(([n, o]) => { const V = window.__polecam, m = V.S.meta[n]; V.S.meta[n] = { ...m, fromPlan: { ...m.fromPlan, name: o } }; V.persist(); }, [B, P]); const f3 = await built(page); assert.deepEqual(f3.rows, f2.rows); assert.deepEqual(about(f3), about(f2), 'found by its records'); assert.ok((await checks(page)).some((x) => x.b === TAKE)); assert.equal(await nameOf(page), P, 'nothing written by looking');
    /* 4: the old name given to another project */
    await rename(page, 'DEMO OTHER', P); assert.equal(await nameOf(page), P); const f4 = await built(page); assert.deepEqual(f4.rows, f2.rows); assert.deepEqual(about(f4), about(f2), 'never the other project'); const c4 = (await checks(page)).find((x) => x.b === TAKE); assert.ok(c4 && c4.t.includes(`“${P2}”`) && /9, now 8/.test(c4.t), JSON.stringify(c4));
    await rename(page, P, 'DEMO OTHER'); await rename(page, P2, 'DEMO PLAN REV2'); assert.equal(await nameOf(page), 'DEMO PLAN REV2', 'one cut off is told the next new name'); await rename(page, 'DEMO PLAN REV2', P2);
    /* 7: really deleted */
    await R.openProject(page, P2); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); await page.click(`button.tmtool.del[aria-label="Delete ${P2}"]`); await R.asked(page); await R.press(page, 'Delete'); for (let i = 0; i < 40 && await page.evaluate((n) => window.__polecam.S.projects.includes(n), P2); i++) await page.waitForTimeout(150);
    const f7 = await built(page); assert.deepEqual(f7.rows, f0.rows, 'the kept figures'); assert.equal(about(f7).length, 1); assert.match(about(f7)[0], /That As-Plan is not on this computer/); assert.ok(!(await checks(page)).some((x) => x.b === TAKE)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('phone: one started before 7.76.1 (nothing kept), its As-Plan renamed: planned splices and terminations from it as it is today, and said', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await start(R.PHONE);
  try {
    await page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], F = { ...m.fromPlan }; delete F.boq; V.S.meta[n] = { ...m, fromPlan: F }; V.persist(); }, B); await rename(page, P, P2); const f = await built(page); assert.deepEqual(fig(f, 3), PLANNED); assert.equal(about(f).length, 1, `${f.notes}`); assert.match(about(f)[0], /as it is today/); assert.ok(about(f)[0].includes(`“${P2}”`)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const net of ['core', 'access']) test(`${net.toUpperCase()}: renamed, one NAP off: planned as at the start, said with the new name, and the button`, { timeout: 300000 }, async () => {
  const L = W.toApp(P, { box: (id) => (/^(a2|a5|b2)$/.test(id) ? { nap: true, nap2: false, nap2Id: '', boq: { napType: 'NAP 1x16', napSt: 'New' } } : null), meta: { net, odn: undefined } }), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const n16 = (f) => f.rows.filter((r) => r[0] === 'NAP' && r[1] === 'NAP 1x16').map((r) => r.slice(3, 6));
  try {
    await N.synced(page); await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); assert.deepEqual(n16(await K.boqFile(page)), [[9, 9, 0]]); await rename(page, P, P2); assert.equal(await nameOf(page), P2); await N.synced(page); await K.takeBoxes(page, 'DP-A7');
    const f = await built(page); assert.deepEqual(n16(f), [[9, 9, 0]]); said(page, f, /NAP NAP 1x16[^;]* 9, now 8/); assert.ok((await checks(page)).some((x) => x.b === TAKE)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
