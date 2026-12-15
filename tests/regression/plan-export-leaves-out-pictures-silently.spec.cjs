/* Regression test. What the user saw (the app scan of 2026-12-14, C10 and C11): a plan exported with photos looked complete, but a pole photo that
   could not be read on the phone (damaged) and a photo added on the Drawing whose picture was not on the phone were left out with no word, and a
   picture the plan's PDF could not use became an empty grey frame that only the app log mentioned.
   Fixed in beta 7.57 / 2.45.58: what was left out is named in the README ("Photos left out", "Photos added on the Drawing left out", "Pictures the
   PDF could not use"), in the export result (LEFT OUT) and in the message after the export. A pole with no photo at all is not "left out".
   Do not delete or weaken this test: if it fails, the app has gone back to leaving things out without a word. Every name and place is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');

const SEED = fs.readFileSync(path.join(R.root, 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
const NAME = 'RG LEFT OUT DEMO';
let env;
test.before(async () => { env = await R.start(); });
test.after(async () => { if (env) await env.stop(); });

/** The plan exported (Export › Plan drawing), every question answered as a person exporting it would; the README, the result's rows and the messages. */
async function exportPlan(page) {
  await page.evaluate(async () => {
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const C = window.PoleCore, mz = C.makeZipParts; window.__zip = null;
    C.makeZipParts = function (parts) { window.__zip = parts.map((x) => ({ name: x.name, data: typeof x.data === 'string' ? x.data : '' })); return mz.apply(this, arguments); };
  });
  await R.closeAll(page); await page.evaluate(() => { window.__zip = null; window.__said.length = 0; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 480; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden && !!window.__zip }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  await page.waitForTimeout(800);
  return page.evaluate(() => ({ names: (window.__zip || []).map((x) => x.name), readme: ((window.__zip || []).find((x) => /README\.txt$/.test(x.name)) || {}).data || '',
    result: document.getElementById('resultBox').innerText, said: window.__said.slice() }));
}
/** A photo in the phone's store replaced by bytes no browser can read (a damaged file). */
const damage = (page, pid) => page.evaluate((id) => new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('photos', 'readwrite'), st = tx.objectStore('photos');
  const g = st.get(id); g.onsuccess = () => { const b = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9])], { type: 'image/jpeg' }); st.put({ ...g.result, id, clean: b }); }; tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); }), pid);

test('a plan export names the photo it could not read and the Drawing photo not on this phone (README, result, message); a pole with no photo is not listed', async () => {
  const recs = R.poles(NAME, 5), links = R.row(recs);
  recs[4].poleId = 'CC-9105'; // (its photo never taken: no photo in the store, nothing to leave out)
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links, fibers: {},
    drwNotes: [{ id: 'n1765700000000', kind: 'photo', at: [787300, 785600], photo: { pid: 'rg26gone000001', px: 800, py: 600 } }] }; // (a photo added on the Drawing on another phone: its picture is not here)
  const A = await env.open({ dev: R.COMPUTER, projects: { [NAME]: { recs, meta } }, photos: recs.slice(0, 4).map((r) => r.id), exp: { dxfPhotos: true, dxfPdf: true }, seed: [SEED, 'plan-seed-made-up-blocks.dxf'] });
  try {
    await damage(A.page, recs[1].id);
    const e = await exportPlan(A.page);
    assert.ok(e.readme, `the export made its README (files: ${e.names.join(', ')})`);
    assert.match(e.readme, /Photos left out \(1\): the photo of CC-9102 could not be read on this phone/, 'the README names the pole whose photo could not be read');
    assert.doesNotMatch((/Photos left out[^\n]*/.exec(e.readme) || [''])[0], /CC-9105/, 'a pole with no photo at all is not "left out"');
    assert.match(e.readme, /Photos added on the Drawing left out \(1\): its picture is not on this phone/, 'the README says the Drawing photo was left out');
    assert.match(e.result, /left out: 1 photo, 1 photo added on the Drawing/, `the export result says it (result: ${e.result.slice(0, 600)})`);
    assert.ok(e.said.some((s) => /left out: 1 photo, 1 photo added on the Drawing/.test(s)), `the message after the export says so (said: ${JSON.stringify(e.said)})`);
    assert.ok(e.names.some((n) => /CC-9101\.jpg$/.test(n)) && !e.names.some((n) => /CC-9102\.jpg$/.test(n)), 'the readable photos are in the ZIP, the damaged one is not');
    assert.deepEqual(A.errors, [], 'no error on the page');
  } finally { await A.ctx.close(); }
});

test('the plan PDF and the CEF PDF say which pictures they could not use (an empty frame there), not only the app log', () => {
  const app = R.src('app.js');
  const plan = app.slice(app.indexOf('async function exportPlanDxf('), app.indexOf('async function exportPlanDxf(') + 60000);
  assert.match(plan, /pdf\.report\.missing\.forEach\(\(x\) => pdfMiss\.add/, 'the plan export keeps the pictures its PDF could not use');
  assert.match(plan, /leftLines\(phLeft, noteLeft, pdfMiss\)/, 'and lists them in the README');
  assert.match(app, /Pictures the PDF could not use \(\$\{miss\.size\}\)/, 'in words');
  const cef = app.slice(app.indexOf('async function cefTplPdf('), app.indexOf('async function cefTplPdf(') + 3000);
  assert.match(cef, /if \(pdf\.report\.missing\.length\) toast\(/, 'the CEF plan PDF says it in a message');
});
