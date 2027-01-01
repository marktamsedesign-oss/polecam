/* Regression test. What the owner saw (Found: 2026-12-16): Splicing details: an 8.5 km new 12C cable from an existing closure with no hybrid closure
   or dummy NAP box placed along it; the app only recommended them in Route. The owner then (16 Dec): "the app should detect 2km and 4km limit and ask
   user to add the dummy nap and closures as this is needed", and "can you add a button that will only appear if there are no dummy box or closures in
   between fibers limit of 2km and 4km respectively".
   Fixed in: Beta 7.59 / 2.45.60: Plan style › Automatic closures (On to start with). In an As-Plan (not As-Built, not PAT/FAT), along each new cable
   (never an existing one), as the PMI counts it (its spans with their allowance, and its loops: C.along.clo, the rule the Route check uses): no more
   than 2 km of light cable between dummy NAP boxes and no more than 4 km of any other cable between hybrid closures. The app never writes a box by
   itself: it ASKS, in one line naming how many, the rule and the poles ("This plan needs 2 hybrid closures (no more than 4 km of 12C cable between
   closures) at … and 4 dummy NAP boxes (no more than 2 km of light cable between them) at …"), Not now or Add them; it asks after a route change
   in Route, after a record's box or No closure is changed, when the switch is turned On, and before the Drawing, the Splicing details and the
   exports. Add them writes real records (a dummy NAP with its suggested ID; a closure with no ID), marked as the app's, one Undo step; the Undo of
   it, or the user deleting one of them, takes it off and ticks No closure on that pole (the next ask names the pole before). A button
   ("Add 2 closures · 4 dummy NAPs", singular for one) is shown in Route, on the Drawing and on the Splicing details only while a new cable has a
   stretch over its limit with no box: hidden when none is needed, with the switch Off, on As-Built, PAT/FAT and existing cables. An approved
   project: "Add them (this ends the approval)", nothing written and the approval kept until then. Switch Off: nothing asked (the Route check
   recommends, as before); turning it Off takes nothing off by itself (it offers to). A shared project taken in: nothing written. The app log:
   counts only (no pole IDs).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/auto-closures-on-the-plan.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');

const SEED = fs.readFileSync(path.join(R.root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up plan template)
let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const T0 = R.T0, LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad));
const pole = (P, id, poleId, lat, lon) => ({ id, project: P, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: { owner: 'Electric', clamp: '8-10' } });
const site = (P, id, poleId, lat, lon) => ({ id, project: P, element: 'Site', siteKind: 'Tower', poleId, status: 'Existing', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: {} });
/** A made-up project: for each line [cable, km, key]: a site, then proposed poles 100 m apart along one new cable (its poles KEY-001, KEY-002 …). */
function proj(P, lines, o) {
  o = o || {}; const recs = [], F = [];
  lines.forEach(([cab, km, k], row) => {
    const lat = LA0 + dLat(row * 300), n = Math.round(km * 10), sid = `${k}s`, ids = [sid];
    recs.push(site(P, sid, `DEMO SITE ${k.toUpperCase()}`, lat, LO0));
    for (let j = 1; j <= n; j++) { const id = `${k}_${j}`; ids.push(id); recs.push(pole(P, id, `${k.toUpperCase()}-${String(j).padStart(3, '0')}`, lat, LO0 + dLon(j * 100))); }
    F.push({ n: row + 1, fid: `af${k}`, cab, side: 'auto', ex: !!o.ex, ...(o.ex ? { cores: 12 } : {}), path: ids, fromSt: '', toSt: '', o: R.JUAN.name, t: T0 });
  });
  return { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: o.ex ? [] : F.flatMap((f) => f.path.slice(1).map((id, i) => [f.path[i], id, f.cab])), fibers: F, // (an existing cable: its own path, no new cable on its spans)
 ...(o.meta || {}) } };
}
const boxes = async (page, P) => (await R.recsOf(page, P)).filter((r) => r.closure || r.nap || r.nap2).map((r) => `${r.poleId}:${r.closure ? 'closure' : ''}${r.nap ? 'dnap' : ''}${r.nap2 ? '+dnap' : ''}`);
const noClo = async (page, P) => (await R.recsOf(page, P)).filter((r) => (r.boq || {}).cloNo === 'Yes').map((r) => r.poleId);
const need = (page) => page.evaluate(() => window.__polecam.cloNeed());
const bar = (page) => page.evaluate(() => ({ on: !document.getElementById('cloBar').hidden, t: document.getElementById('cloBarText').textContent, b: [...document.querySelectorAll('#cloBarActs button')].map((b) => b.textContent) }));
const rtBtn = (page) => page.evaluate(() => { const b = document.getElementById('rtCloNeed'); return b && !b.hidden && b.offsetParent ? b.textContent : ''; });
const barPress = (page, label) => page.evaluate((w) => { const b = [...document.querySelectorAll('#cloBarActs button')].find((x) => x.textContent === w); if (!b) throw new Error(`no ${w}`); b.click(); }, label);
async function routeOn(page) { await R.closeAll(page); if (await page.evaluate(() => document.body.classList.contains('routing'))) return; await page.evaluate(() => document.getElementById('routeBtn').click()); await page.waitForTimeout(1200); }
/** A route change as Route makes it: the cable `k` (its index) ends one pole sooner (back: as it was). */
async function routeChange(page, k, back) {
  await page.evaluate(([i, b]) => { const F = window.__polecam.fibers(); if (b) F[i].path = b; else F[i].path = F[i].path.slice(0, -1); window.__polecam.setFibers(F); }, [k, back || null]);
  for (let i = 0; i < 30; i++) { await page.waitForTimeout(200); if ((await bar(page)).on) break; }
}
const fullPath = (page, k) => page.evaluate((i) => window.__polecam.fibers()[i].path.slice(), k);
const cloLog = (page) => page.evaluate(() => window.__polecam.LOG.all().filter((x) => /^clo\./.test(x.e)));

test('8.5 km of light cable and 8.5 km of 12C figure 8: asked, nothing written until Add them; Add them writes what the rule places, every stretch within its limit; Undo ticks No closure', async () => {
  const P = 'DEMO AUTO CLOSURES ONE', pr = proj(P, [['L12', 8.5, 'la'], ['F12', 8.5, 'fa']]);
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 10 } });
  try {
    assert.deepEqual(await boxes(page, P), [], 'nothing written when the project opens');
    assert.equal(await page.evaluate(() => window.__polecam.S.plStyle), undefined, 'a saved style without the switch: On (the default)');
    await routeOn(page);
    assert.equal(await rtBtn(page), 'Add 2 closures · 4 dummy NAPs', 'Route: the button, with its count');
    assert.equal((await bar(page)).on, false, 'not asked when the project opens');
    const L0 = await fullPath(page, 0);
    await routeChange(page, 0);
    let b = await bar(page);
    assert.equal(b.on, true, 'a route change in Route: asked');
    assert.equal(b.t, 'This plan needs 2 hybrid closures (no more than 4 km of 12C cable between closures) at FA-034 and FA-068 and 4 dummy NAP boxes (no more than 2 km of light cable between them) at LA-017, LA-034, LA-051 and LA-068.');
    assert.deepEqual(b.b, ['Not now', 'Add them']);
    assert.deepEqual(await boxes(page, P), [], 'asking writes nothing');
    await barPress(page, 'Not now'); await page.waitForTimeout(500);
    assert.equal((await bar(page)).on, false); assert.deepEqual(await boxes(page, P), [], 'Not now: nothing written');
    assert.equal(await rtBtn(page), 'Add 2 closures · 4 dummy NAPs', 'Not now quiets the asking only: the button stays while the need is there');
    await routeChange(page, 0, L0);
    b = await bar(page); assert.equal(b.on, true, 'the route changed again: asked again');
    await barPress(page, 'Add them'); await page.waitForTimeout(2000);
    assert.deepEqual(await boxes(page, P), ['FA-034:closure', 'FA-068:closure', 'LA-017:dnap', 'LA-034:dnap', 'LA-051:dnap', 'LA-068:dnap'], 'Add them: the boxes the rule places');
    const recs = await R.recsOf(page, P), dn = recs.filter((r) => r.nap), cl = recs.filter((r) => r.closure);
    assert.ok(dn.every((r) => r.boq.napType === 'Dummy NAP' && r.boq.napSt === 'New' && r.boq.napApp && /\S/.test(r.napId)), `the dummy NAPs: real records, the app's, each with its suggested ID: ${JSON.stringify(dn.map((r) => [r.napId, r.boq]))}`);
    assert.equal(new Set(dn.map((r) => r.napId)).size, 4, 'four different dummy NAP IDs');
    assert.ok(cl.every((r) => r.closureId === '' && r.boq.cloSt === 'New' && r.boq.cloApp && r.boq.clo), `the closures: the app's, no ID: ${JSON.stringify(cl.map((r) => [r.closureId, r.boq]))}`);
    const st = await page.evaluate(() => window.__polecam.cloStretches());
    for (const c of st) assert.ok(c.stretches.every((s) => s.m <= c.lim), `${c.cab}: every stretch within ${c.lim} m: ${JSON.stringify(c.stretches)}`);
    assert.equal(await rtBtn(page), '', 'nothing needed: no button');
    b = await bar(page); assert.match(b.t, /^Added 2 hybrid closures and 4 dummy NAP boxes at LA-017, LA-034, LA-051, LA-068, FA-034 and FA-068 \(Plan style › Automatic closures\)\. One Undo step\.$/); assert.deepEqual(b.b, ['Undo', 'OK']);
    await barPress(page, 'Undo'); await page.waitForTimeout(2000);
    assert.deepEqual(await boxes(page, P), [], 'Undo: taken off, all of it (one step)');
    assert.deepEqual((await noClo(page, P)).sort(), ['FA-034', 'FA-068', 'LA-017', 'LA-034', 'LA-051', 'LA-068'], 'and No closure ticked on those poles');
    b = await bar(page); assert.match(b.t, /^Undone: taken off, and No closure ticked at LA-017, LA-034, LA-051, LA-068, FA-034, FA-068\. Needed now at /);
    const N = await need(page); assert.ok(N.add.length >= 6 && N.add.every((x) => !['la_17', 'la_34', 'la_51', 'la_68', 'fa_34', 'fa_68'].includes(x.id)), `the next ask: the poles before: ${JSON.stringify(N.add.map((x) => x.id))}`);
    assert.match(await rtBtn(page), /^Add 2 closures · \d dummy NAPs$/, 'the button is back');
    const log = await cloLog(page), txt = JSON.stringify(log);
    assert.ok(log.some((x) => x.e === 'clo.write' && x.d.closures === 2 && x.d.dummyNaps === 4), `the app log has the counts: ${txt}`);
    assert.doesNotMatch(txt, /LA-0|FA-0|la_|fa_|DEMO/, 'and no pole ID, record or name');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the button: none for 1.9 km of light cable, "Add 1 dummy NAP" for 2.1 km (no allowance); an 8.5 km 12C figure 8: "Add 2 closures"', async () => {
  const P = 'DEMO AUTO CLOSURES TWO', P2 = 'DEMO AUTO CLOSURES THREE', P3 = 'DEMO AUTO CLOSURES FOUR';
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: proj(P, [['L12', 1.9, 'lb']]), [P2]: proj(P2, [['L12', 2.1, 'lc']]), [P3]: proj(P3, [['F12', 8.5, 'fb']]) }, exp: { focPct: 0 } });
  try {
    await routeOn(page);
    assert.equal(await rtBtn(page), '', '1.9 km: no button'); assert.equal((await need(page)).add.length, 0);
    await R.openProject(page, P2); await routeOn(page);
    assert.equal(await rtBtn(page), 'Add 1 dummy NAP', '2.1 km: the button');
    await page.evaluate(() => document.getElementById('rtCloNeed').click());
    const a = await R.asked(page, 6000); assert.ok(a, 'the button asks');
    assert.equal(a.t, 'Automatic closures'); assert.match(a.x, /^This plan needs 1 dummy NAP box \(no more than 2 km of light cable between them\) at LC-0\d\d\. \(Plan style › Automatic closures: as the PMI counts the cable, with its allowance and loops\.\)$/);
    assert.deepEqual(a.b, ['Not now', 'Add them']);
    await R.press(page, 'Add them'); await R.settled(page);
    assert.equal((await boxes(page, P2)).length, 1, 'one dummy NAP written'); assert.equal(await rtBtn(page), '', 'and the button gone');
    await R.openProject(page, P3); await routeOn(page);
    assert.equal(await rtBtn(page), 'Add 2 closures', '8.5 km of 12C: two closures');
    assert.deepEqual(await boxes(page, P), [], 'the 1.9 km project: nothing written');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('one of the app\'s boxes deleted in its form: No closure ticked there, the button back, the pole before named; one changed is the user\'s', async () => {
  const P = 'DEMO AUTO CLOSURES FIVE', pr = proj(P, [['L12', 8.5, 'ld']]);
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 10 } });
  try {
    await routeOn(page); await page.evaluate(() => document.getElementById('rtCloNeed').click()); await R.asked(page, 6000); await R.press(page, 'Add them'); await R.settled(page);
    assert.deepEqual(await boxes(page, P), ['LD-017:dnap', 'LD-034:dnap', 'LD-051:dnap', 'LD-068:dnap']);
    await R.closeAll(page); await page.evaluate(() => window.__polecam.openEditorFor('ld_34')); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => !document.getElementById('napAppHint').hidden), true, 'its form says the app added it');
    await page.evaluate(() => { const c = document.getElementById('atNap'); if (c.checked) c.click(); }); await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById('edSave').click()); await R.settled(page);
    const r = (await R.recsOf(page, P)).find((x) => x.id === 'ld_34');
    assert.equal(r.nap, false); assert.equal(r.boq.cloNo, 'Yes', 'deleted: No closure ticked on that pole');
    let b = { on: false }; for (let i = 0; i < 20 && !b.on; i++) { await page.waitForTimeout(300); b = await bar(page); }
    /* (the places as the rule gives them for the route as it is now, No closure on LD-034: from LD-033 on; the app's two after it, untouched, no longer
       needed: offered to be taken off, never taken off without asking) */
    assert.equal(b.t, 'This plan needs 4 dummy NAP boxes (no more than 2 km of light cable between them) at LD-033, LD-050, LD-067 and LD-084. 2 boxes the app added are no longer needed (at LD-051 and LD-068).', 'asked again, naming the pole before');
    assert.deepEqual(b.b, ['Not now', 'Remove them', 'Add them']);
    await barPress(page, 'Not now'); await routeOn(page);
    assert.equal(await rtBtn(page), 'Add 4 dummy NAPs', 'the button back');
    // a box of the app's changed (its ID): the user's from then on, kept
    await R.closeAll(page); await page.evaluate(() => window.__polecam.openEditorFor('ld_51')); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
    await page.evaluate(() => { const i = document.getElementById('napId'); i.value = 'DEMO-DNAP-0051'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => document.getElementById('edSave').click()); await R.settled(page);
    const r2 = (await R.recsOf(page, P)).find((x) => x.id === 'ld_51');
    assert.equal(r2.nap, true); assert.equal(r2.napId, 'DEMO-DNAP-0051'); assert.equal(r2.boq.napApp, undefined, 'changed: the user\'s (the app\'s mark gone)');
    const k = (await R.recsOf(page, P)).find((x) => x.id === 'ld_68'); assert.ok(k.boq.napApp, 'the others still the app\'s');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the switch Off: nothing asked, no button, the Route check recommends as before; turned On it asks; turned Off it offers to take the app\'s boxes off', async () => {
  const P = 'DEMO AUTO CLOSURES SIX', pr = proj(P, [['L12', 8.5, 'le']]);
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 10 }, settings: { plStyle: { aclo: { auto: false } } } });
  try {
    await routeOn(page);
    assert.equal(await rtBtn(page), '', 'Off: no button');
    const L0 = await fullPath(page, 0); await routeChange(page, 0); assert.equal((await bar(page)).on, false, 'Off: a route change asks nothing');
    await routeChange(page, 0, L0);
    const rc = await page.evaluate(() => window.__polecam.routeAdvice().map((x) => x.text || x));
    assert.ok(rc.some((t) => /dummy NAP/.test(t)), `Off: the Route check recommends: ${JSON.stringify(rc)}`);
    await R.closeAll(page); await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(900);
    assert.equal(await page.evaluate(() => document.getElementById('psCloSum').textContent), 'Off: recommended only (Route check).');
    await page.evaluate(() => document.getElementById('psClo').click()); await page.waitForTimeout(300);
    assert.match(await page.evaluate(() => document.getElementById('psCloSum').textContent), /^On: asks to add a dummy NAP box at least every 2 km of light cable and a hybrid closure at least every 4 km of any other new cable \(as the PMI counts it\)/);
    await R.closeAll(page);
    let b = { on: false }; for (let i = 0; i < 20 && !b.on; i++) { await page.waitForTimeout(300); b = await bar(page); }
    assert.ok(b.on, 'turned On: asked'); assert.deepEqual(await boxes(page, P), [], 'asked only');
    await barPress(page, 'Add them'); await page.waitForTimeout(1500); assert.equal((await boxes(page, P)).length, 4);
    await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(900);
    await page.evaluate(() => document.getElementById('psClo').click()); await page.waitForTimeout(300); await R.closeAll(page);
    b = { on: false }; for (let i = 0; i < 20 && !/off/.test(b.t || ''); i++) { await page.waitForTimeout(300); b = await bar(page); }
    assert.equal(b.t, 'Automatic closures off: the 4 boxes the app added stay on the plan until you take them off.'); assert.deepEqual(b.b, ['Keep', 'Remove them']);
    assert.equal((await boxes(page, P)).length, 4, 'turned Off: nothing taken off by itself');
    await barPress(page, 'Remove them'); await page.waitForTimeout(1500);
    assert.deepEqual(await boxes(page, P), [], 'Remove them: taken off'); assert.deepEqual(await noClo(page, P), [], '(not No closure: the user did not delete them)');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('As-Built, PAT/FAT and existing cables: nothing asked, no button', async () => {
  const B = 'DEMO AUTO CLOSURES BUILT', A = 'DEMO AUTO CLOSURES PAT', X = 'DEMO AUTO CLOSURES EXISTING';
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, exp: { focPct: 10 }, projects: {
    [B]: proj(B, [['L12', 8.5, 'lf']], { meta: { purpose: 'As-built' } }), [A]: proj(A, [['F12', 8.5, 'fc']], { meta: { mode: 'acceptance' } }), [X]: proj(X, [['L12', 8.5, 'lg']], { ex: true }) } });
  try {
    for (const P of [B, A, X]) {
      await R.openProject(page, P); await routeOn(page);
      assert.equal(await rtBtn(page), '', `${P}: no button`); assert.equal((await need(page)).add.length, 0, `${P}: nothing needed`);
      const L0 = await fullPath(page, 0); await routeChange(page, 0); assert.equal((await bar(page)).on, false, `${P}: a route change asks nothing`); await routeChange(page, 0, L0);
      assert.deepEqual(await boxes(page, P), [], `${P}: nothing written`);
    }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an approved project: "Add them (this ends the approval)"; nothing written and the approval kept until then', async () => {
  const P = 'DEMO AUTO CLOSURES APPROVED', APR = { n: 'DEMO APPROVER', by: 'DEMO APPROVER', at: T0, how: 'qr' }, pr = proj(P, [['L12', 2.1, 'lh']], { meta: { approval: APR } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 0 } });
  try {
    await R.closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click());
    const a = await R.asked(page, 8000); assert.ok(a, 'asked before the Drawing');
    assert.match(a.x, /^This approved plan needs 1 dummy NAP box \(no more than 2 km of light cable between them\) at LH-0\d\d\./); assert.deepEqual(a.b, ['Not now', 'Add them (this ends the approval)']);
    await R.press(page, 'Not now'); await page.waitForTimeout(2500);
    assert.equal(await page.evaluate(() => !document.getElementById('drawing').hidden), true, 'Not now: the Drawing opens');
    assert.deepEqual((await R.metaOf(page, P)).approval, APR, 'the approval kept'); assert.deepEqual(await boxes(page, P), [], 'nothing written');
    const note = await page.evaluate(() => ({ on: !document.getElementById('drawCloNote').hidden, b: document.getElementById('drawCloNeed').textContent }));
    assert.deepEqual(note, { on: true, b: 'Add 1 dummy NAP' }, 'the Drawing: the standing line with its button');
    await page.evaluate(() => document.getElementById('drawCloNeed').click()); const a2 = await R.asked(page, 6000); assert.deepEqual(a2.b, ['Not now', 'Add them (this ends the approval)']);
    await R.press(page, 'Add them (this ends the approval)'); await page.waitForTimeout(2000);
    assert.equal((await boxes(page, P)).length, 1, 'Add them: written'); assert.equal((await R.metaOf(page, P)).approval, undefined, 'and the approval ended');
    assert.equal(await page.evaluate(() => document.getElementById('drawCloNote').hidden), true, 'nothing needed: the line gone');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a shared project taken in on a phone: nothing written there, nothing asked', async () => {
  const P = 'DEMO AUTO CLOSURES SHARED', pr = proj(P, [['L12', 8.5, 'li']]);
  const X = await R.shareRound(env, P, { recs: pr.recs, metaA: pr.meta, metaB: { mode: 'survey', purpose: 'As-plan' }, expA: { focPct: 10 }, expB: { focPct: 10 } });
  try {
    assert.deepEqual(await boxes(X.A.page, P), [], 'the sharer: nothing written by sharing');
    assert.deepEqual(await boxes(X.B.page, P), [], 'Replace: nothing written on the phone'); assert.deepEqual(await boxes(X.B.page, X.bothName), [], 'Keep both: nothing written');
    assert.equal((await bar(X.B.page)).on, false, 'nothing asked on taking it in');
    assert.equal((await need(X.B.page)).add.length > 0, true, '(the need is there: asked when the user works on it)');
  } finally { await X.close(); }
});

test('the Splicing details: the button, Add them from it (the app asks), straight spliced there, still the app\'s after the page saved; the plan ZIP lists them', async () => {
  const P = 'DEMO AUTO CLOSURES SPLICE', pr = proj(P, [['L12', 8.5, 'lj']]);
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 10 }, seed: [SEED, 'plan-seed-made-up-blocks.dxf'] });
  try {
    await R.closeAll(page); const op = page.evaluate(() => window.__polecam.splice.open());
    const a = await R.asked(page, 8000); assert.ok(a, 'asked before the Splicing details'); assert.deepEqual(a.b, ['Not now', 'Add them']); await R.press(page, 'Not now'); await op;
    let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
    await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 }); await page.waitForTimeout(1500);
    assert.equal(await fr.evaluate(() => { const b = document.getElementById('acloBtn'); return b ? b.textContent : ''; }), 'Add 4 dummy NAPs', 'the page: the button');
    await fr.evaluate(() => document.getElementById('acloBtn').click());
    const q = await R.asked(page, 8000); assert.ok(q, 'the app asks'); await R.press(page, 'Add them'); await page.waitForTimeout(4000);
    assert.deepEqual(await boxes(page, P), ['LJ-017:dnap', 'LJ-034:dnap', 'LJ-051:dnap', 'LJ-068:dnap']);
    assert.equal(await fr.evaluate(() => !!document.getElementById('acloBtn')), false, 'the button gone');
    const on = await fr.evaluate(() => { const J = window.AskPage.state.ctx.J; return [...J.strS].filter(([, v]) => v.on).length; });
    assert.equal(on, 4, 'straight spliced at the four');
    await page.waitForTimeout(2500); assert.ok((await R.recsOf(page, P)).filter((r) => r.nap).every((r) => r.boq.napApp), 'still the app\'s after the page saved');
    await R.closeAll(page); await page.evaluate(() => { const b = document.querySelector('#spliceSheet .back, #spliceBack'); if (b) b.click(); }); await page.waitForTimeout(800); await R.closeAll(page);
    const z = await R.exportPlan(page);
    assert.match(z.readme, /Automatic closures \(Plan style › Automatic closures: On\): Closures: 4 dummy NAP boxes added by the app at LJ-017, LJ-034, LJ-051 and LJ-068/, 'the plan ZIP\'s README lists them');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
