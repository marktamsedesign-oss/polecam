/* Regression test. What the user saw (the app scan of 2026-12-14, C13): the company logo is kept per phone, so a project shared to someone of another
   company printed the receiver's logo on the sender's plan (or, with none on that phone, no logo where the sender's plan had one).
   Fixed in beta 7.57 / 2.45.58: the logo the plan used travels with a whole share (once per file, by its hash), is kept for that project only, and its
   plans (the plan's ZIP and the CEF plan's title block) print it on the other company's phone; a plan that had no logo prints none there, not the
   receiver's; the receiver's own projects keep the receiver's logo.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. If it fails, a plan prints another company's logo again. Every name, company and place here is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');

const SEED = fs.readFileSync(path.join(R.root, 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
const SEEDS = [SEED, 'plan-seed-made-up-blocks.dxf'];
const NAME = 'RG LOGO DEMO', NAME2 = 'RG NO LOGO DEMO', OWN = 'RG PEDRO OWN';
const LOGO = /COMPANY_LOGO\.(png|jpg)$/;
const logoOf = (e) => { const k = e.names.find((n) => LOGO.test(n)); return k ? e.data[k] || '?' : ''; };
let env;
test.before(async () => { env = await R.start(); });
test.after(async () => { if (env) await env.stop(); });

test('a project shared to another company prints the sender’s logo there; a plan with no logo prints none; the receiver’s own projects keep theirs', { timeout: 900000 }, async () => {
  const meta = (n) => ({ mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' });
  const recs = R.poles(NAME, 3, { tag: 'rg26lga' }), recs2 = R.poles(NAME2, 3, { tag: 'rg26lgb', first: 9201 }), own = R.poles(OWN, 3, { tag: 'rg26lgc', first: 9301 });
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs, meta: { ...meta(), links: R.row(recs) } }, [NAME2]: { recs: recs2, meta: { ...meta(), links: R.row(recs2) } } }, seed: SEEDS });
  const B = await env.open({ dev: R.COMPUTER, user: R.PEDRO, projects: { [OWN]: { recs: own, meta: { ...meta(), links: R.row(own) } } }, seed: SEEDS });
  try {
    const juan = await R.logoPut(A.page, '#0b5'), pedro = await R.logoPut(B.page, '#c22');
    assert.notEqual(juan, pedro, 'two companies, two logos');

    /* Juan's plan with his logo: shared to Pedro (another company), opened, its plan exported on Pedro's computer */
    assert.equal(logoOf(await R.exportPlan(A.page, LOGO)), juan, 'Juan’s plan prints his logo');
    const f1 = await R.share(env, A.page, NAME, 'logo1.zip');
    const a1 = await R.openWith(B.page, f1, 'Open', ['Open anyway', 'Open']);
    assert.match(a1.t, /Project from Juan Demo/);
    await R.openProject(B.page, NAME);
    assert.equal(logoOf(await R.exportPlan(B.page, LOGO)), juan, 'on Pedro’s computer, Juan’s project prints Juan’s logo (not Pedro’s)');
    const cefJ = await B.page.evaluate(() => window.__polecam.shareOpen.logoHash()), mineJ = await A.page.evaluate((n) => window.__polecam.shareOpen.logoHash(n), NAME);
    assert.equal(cefJ, mineJ, 'the logo kept for the project (the CEF plan’s title block uses the same) is Juan’s');

    /* Pedro's own project: his own logo, as before */
    await R.openProject(B.page, OWN);
    assert.equal(logoOf(await R.exportPlan(B.page, LOGO)), pedro, 'Pedro’s own project prints Pedro’s logo');

    /* Juan's company with no logo: his plan has none, and so has it on Pedro's computer */
    await A.page.evaluate(async () => { await new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').delete('~logo'); tx.oncomplete = () => { d.close(); res(); }; }; }); });
    await R.openProject(A.page, NAME2);
    assert.equal(logoOf(await R.exportPlan(A.page, LOGO)), '', 'Juan’s plan now has no logo');
    const f2 = await R.share(env, A.page, NAME2, 'logo2.zip');
    await R.openWith(B.page, f2, 'Open', ['Open anyway', 'Open']);
    await R.openProject(B.page, NAME2);
    assert.equal(logoOf(await R.exportPlan(B.page, LOGO)), '', 'on Pedro’s computer it prints no logo either (not Pedro’s)');
    await R.openProject(B.page, OWN);
    assert.equal(logoOf(await R.exportPlan(B.page, LOGO)), pedro, 'and Pedro’s own project still prints his');
    assert.deepEqual([...A.errors, ...B.errors], [], 'no error on the page');
  } finally { await A.ctx.close(); await B.ctx.close(); }
});
