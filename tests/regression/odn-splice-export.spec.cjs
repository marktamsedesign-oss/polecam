/* Regression: an ODN's splicing exports: PDF, DXF (AutoCAD 2000), both in a ZIP, the FTP; an export keeps the fibers it issued (locked), Undo takes the lock off; its splices and
   terminations are in the BOQ; the Drawing's one PDF has its sheets too.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's ODN drawings (session 8).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const catchFiles = (page) => page.evaluate(() => { window.__got = []; window.__spliceHost.deliver = (n, d, k) => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.__got.push({ name: n, kind: k, b64: btoa(s) }); return Promise.resolve(); }; });

test('PDF, DXF, ZIP, FTP; the lock at the first export; what is added after it takes free fibers; the BOQ', async () => {
  const P = 'DEMO ODN OUT', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    const fr = await Q.openSplicing(page), get = async (k) => { await page.evaluate(() => { window.__got = []; }); await fr.click('#exportBtn'); await fr.click(`[data-ex="${k}"]`); for (let i = 0; i < 60 && !(await page.evaluate(() => window.__got.length)); i++) await page.waitForTimeout(100); const f = await page.evaluate(() => window.__got[0]); assert.ok(f, k); return { ...f, buf: Buffer.from(f.b64, 'base64') }; }; await catchFiles(page);
    await fr.click('[data-view="sld"]'); await page.waitForTimeout(200); assert.match(await fr.textContent('#sheets'), /SUB-FEEDER 1_12F \/ L901-L902/); await fr.click('[data-view="det"]'); await page.waitForTimeout(200); assert.match(await fr.textContent('#sheets'), /SPARE FIBERS, NOT ON A PORT/); const n = await fr.evaluate(() => document.querySelectorAll('.osh').length); assert.ok(n >= 2);
    const pdf = await get('pdf'); assert.match(pdf.name, /_AS-PLAN_splicing_details\.pdf$/); const s = pdf.buf.toString('latin1'); assert.ok(s.startsWith('%PDF-')); assert.equal((s.match(/\/Type \/Page \//g) || []).length, n + 1); await Q.saved(page, fr);
    const K = await Q.kept(page, P); assert.equal(K.A.locked, true); assert.deepEqual(K.lock, { legs: { [L.id('r2')]: 1, [L.id('r3')]: 2 }, subs: { [L.id('r2')]: 1, [L.id('r3')]: 2, [L.id('r4')]: 3 }, lcps: { [L.id('a2') + ':1']: [2, 901], [L.id('a5') + ':1']: [3, 902], [L.id('b2') + ':1']: [2, 906] }, naps: K.lock.naps }); assert.equal(Object.keys(K.lock.naps).length, 9); await fr.click(`[data-view="fib"]`); assert.match(await fr.textContent(".osum"), /kept as exported/);
    const dxf = await get('dxf'); assert.match(dxf.name, /\.dxf$/); const t = dxf.buf.toString('latin1'); assert.ok(/AC1015/.test(t) && /SUB-FEEDER 1_12F/.test(t)); const zip = await get('zip'); assert.equal(zip.buf.readUInt32LE(0), 0x04034b50); assert.ok(zip.buf.includes('.pdf') && zip.buf.includes('.dxf'));
    const csv = (await get('ftp')).buf.toString('utf8').split(/\r?\n/); assert.equal(csv.filter((x) => /ODF-01/.test(x)).length, 24); const l906 = csv.filter((x) => /L906 \(1:4\)/.test(x)); assert.equal(l906.length, 1); assert.ok(l906[0].split(',').slice(2, 4).join() === 'P14,F14', l906[0]); const fp = (await get('ftppdf')).buf.toString('latin1'); assert.ok(fp.startsWith('%PDF-')); assert.equal((await Q.kept(page, P)).A.locked, true);
    await fr.click('#doneBtn'); await page.waitForTimeout(500); const B = (await page.evaluate(() => window.__polecam.splice.boq())).filter((r) => /^Fiber (splice|termination)/.test(r[0])); assert.deepEqual(B.map((r) => r.slice(0, 4)), [['Fiber splice', 'Fusion', 'Closure / NAP', 21], ['Fiber termination', 'Port', 'ODF', 24]]);
    const run = await page.evaluate(async (p) => { const r = await window.__polecam.splice.run(p); return { s: r.boq.splices.reduce((t, x) => t + x.n, 0), t: r.boq.terminations }; }, P); assert.equal(run.s, 21); assert.deepEqual(run.t.map((x) => x.n), [24]);
    const one = await page.evaluate(async (p) => { const r = await window.__polecam.splice.pdf(p); return { n: r.sheets, left: r.left }; }, P); assert.equal(one.n, n + 1); assert.equal(one.left, 0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('Undo after an export takes the lock off again', async () => {
  const P = 'DEMO ODN UNLOCK', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try { const fr = await Q.openSplicing(page); await catchFiles(page); await fr.click('#exportBtn'); await fr.click('[data-ex="pdf"]'); await Q.saved(page, fr); assert.ok((await Q.kept(page, P)).lock); assert.match(await fr.textContent('.osum'), /kept as exported/); await fr.click('#undoBtn'); await Q.saved(page, fr); const K = await Q.kept(page, P); assert.equal(K.lock, null); assert.equal(K.A.locked, undefined); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
