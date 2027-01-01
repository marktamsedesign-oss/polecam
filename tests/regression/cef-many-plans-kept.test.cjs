/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E18; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a project with more than 40 CEF plans lost the 41st (cefClean kept 40 and dropped the rest at the next read, without a
   word); the "deleted" marks were cut at 200, so a plan deleted after the 200th could come back from a share.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E18).
   Run: node --test tests/regression/cef-many-plans-kept.test.cjs
   The CEF plans' pure part of app.js (from `const CEF_P` to cefPlans) and cefSave, run on their own with stand-ins for the app around them.
   500 plans and 5,000 marks are kept; above that it is said: in the App log once (counts only), and a new plan that would be the 501st is
   not saved and the user is told why (never dropped later). The project and its plans are made up. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'app.js'), 'utf8');
const part = (from, to) => {
  const a = source.indexOf(from), b = source.indexOf(to);
  assert.ok(a > 0 && b > a, `the part is in app.js (${from.trim()})`);
  return source.slice(a, b);
};
const CODE = part("  const CEF_P = 'CEF-plan'", "  /** Writes a project's CEF plans. */") + /* ((7.57, the merge deleted) its end: cefPut, a stand-in below) */
  part('  function cefSave(str) {', "  /** A site photo: the app's camera");

/** The pure part and cefSave in a context of their own: S.meta holds the project 'DEMO PLANS'. */
function load() {
  const logs = [], toasts = [], puts = [];
  const ctx = {
    S: { user: { name: 'Demo Surveyor', email: 'demo@example.com' }, meta: {} },
    LOG: { warn: (k, o) => logs.push([k, o]), info: () => {} },
    toast: (m) => toasts.push(String(m)),
    isAcc: () => false, svPurpose: () => 'CEF-plan',
    cefLockText: () => '', cefDrawn: () => true, cefFixOf: () => null,
    splCefCopy: () => Promise.resolve(),
    PUTS: puts, console,
  };
  vm.createContext(ctx);
  vm.runInContext(`${CODE}
    const pmeta = (name) => (S.meta && S.meta[name]) || { mode: 'survey' };
    function cefPut(name, G) { S.meta[name] = { ...pmeta(name), cef: G }; PUTS.push(G.plans.length); }

    this.out = { cefClean, cefOf, cefSave, open: (c) => { cefNow = c; } };`, ctx);
  return { ...ctx.out, ctx, logs, toasts, puts };
}
const SK = (n) => ({ site: { name: `DEMO SITE ${n}` }, els: [{ id: `el${n}`, k: 'OLT' }] });
const plan = (n) => ({ id: `cefdemo${String(n).padStart(4, '0')}`, pin: `pin${n}`, sk: SK(n), at: `2026-12-01T00:00:${String(n % 60).padStart(2, '0')}.000Z`, by: 'Demo Surveyor', o: 'demo@example.com' });
const plans = (n) => Array.from({ length: n }, (_, i) => plan(i + 1));
const when = (i) => new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString();

test('E18: 41 and 500 CEF plans of a project are all kept (the 41st was lost)', () => {
  const L = load();
  const a = L.cefClean({ plans: plans(41), gone: {} });
  assert.equal(a.plans.length, 41, 'the 41st plan is kept');
  assert.equal(a.plans[40].id, 'cefdemo0041');
  const b = L.cefClean({ plans: plans(500), gone: {} }, true);
  assert.equal(b.plans.length, 500, '500 plans are kept, from a file of another phone too');
  assert.deepEqual(L.logs, [], 'nothing said below the most');
});

test('E18: above 500 plans the rest is not dropped quietly: said once in the App log, with counts only', () => {
  const L = load();
  const a = L.cefClean({ plans: plans(503), gone: {} });
  L.cefClean({ plans: plans(503), gone: {} });
  assert.equal(a.plans.length, 500);
  const said = L.logs.filter(([k]) => k === 'cef.plans.max');
  assert.equal(said.length, 1, 'said once, not at every read');
  assert.deepEqual(JSON.parse(JSON.stringify(said[0][1])), { n: 503, max: 500 }, 'counts only: no plan id, site or name');
});

test('E18: 250 and 5,000 "deleted" marks are kept; above that the newest are kept (a plan deleted last does not come back)', () => {
  const L = load();
  const g = {}; for (let i = 0; i < 250; i++) g[`cefgone${i}`] = when(i);
  assert.equal(Object.keys(L.cefClean({ plans: [], gone: g }).gone).length, 250, 'the 201st mark and the rest are kept');
  const h = {}; for (let i = 0; i < 5003; i++) h[`cefgone${i}`] = when(i);
  const kept = L.cefClean({ plans: [], gone: h }).gone;
  assert.equal(Object.keys(kept).length, 5000);
  assert.ok(kept.cefgone5002 && kept.cefgone3, 'the newest marks are kept');
  assert.ok(!kept.cefgone0 && !kept.cefgone1 && !kept.cefgone2, 'the three oldest are the ones left out');
});

test('E18: a new plan saved in a project with 41 plans is kept; in a full project it is not saved and the user is told, once', () => {
  const L = load();
  L.ctx.S.meta['DEMO PLANS'] = { mode: 'survey', cef: { plans: plans(41), gone: {} } };
  L.open({ name: 'DEMO PLANS', id: 'cefdemoNEW1', pin: 'pinNEW1' });
  assert.equal(L.cefSave(JSON.stringify(SK('NEW1'))), true);
  assert.equal(L.cefOf('DEMO PLANS').plans.length, 42, 'the 42nd plan is there at the next read');
  assert.ok(L.cefOf('DEMO PLANS').plans.some((p) => p.id === 'cefdemoNEW1'));

  const F = load();
  F.ctx.S.meta['DEMO PLANS'] = { mode: 'survey', cef: { plans: plans(500), gone: {} } };
  F.open({ name: 'DEMO PLANS', id: 'cefdemoNEW2', pin: 'pinNEW2' });
  assert.equal(F.cefSave(JSON.stringify(SK('NEW2'))), false, 'not saved: the editor keeps it and tries again at its next save');
  assert.equal(F.cefSave(JSON.stringify(SK('NEW2b'))), false);
  assert.equal(F.puts.length, 0, 'nothing written, so no plan is dropped');
  assert.equal(F.cefOf('DEMO PLANS').plans.length, 500);
  assert.equal(F.toasts.length, 1, 'the user is told once for this plan');
  assert.match(F.toasts[0], /500 CEF plans/);
  assert.ok(F.logs.some(([k, o]) => k === 'cef.plans.full' && o.n === 500 && o.max === 500));
  F.open({ name: 'DEMO PLANS', id: 'cefdemo0007', pin: 'pin7' });
  assert.equal(F.cefSave(JSON.stringify(SK('7 CHANGED'))), true, 'a plan already there is still saved in a full project');
  assert.equal(F.cefOf('DEMO PLANS').plans.find((p) => p.id === 'cefdemo0007').sk.site.name, 'DEMO SITE 7 CHANGED');
});
