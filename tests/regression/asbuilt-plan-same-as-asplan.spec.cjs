/* Regression test. What the user saw: the As-Plan's plan and the plan of the As-Built started from it differed, though nothing was changed on the
   As-Built: other pole numbers, labels and symbols back where the app puts them, no notes, other text sizes, a shorter total cable length and
   groundings at other poles; and the CEF pages of the As-Built said AS-PLAN. ("why is the asplan and asbuilt differ? the asbuilt is started
   from the asplan. fix it", with the two PDFs, 23 Dec 2026.)
   Why: a new As-Built took the As-Plan's records, route, cables, CEF plans and splicing, not its Drawing (the places moved by hand, styles, notes,
   pole numbers, map sheets, places kept, Plan style); the maintenance loops and groundings the As-Plan's plan adds by itself are added in an
   As-Plan only, so the As-Built had none of them (and a grounding at every loop instead).
   Found: 2026-12-23 (the owner). Fixed in: Beta 7.70 / 2.45.71.
   The rule: an As-Built just started from an As-Plan draws the same plan and has the same BOQ and pole numbers. What the As-Plan's plan adds by itself is
   on the As-Built's records as answers (MLoop, Grounding), which the team changes as built. An As-Built made before 7.70 is not changed by itself: its
   Drawing asks once; "Take it" gives it the As-Plan's drawing (what was answered on the As-Built stays), one Undo puts everything back.
   Items picked of the As-Plan's own KMZ for its plan go along. The CEF pages of an As-Built say AS-BUILT.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const R = require('./_app.cjs');
const CF = require('../splice-cef-fixture.cjs');
const SEED = [require('./_plan.cjs').SEED, 'made-up-template.dxf'];

const AP = 'DEMO ROUTE SEVEN', AB = 'DEMO ROUTE SEVEN BUILT', NOTE_PH = 'drwndemo000001', CEF_AB = 'DEMO MAPLE HILL BUILT';
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });

const REC = R.poles(AP, 24), ID = REC.map((r) => r.id), clone = (x) => JSON.parse(JSON.stringify(x));
REC.forEach((r, i) => { r.adjusted = i % 2 === 1; }); // (every other pin set by hand: the plan draws the others beside the road)
REC[5].boq.ground = 'No'; REC[2].boq.mloop = 'Yes';
const FIB = [{ n: 1, cab: 'F12', fid: 'rgfiber000001', path: ID.slice() }, { n: 2, cab: 'L12', fid: 'rgfiber000002', path: ID.slice() }];
const PLAN = { mode: 'survey', purpose: 'As-plan', cable: 'F12', links: R.row(REC, 'F12'), linksAt: R.T0 || '2026-11-01T08:00:00.000Z', fibers: FIB,
  mvPin: { [`lbl:${ID[1]}`]: { at: [14, -9] }, [`span:${ID[3]}|${ID[4]}`]: { at: [0, 6] } }, numPin: { [ID[6]]: { dx: 8, dy: 8 } }, mvStyle: { [`pole:${ID[8]}`]: { scale: 0.6 } }, mvHide: { [`lbl:${ID[10]}`]: true },
  drwNotes: [{ id: 'ntdemo000001', kind: 'text', at: [787500, 785900], lines: ['DEMO NOTE FACING NORTH'] }, { id: 'ntdemo000002', kind: 'photo', at: [787600, 785880], photo: { pid: NOTE_PH, px: 48, py: 36 } }],
  nums: { mode: 'project', keep: true, asked: true, project: Object.fromEntries(ID.map((id, i) => [id, { n: 24 - i, g: '*' }])) }, parts: 1 };
/** Its own Plan style: bigger numbers, a smaller pole ID (as a project that came with one). */
const LOOK = (S) => ({ plStyle: { ld66: true, num: { h: 5, d: 4 }, id: { h: 2 }, gnd: { auto: true, light: true } }, exp: clone(S.exp), sig: {}, zone: 51 });

/** New project › As-Built, started from the As-Plan from. */
async function make(page, name, from) {
  await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
  await page.fill('#npName', name); await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200); await page.click('#npPurposeChips .chip[data-p="As-built"]'); await page.waitForTimeout(200);
  await page.selectOption('#npFromPlan', from); await page.click('#npCreate');
  for (let i = 0; i < 120; i++) { await page.waitForTimeout(150); if (await page.evaluate((n) => window.__polecam.S.project === n && document.getElementById('busy').hidden && document.getElementById('newProj').hidden, name)) break; }
  await R.settled(page); await R.closeAll(page);
}
/** A plan's drawn items (its DXF's ENTITIES, the model's), each as its words and numbers without the file's own handles; its texts that say which plan and which file it is left out. */
function items(dxf) {
  const L = dxf.split(/\r?\n/), out = []; let i = 0, cur = null, on = false;
  for (; i + 1 < L.length; i += 2) { const c = +L[i].trim(), v = L[i + 1];
    if (c === 0 && v.trim() === 'SECTION') { on = L[i + 3] && L[i + 3].trim() === 'ENTITIES'; cur = null; continue; }
    if (!on) continue; if (c === 0) { if (cur) out.push(cur); cur = v.trim() === 'ENDSEC' ? null : [v.trim()]; if (!cur) on = false; continue; }
    if (cur && ![5, 100, 102, 330, 340, 350, 360].includes(c)) cur.push(`${c}=${/^-?\d+\.\d+$/.test(v.trim()) ? (+v).toFixed(2) : v}`); }
  return out.filter((e) => !e.includes('67=1') && !e.includes('67=     1') && !/AS-BUILT PLAN|AFI PLAN/.test(e.join(' '))).map((e) => e.join('|')).sort();
}
const less = (a, b) => { const m = new Map(); b.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return a.filter((x) => { const n = m.get(x) || 0; if (n) m.set(x, n - 1); return !n; }); };
/** The open project's plan as exported (its DXF), its BOQ and its numbers by the As-Plan's record ids. */
async function plan(page) {
  await R.exportPlan(page, null);
  return page.evaluate(() => { const V = window.__polecam, n = V.S.project, N = V.poleNums(), of = new Map(V.points.filter((p) => p.project === n).map((p) => [p.id, p.fromPlan || p.id]));
    return { dxf: (window.__zip.find((x) => /_PLAN_.*\.dxf$/i.test(x.name) && !/CEF/i.test(x.name)) || {}).data || '', boq: V.boqRows(), nums: Object.fromEntries(Object.entries(N).map(([k, v]) => [of.get(k), v])) }; });
}
function same(a, b, what) {
  const A = items(a.dxf), B = items(b.dxf); assert.ok(A.length > 200, `the As-Plan's plan read (${A.length})`);
  assert.deepEqual([less(A, B).slice(0, 6), less(B, A).slice(0, 6)], [[], []], `${what}: every item of the plan the same`);
  assert.deepEqual(b.boq, a.boq, `${what}: the BOQ`); assert.deepEqual(b.nums, a.nums, `${what}: the pole numbers`);
}

test('a new As-Built started from an As-Plan draws the same plan: the same items, BOQ and pole numbers', { timeout: 300000 }, async () => {
  const { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: SEED, projects: { [AP]: { recs: REC, meta: PLAN } }, photos: [...ID, NOTE_PH] });
  try {
    await page.evaluate(([n, L]) => { const S = window.__polecam.S; S.meta[n] = { ...S.meta[n], look: L, lookSaid: 1 }; window.__polecam.persist(); }, [AP, LOOK(await page.evaluate(() => window.__polecam.S))]);
    const a = await plan(page);
    assert.match(a.dxf, /DEMO NOTE FACING NORTH/, 'the note is on the As-Plan'); assert.ok(a.boq.some((r) => /Grounding/.test(r[0])), `the plan grounds poles by itself: ${JSON.stringify(a.boq)}`);
    const before = await R.metaOf(page, AP); await make(page, AB, AP);
    const m = await R.metaOf(page, AB), recs = await R.recsOf(page, AB), by = new Map(recs.map((r) => [r.fromPlan, r]));
    assert.deepEqual(m.mvPin[`lbl:${by.get(ID[1]).id}`], PLAN.mvPin[`lbl:${ID[1]}`]); assert.ok(Object.keys(m.mvPin).some((k) => k === `span:${by.get(ID[3]).id}|${by.get(ID[4]).id}`), 'a span\'s length by its two poles, in their order');
    assert.equal(m.drwNotes.length, 2); assert.equal(m.drwNotes[1].photo.pid, NOTE_PH, 'the note\'s photo: the As-Plan\'s, not stored twice'); assert.equal(m.look.plStyle.num.h, 5, 'its Plan style');
    assert.deepEqual([m.fromPlan.drw, m.fromPlan.gnd], [1, 1]); assert.equal(m.purpose, 'As-built'); assert.ok(!(await R.said(page)).some((s) => /came with its own Plan style/.test(s)), 'not said as a Plan style that came');
    const loops = recs.filter((r) => r.boq.mloop === 'Yes'), gnd = recs.filter((r) => r.boq.ground === 'Yes'); assert.ok(loops.length > 1 && gnd.length > 0, `the loops and groundings the plan adds, answered on the records (${loops.length}, ${gnd.length})`);
    assert.equal(by.get(ID[5]).boq.ground, 'No', 'No grounding stays'); assert.ok(recs.some((r) => !r.boq.mloop), 'the other poles still to be answered on site');
    const b = await plan(page); same(a, b, 'just started');
    const still = await R.metaOf(page, AP); for (const k of ['mvPin', 'mvStyle', 'mvHide', 'numPin', 'drwNotes', 'nums', 'look', 'links', 'fibers']) assert.deepEqual(still[k], before[k], `the As-Plan's ${k} as it was`);
    await page.evaluate(() => window.__polecam.persist()); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/** An As-Built as made before 7.70: the As-Plan's records (their order of ids another one), route and cables; nothing of its Drawing. */
function oldBuilt() {
  const map = new Map(ID.map((id, i) => [id, `rgbuilt${String(40 - i).padStart(7, '0')}`])), sw = (x) => JSON.parse(JSON.stringify(x).replace(/rg26rec\d{7}/g, (t) => map.get(t)));
  const recs = REC.map((r) => ({ ...sw(r), project: AB, fromPlan: r.id, status: 'New', gpsLat: null, gpsLon: null, accuracy: null, alt: null, adjusted: true, boq: { ...r.boq } }));
  return { map, recs, meta: { mode: 'survey', purpose: 'As-built', cable: 'F12', links: sw(PLAN.links), linksAt: PLAN.linksAt, fibers: sw(FIB), fromPlan: { name: AP, at: '2026-12-20T08:00:00.000Z', records: recs.length } } };
}
/** The open Drawing › Edit › Changes on this plan › Take the As-Plan's drawing. */
async function take(page) {
  await page.waitForFunction(() => { if (document.getElementById('drawChg').hidden) window.__polecam.drwMode('edit'); return !document.getElementById('drawChg').hidden; }, null, { timeout: 60000, polling: 400 });
  await page.evaluate(() => document.getElementById('drawChg').click()); await page.waitForSelector('#drawChgBox [data-c="asplan"]', { timeout: 8000 }); await page.click('#drawChgBox [data-c="asplan"]');
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (((await R.metaOf(page, AB)).fromPlan || {}).drw) break; } await R.settled(page); assert.equal((await R.metaOf(page, AB)).fromPlan.drw, 1, 'taken');
}
test('an As-Built made before: its Drawing asks once; Not now changes nothing; taken, it draws as the As-Plan and keeps its own answers; Undo puts it back', { timeout: 300000 }, async () => {
  const O = oldBuilt(), ans = O.recs[12]; ans.boq.mloop = 'No'; ans.boq.ground = 'No'; ans.remarks = 'AS FOUND ON SITE';
  const planM = clone(PLAN); planM.lookSaid = 1;
  const { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: SEED, project: AB, projects: { [AP]: { recs: REC, meta: planM }, [AB]: { recs: O.recs, meta: O.meta } }, photos: [...ID, ...O.recs.map((r) => r.id), NOTE_PH] });
  try {
    await page.evaluate(([n, L]) => { const S = window.__polecam.S; S.meta[n] = { ...S.meta[n], look: L }; window.__polecam.persist(); }, [AP, LOOK(await page.evaluate(() => window.__polecam.S))]);
    const m0 = await R.metaOf(page, AB), r0 = await R.recsOf(page, AB), style = await page.evaluate(() => JSON.stringify(window.__polecam.S.plStyle || {}));
    await page.evaluate(() => document.getElementById('drawBtn').click()); let q = await R.asked(page); assert.ok(q && /Take the As-Plan/.test(q.t), `asked: ${JSON.stringify(q)}`); assert.deepEqual(q.b, ['Not now', 'Take it']);
    await R.press(page, 'Not now'); const m1 = await R.metaOf(page, AB); assert.equal(m1.fromPlan.asked, 1); for (const k of ['mvPin', 'look', 'drwNotes']) assert.equal(m1[k], undefined, `Not now: no ${k}`);
    assert.deepEqual(await R.recsOf(page, AB), r0); await R.closeAll(page);
    await page.evaluate(() => document.getElementById('drawBtn').click()); q = await R.asked(page, 2500); assert.ok(!q || !/Take the As-Plan/.test(q.t), 'asked once only'); if (q) await R.press(page, '✕'); // (another: the splicing details still to make)
    await take(page);
    const m2 = await R.metaOf(page, AB), r2 = new Map((await R.recsOf(page, AB)).map((r) => [r.fromPlan, r])); assert.equal(m2.look.plStyle.num.h, 5); assert.equal(m2.drwNotes.length, 2); assert.ok(!(await R.said(page)).some((s) => /came with its own Plan style/.test(s)), 'not said as a Plan style that came');
    const pr = [O.map.get(ID[3]), O.map.get(ID[4])].sort(); assert.ok(m2.mvPin[`span:${pr[0]}|${pr[1]}`], `the span's length found by its two poles (${Object.keys(m2.mvPin)})`);
    const A = r2.get(ID[12]); assert.deepEqual([A.boq.mloop, A.boq.ground, A.remarks], ['No', 'No', 'AS FOUND ON SITE'], 'what was answered on site stays'); assert.ok([...r2.values()].some((r) => r.boq.ground === 'Yes'), 'the groundings the plan adds');
    await page.waitForFunction(() => !document.getElementById('drawUndo').disabled, null, { timeout: 30000 }); await page.evaluate(() => document.getElementById('drawUndo').click()); for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (!((await R.metaOf(page, AB)).fromPlan || {}).drw) break; } await R.settled(page);
    const m3 = await R.metaOf(page, AB), drop = (m) => { const o = clone(m); for (const k of ['drwAt', 'drwGone', 'plLock', 'planRoads', 'planGrid', 'gone', 'nums', 'exSheets', 'autoOff', 'parts']) delete o[k]; delete o.fromPlan.asked; return o; };
    assert.deepEqual(drop(m3), drop(m0), 'Undo: the As-Built as it was'); assert.deepEqual((await R.recsOf(page, AB)).map((r) => ({ ...r, updated: '' })), r0.map((r) => ({ ...r, updated: '' })), 'and its records');
    assert.equal(await page.evaluate(() => JSON.stringify(window.__polecam.S.plStyle || {})), style, 'and this computer\'s own Plan style in use');
    // with no answer of its own, the plan taken is the As-Plan's to the last item
    await page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); delete p.boq.mloop; delete p.boq.ground; }, ans.id);
    await R.closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700); await take(page); await R.closeAll(page);
    const b = await plan(page); await R.openProject(page, AP); same(await plan(page), b, 'taken later'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the items picked of the As-Plan\'s own KMZ go along, and are on the As-Built\'s plan', { timeout: 300000 }, async () => {
  const la = REC[0].lat, lo = REC[0].lon, KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO CLIENT AREA</name>
<Placemark><name>DEMO GATE ONE</name><Point><coordinates>${lo + 0.0004},${la + 0.0002},0</coordinates></Point></Placemark>
<Placemark><name>DEMO GATE TWO</name><Point><coordinates>${lo + 0.0012},${la + 0.0002},0</coordinates></Point></Placemark>
<Placemark><name>DEMO CLIENT LINE</name><LineString><coordinates>${lo},${la + 0.0003},0 ${lo + 0.002},${la + 0.0003},0</coordinates></LineString></Placemark></Document></kml>`;
  const { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: SEED, projects: { [AP]: { recs: REC, meta: PLAN } }, photos: [...ID, NOTE_PH] });
  try {
    const f = env.tmp('DEMO_CLIENT.kml'); fs.writeFileSync(f, KML); await R.closeAll(page); await page.setInputFiles('#refInput', f);
    for (let i = 0; i < 80 && !(await page.evaluate((n) => window.__polecam.team.mbx.refs()[n], AP)); i++) await page.waitForTimeout(150); await R.settled(page);
    await page.evaluate((n) => { const S = window.__polecam.S, r = S.refs[n]; S.meta[n] = { ...S.meta[n], refPick: { ref: `${r.name}|${r.at}`, k: ['p1', 'l0'] }, mvStyle: { ...S.meta[n].mvStyle, 'refpin:p1': { scale: 1.4 } } }; window.__polecam.persist(); }, AP);
    const a = await plan(page); assert.match(a.dxf, /DEMO GATE TWO/); assert.ok(!/DEMO GATE ONE/.test(a.dxf), 'only what is picked');
    await make(page, AB, AP); const m = await R.metaOf(page, AB); assert.ok(m.refPick && !m.refPick.all, `only those items picked: ${JSON.stringify(m.refPick)}`); const sk = Object.keys(m.mvStyle).filter((k) => /^refpin:/.test(k)); assert.equal(sk.length, 1); assert.notEqual(sk[0], 'refpin:p1', 'its style follows the item to its new place in the list');
    same(a, await plan(page), 'with a KMZ\'s items'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the CEF pages of an As-Built say AS-BUILT, an As-Plan\'s AS-PLAN', { timeout: 300000 }, async () => {
  const b = CF.build(), { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: SEED, projects: { [b.name]: { recs: b.recs, meta: b.meta } } });
  const words = async (n) => { await R.closeAll(page); await page.evaluate(([x, pin]) => { window.__polecam.S.project = x; const V = window.__polecam, p = V.S.meta[x].cef.plans[0]; return V.cef.open(x, { pin: p.pin }); }, [n]);
    let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); } assert.ok(fr, 'the CEF plan opened'); await fr.waitForFunction(() => window.CEF && window.CEF.ready(), null, { timeout: 30000 });
    return fr.evaluate(() => appSheets(appSketch(ROOT)).map((s) => s.prims.filter((p) => p.k === 'tx' && /^AS-(PLAN|BUILT)$/.test(p.s)).map((p) => p.s).join())); };
  try {
    const A = await words(b.name); assert.ok(A.length > 3 && A.filter(Boolean).every((s) => s === 'AS-PLAN') && A.filter(Boolean).length > 2, JSON.stringify(A));
    await make(page, CEF_AB, b.name); const B = await words(CEF_AB); assert.deepEqual(B, A.map((s) => s.replace('AS-PLAN', 'AS-BUILT')), 'the same pages'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
