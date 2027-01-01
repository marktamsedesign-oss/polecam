/* Regression: a CEF plan on an ODN project's OLT site works as on a tower site: its ODF size and FDU ID go to the ODF record, its riser closure to the pole record (or a pole of its
   own), its UG cable is counted once; the ODN splicing reads the CEF's ODF, UG cable and riser closure, and the network keeps its names and fibers (the UG cable is FEEDER 1's own
   first stretch, never a feeder of its own); the ODF is APC.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D21): "CEF and attachment details are the same for every network type." Before: the splicing took the CEF's UG cable
   for FEEDER 1 and the feeder itself for SUB-FEEDER 1, so every number was one off and no LCP had a feed.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), CF = require('../splice-cef-fixture.cjs'), C = require('./_sheetcheck.cjs'), H = require('./_odnspl.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

/** The OLT's CEF plan: a tower at the site's pin (10, 10), an outdoor cabinet with the ODF, a riser pole x m east of the tower, the UG cable between them. */
function cef(site, x, o) {
  const E = CF.cefEngine(), el = (t, a, b, v) => Object.assign(E.newEl(t, a, b), v), s = E.blank(), ug = (o && o.ug) || '72C DUCT'; Object.assign(s.site, { name: 'DEMO OLT', id: 'DEMOOLT', lat: String(site.lat), lon: String(site.lon), anchor: 'tower', bearing: 0, clo: 'yes' });
  s.els.push(el('t3', 10, 10, { id: 'otw' }), el('odc', 7, 4, { id: 'oodc' }), el('odf', 7, 4, { id: 'oodf', size: (o && o.odf) || '144F', st: 'P', u: 9, fdu: 'DEMOOLT_ODF-07' }), el('rpole', 10 + x, 10, { id: 'orp', st: 'P' }));
  s.route.ae = { pts: [{ x: 10 + x + 20, y: 10, loop: 0 }, { x: 10 + x, y: 10, loop: 0 }], cable: '72C ADSS' }; s.route.ug = { pts: [{ x: 10 + x, y: 10 }, { x: 10 + x, y: 5 }, { x: 7, y: 5 }, { x: 7, y: 4 }], legs: [{ type: 'auto' }, { type: 'auto' }, { type: 'auto' }], cable: ug };
  return { plans: [{ id: 'cefolt01', pin: site.id, sk: JSON.parse(JSON.stringify(s)), at: R.T0, by: 'DEMO SURVEYOR', o: 'demo surveyor', made: R.T0 }], gone: {} };
}
const see = (page) => page.evaluate(async () => { const P = window.__polecam, r = await P.splice.run(P.S.project), B = r.plan, u = B.cables[0].ug; return { cables: B.cables.map((c) => `${c.name} ${c.cores}`).sort(), feeds: B.lcps.map((l) => [l.id, l.f, l.feed.port, l.feed.ok]), odf: [B.odf.name, B.odf.ports, B.odf.conn, B.odf.cef], ug: u && [u.node, u.cable, u.cores, u.len > 0], bad: B.issues.filter((x) => x.bad).map((x) => x.t), splices: r.boq.splices.reduce((t, x) => t + x.n, 0), pins: r.ftp.slice(0, 2).map((x) => [x.ctype, x.fdu]) }; });
/** The splicing page, its fibers kept (Keep these splices). */
const splice = async (page) => { const fr = await Q.openSplicing(page); await fr.click('[data-act="keep"]'); await Q.saved(page, fr); await page.waitForTimeout(500); return fr; };
const open = async (P, x, o) => { const L = W.toApp(P), site = L.recs.find((r) => r.id === L.id('olt')), E = await env.open({ dev: (o && o.dev) || R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, cef: cef(site, x, o) } } } }); await E.page.evaluate(() => window.__polecam.cefRiser.engine()); return { ...E, L }; };
const NET = ['FEEDER 1 72', 'SUB-FEEDER 1 12', 'SUB-FEEDER 2 12', 'SUB-FEEDER 3 12'], FEEDS = [['L901', 2, 2, true], ['L902', 3, 3, true], ['L906', 2, 14, true]];

test('the riser on the feeder\'s first pole: ODF record, pole record, splicing, BOQ once', async () => {
  const P = 'DEMO ODN CEF', { page, errors, ctx, L } = await open(P, 60);
  try {
    const fr = await splice(page); const rec = (k) => page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); return JSON.parse(JSON.stringify(p)); }, L.id(k));
    const odf = await rec('odf'), f1 = await rec('f1'); assert.deepEqual([odf.boq.odf, odf.poleId, odf.boq.conn], ['144F', 'ODF-07', 'APC'], 'the ODF record: the CEF\'s size and FDU ID; APC'); assert.equal(f1.closure, true); assert.equal(f1.boq.clo, '72C'); assert.equal((f1.cefClo || {}).plan, 'cefolt01', 'the riser closure on the pole record, from the CEF plan');
    const v = await see(page); assert.deepEqual(v.cables, NET, 'the names of the plan'); assert.deepEqual(v.feeds, FEEDS); assert.deepEqual(v.odf, ['ODF-07', 144, 'APC', true]); assert.deepEqual(v.ug, [L.id('f1'), '72C DUCT', 72, true]); assert.deepEqual(v.bad, []); assert.equal(v.splices, 21 + 72, 'the riser closure: every fiber on'); assert.deepEqual(v.pins[0], ['72C FOC UG', 'ODF-07']);
    assert.match(await fr.textContent('.ocef'), /^From the CEF plan: ODF-07, 144 ports · UG 72C DUCT, \d+ m, to /); await fr.click('[data-view="sld"]'); await page.waitForTimeout(150); const ugm = /UG 72C DUCT · (\d+m)/.exec(await fr.textContent('#sheets')); assert.ok(ugm); await fr.click('[data-view="det"]'); await page.waitForTimeout(150); const det = await fr.evaluate(() => [...document.querySelectorAll('#sheets text')].map((t) => t.textContent)); const at = det.findIndex((t) => /^UG 72C DUCT$/.test(t)); assert.ok(at >= 0); assert.equal(det[at + 1], ugm[1], 'the same length on both drawings'); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    /* the BOQ: twice worked out, once counted */
    const boq = () => page.evaluate(async () => { const B = await window.__polecam.splice.boq(); return { clo: B.filter((r) => r[0] === 'Closure').reduce((t, r) => t + (+r[3] || 0), 0), odf: B.filter((r) => /^ODF/.test(r[0])).map((r) => [r[1], r[3]]) }; }); await page.evaluate(() => window.__polecam.cefRiser.sync()); const b1 = await boq(); await page.evaluate(() => window.__polecam.cefRiser.sync()); assert.deepEqual(await boq(), b1); assert.equal(b1.clo, 3, 'CL-01, CL-02 and the riser\'s'); if (b1.odf.length) assert.deepEqual(b1.odf, [['144F APC', 1]]); assert.deepEqual(await page.evaluate(async () => (await window.__polecam.splice.boq()).filter((r) => r[0] === 'Fiber termination').map((r) => r[4])), ['ODF-07'], 'by its name, not by the app\'s own ID');
    const Qy = Object.fromEntries((await page.evaluate(() => window.__polecam.qtySheetRows())).filter((r) => r.length > 1).map((r) => [r[0], r[1]])); assert.ok(Qy.CEF_UG > 60 && Qy.CEF_UG < 100, String(Qy.CEF_UG)); assert.equal(Qy.CEF_AE_OFF, 60, 'the stretch the UG cable takes: not aerial too'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a riser with no survey pole near: its own closure on the feeder; a phone', async () => {
  const P = 'DEMO ODN CEF OWN', { page, errors, ctx } = await open(P, 14, { dev: R.PHONE });
  try { const fr = await splice(page), v = await see(page); assert.deepEqual(v.cables, NET); assert.deepEqual(v.feeds, FEEDS); assert.equal(v.ug[0], 'cefclo-cefolt01'); assert.deepEqual(v.bad, []); assert.match(await fr.textContent('#cefNote'), /riser pole is not a pole of the survey/); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
test('a UG cable or an ODF too small for the legs: said, and the LCP on a fiber it does not have has no feed', async () => {
  const P = 'DEMO ODN CEF SMALL', { page, errors, ctx } = await open(P, 60, { ug: '12C DUCT', odf: '12F' });
  try { await splice(page); const v = await see(page); assert.deepEqual(v.feeds.map((x) => [x[0], x[3]]), [['L901', true], ['L902', true], ['L906', false]]); assert.ok(v.bad.some((t) => /UG cable at the OLT is 12C and the legs on FEEDER 1 need 24/.test(t)), v.bad.join(' | ')); assert.ok(v.bad.some((t) => /L906 has no feed: the CEF plan’s UG cable has no F14: it is 12C/.test(t))); assert.ok(v.bad.some((t) => /ODF-07 has 12 ports and the legs need 24/.test(t))); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
test('the two drawings with the riser closure: nothing over anything, the feeder\'s name on it once more', () => {
  const G = W.net(); G.records.push({ id: 'cefodf-x', element: 'ODF', poleId: 'ODF-07', status: 'Proposed', boq: { odf: '144F', conn: '' }, cef: { plan: 'x' }, lat: G.records[0].lat, lon: G.records[0].lon }); const f1 = G.records.find((r) => r.id === 'f1'); f1.closure = true; f1.closureId = 'CL-R1'; f1.boq = { clo: '72C', cloSt: 'New' };
  const p = H.project({ G }), r1 = p.runs.find((r) => r.fid === 'r1'); r1.path = r1.path.slice(1); r1.segW = r1.segW.slice(1); r1.loopW = r1.loopW.slice(1); p.runs.push({ fid: 'cefug-x', n: 0, ex: false, size: 72, cid: '', meth: 'UG', len: 66, path: ['olt', 'f1'], cef: 'x', cable: '72C DUCT', cut: { run: 'r1', site: 'olt', clo: 'f1' } });
  require(H.root + '/modules/splice/splice.js'); const SP = globalThis.Splice, r = H.X.recompute(p, { odn: { ver: 2 } }, { A: {} }), D = { SP, sheets: SP.build(r.model, ['sld', 'detailed']).sheets }, T = D.sheets.flatMap(H.texts); assert.ok(T.includes('UG 72C DUCT · 66m')); assert.equal(T.filter((w) => w === 'CL-R1').length, 2, 'on both'); assert.ok(T.includes('UG 72C DUCT')); assert.ok(T.includes('FEEDER 1_72C')); assert.deepEqual(C.problems(D), []);
});
