/* What the owner saw: an As-Plan's steps were Capture the poles, Site / ODF / ODC and POI, Link the route, Export the plan drawing, Back up and
   Complete. The CEF plan and the splicing details were not steps: a field user met them only through two small round buttons on the Drawing.
   Found: 2026-12-23 (the owner's navigation list, gap 1). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: right after Link the route, an As-Plan's steps have "CEF plan · <site>" for each new tower site (not an existing one, not an
   OLT), done once that site has a plan, and "Splicing details" once there are cables, done when ready ("Not made yet", what is left to answer or
   fix, "Ready"; "Checking…" only while it is worked out). An As-Built has the CEF step only where it has CEF plans. An Audit, a CEF-Plan and an
   acceptance task have neither. The next step names and opens them everywhere: Projects (#wfNext), the strip on a computer, the top of the records
   on a phone (#listNext) with the Drawing's own icons. They never block the completion (the owner: "steps only"), and are not the next step of a
   completed task. It fails if the plans drop out of the steps again.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/asplan-steps-cef-and-splicing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const FIRST = ['Capture the poles', 'Site, ODF / ODC and POI', 'Link the route'], LAST = ['Export the plan drawing', 'Back up the project', 'Complete the task'];
const CEF = 'CEF plan · MAPLE HILL', SPL = 'Splicing details';
const names = (L) => L.map((x) => x.t), one = (L, t) => { const x = L.find((s) => s.t === t); assert.ok(x, `the step ${t}: ${names(L).join(', ')}`); return x; };
/** The splicing's state worked out (its engine runs after the steps show). */
const settled = (page) => N.until(page, () => ![...document.querySelectorAll('#wfSteps .step')].some((s) => /Checking/.test(s.textContent)), null, 15);

for (const [dev, D] of [['a computer', N.DESK], ['a phone', N.PHONE412]]) {
  test(`1. ${dev}: the steps right after Link the route, their states as the plans are made, and Next opens the CEF plan, then the splicing`, async () => {
    const P = N.proj({ plans: ['cefcdr02'] }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    let L = await N.steps(page);
    assert.deepEqual(names(L), [...FIRST, CEF, SPL, ...LAST], 'one step for the new tower site, none for the existing one; then the splicing');
    assert.deepEqual(L.slice(0, 3).map((x) => x.done), [true, true, true]);
    assert.deepEqual([one(L, CEF).done, one(L, CEF).now, one(L, SPL).done], [false, true, false], 'not made yet; the CEF plan is next');
    assert.match(one(L, CEF).s, /^Not made yet/); assert.match(one(L, SPL).s, /^Not made yet/);
    assert.equal(await page.textContent('#wfNext'), `Next: ${CEF}`);
    await N.closeAll(page);
    let s = await N.nextStep(page);
    assert.deepEqual([s.title, s.btn], [`Next: ${CEF}`, 'Start'], `where the next step shows on ${dev}`); assert.match(s.line, /^Not made yet/); assert.equal(s.list, 0, 'one line, no list'); assert.doesNotMatch(s.text, /\d+ of \d+/, 'no step count');
    if (s.where === 'records') assert.equal(s.ico, 'i-cef', 'the Drawing\'s CEF icon');
    await N.runStep(page); const cf = await N.cefPage(page); assert.equal(await N.top(page), 'cefSheet');
    assert.deepEqual(await page.evaluate(() => { const c = window.__polecam.cef.now(); return [c.pin, c.name]; }), [N.S1, P.name], 'that site\'s plan'); assert.ok(cf);
    await page.evaluate(() => window.__cefHost.close()); await N.wait(page, 700); await N.closeAll(page);

    /* the CEF plan made (as the editor saves it) */
    await page.evaluate((n) => { const m = window.__polecam.S.meta[n]; m.cef = m.cef || {}; }, P.name);
    const plan = N.proj({}).meta.cef.plans.find((x) => x.pin === N.S1);
    await page.evaluate(([n, x]) => { window.__polecam.cef.put(n, x.id, x.sk, { pin: x.pin, at: x.at }); window.__polecam.persist(); window.__polecam.renderPoles(); }, [P.name, plan]);
    L = await N.steps(page); assert.equal(one(L, CEF).done, true, 'made: done'); assert.match(one(L, CEF).s, /^Made · saved /); assert.equal(one(L, SPL).now, true, 'the splicing is next');
    await N.closeAll(page); s = await N.nextStep(page); assert.deepEqual([s.title, s.btn], [`Next: ${SPL}`, 'Start']); if (s.where === 'records') assert.equal(s.ico, 'i-splice', 'the Drawing\'s splicing icon');
    await N.runStep(page); const fr = await N.splicePage(page); assert.equal(await N.top(page), 'spliceSheet');

    /* the splicing begun, not finished: what is left; then ready */
    await fr.evaluate(() => window.UIpanel.qAct('start', 'cfsite01')); assert.ok(await N.until(page, () => window.__polecam.splice.started()), 'begun');
    await N.wait(page, 600); await page.evaluate(() => window.__spliceHost.close()); await N.wait(page, 700); await N.closeAll(page);
    L = await N.steps(page); assert.ok(await settled(page), 'worked out'); L = await N.steps(page);
    assert.equal(one(L, SPL).done, false); assert.match(one(L, SPL).s, /\d+ questions? to answer/, 'what is left, in the app\'s own words'); assert.equal(one(L, SPL).now, true);
    await N.closeAll(page); s = await N.nextStep(page); assert.deepEqual([s.title, s.btn], [`Next: ${SPL}`, 'Open']); assert.match(s.line, /questions? to answer/);
    await N.runStep(page); await N.answer(await N.splicePage(page), true); assert.ok(await N.until(page, () => window.__polecam.splice.ready().then((r) => r.st === 'ok')), 'answered');
    await N.wait(page, 600); await page.evaluate(() => window.__spliceHost.close()); await N.wait(page, 700); await N.closeAll(page);
    await N.steps(page); assert.ok(await settled(page)); L = await N.steps(page);
    assert.deepEqual([one(L, SPL).done, one(L, SPL).s], [true, 'Ready.']); assert.equal(one(L, 'Export the plan drawing').now, true, 'then the next step goes on');
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. an As-Built: the CEF step only where it has CEF plans; no cables: no splicing step; an existing site or an OLT: no CEF step', async () => {
  const built = N.proj({ name: 'DEMO NAV BUILT WITH', purpose: 'As-built' }), none = N.proj({ name: 'DEMO NAV BUILT NONE', purpose: 'As-built', plans: [], tag: 'b' }), dry = N.proj({ name: 'DEMO NAV NO CABLE', cables: false, plans: [], tag: 'c' }),
    old = N.proj({ name: 'DEMO NAV OLD SITE', plans: [], tag: 'd', edit: (b) => { b.recs.find((r) => r.id === N.S1).status = 'Existing'; } }), olt = N.proj({ name: 'DEMO NAV OLT', plans: [], tag: 'e', edit: (b) => { b.recs.find((r) => r.id === N.S1).siteKind = 'OLT'; } });
  const { ctx, page, errors } = await N.open(env, { projects: N.set(built, none, dry, old, olt), project: built.name, dev: N.DESK });
  const want = { [built.name]: [CEF, SPL], [none.name]: [SPL], [dry.name]: [CEF], [old.name]: [SPL], [olt.name]: [SPL] };
  for (const [n, w] of Object.entries(want)) { await N.closeAll(page); await N.openProject(page, n); const L = names(await N.steps(page)); assert.deepEqual(L.filter((t) => /CEF plan|Splicing/.test(t)), w, n); assert.equal(L[L.indexOf(w[0]) - 1], 'Link the route', `${n}: right after Link the route`); }
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. an Audit, a CEF-Plan and a PAT have neither', async () => {
  const audit = N.proj({ name: 'DEMO NAV AUDIT', purpose: 'Audit', tag: 'f' }), cefp = { name: 'DEMO NAV CEF', recs: [], meta: { mode: 'survey', purpose: 'CEF-plan' } };
  const pat = { name: 'DEMO NAV PAT', recs: [{ id: 'navpat1', project: 'DEMO NAV PAT', kind: 'acceptance', element: 'Pole', poleId: 'CC-9901', poleType: 'Concrete', lat: 7.1, lon: 125.6, created: N.T0, updated: N.T0, takenAt: N.T0, by: 'Juan Demo', photos: [], details: [], defs: [] }], meta: { mode: 'acceptance', stage: 'PAT' } };
  const { ctx, page, errors } = await N.open(env, { projects: N.set(audit, cefp, pat), project: audit.name, dev: N.DESK });
  for (const n of [audit.name, cefp.name, pat.name]) { await N.closeAll(page); await N.openProject(page, n); const L = names(await N.steps(page)); assert.ok(L.length > 1, n); assert.deepEqual(L.filter((t) => /CEF plan ·|Splicing/.test(t)), [], `${n}: ${L.join(', ')}`); }
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. steps only: the task can be completed with the plans not made, and a completed one has no plan as its next step', async () => {
  const P = N.proj({ plans: [] }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.DESK });
  await N.steps(page); await page.click('#doneBtn'); const q = await N.asked(page, 8000); assert.ok(q, 'Mark task complete asks what it needs'); // (these made-up poles have no photo)
  assert.match(q.x, /a photo of 5 poles/); assert.doesNotMatch(q.x, /CEF|splic/i, 'the plans are nothing it needs'); await N.press(page, 'OK');
  await N.metaEdit(page, P.name, { completedAt: '2026-12-20T08:00:00.000Z' }); await page.evaluate(() => window.__polecam.renderPoles()); await N.closeAll(page);
  const L = await N.steps(page); assert.ok(names(L).includes(SPL)); assert.deepEqual(L.filter((x) => x.now && /CEF plan|Splicing/.test(x.t)), [], 'a completed task: neither is its next step');
  assert.deepEqual(errors, []); await ctx.close();
});
