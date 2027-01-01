/* Regression test. What the user saw (the app scan of 2026-12-14, E17): the company CEF template is kept per phone, so a shared project's CEF plans
   printed on the receiver's CEF template (another title block, other fonts and styles) instead of the one the sender's CEF plans were printed on.
   Fixed in beta 7.57 / 2.45.58: the company CEF template goes with a whole share (once per file, by its hash), is kept on the receiving phone once
   (by its hash) and used for that project only; the receiver's own projects keep the receiver's template; it is said in the summary before opening;
   a project from another company whose CEF plans were on the generic template stays on the generic one there. CEF signature names stay per phone
   on purpose (see tests/regression/fields-that-must-travel).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. If it fails, a shared CEF plan prints on another template again. Every name, company and place is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');

const BASE = fs.readFileSync(path.join(R.root, '..', 'tests', 'fixtures', 'cef-seed-made-up.dxf'), 'utf8');
const cefText = (tag) => `999\n${tag}\n${BASE}`; // (one template each: a DXF comment line of its own in front)
const NAME = 'RG CEF TPL DEMO', OTHER = 'RG MARIA OWN', NAME2 = 'RG CEF GENERIC DEMO';
let env;
test.before(async () => { env = await R.start(); });
test.after(async () => { if (env) await env.stop(); });

/** A company CEF template kept on the phone as the admin's download keeps it (or none: text null). */
const cefPut = (page, text, name) => page.evaluate(async ({ text, name }) => {
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); if (text) tx.objectStore('packs').put({ k: '~cefseed', text }); else tx.objectStore('packs').delete('~cefseed'); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
  const S = window.__polecam.S; if (text) S.cefSeed = { name, size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; else delete S.cefSeed; window.__polecam.persist();
}, { text, name });
const cefOf = (page, n) => page.evaluate((x) => window.__polecam.shareOpen.cefHash(x), n);
const packKeys = (page) => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, q = d.transaction('packs').objectStore('packs').getAllKeys(); q.onsuccess = () => { d.close(); res(q.result.map(String)); }; }; }));

test('a shared project’s CEF plans print on the CEF template they were printed on: kept once, for that project only, said before opening', { timeout: 900000 }, async () => {
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' };
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs: R.poles(NAME, 3, { tag: 'rg26cta' }), meta } } });
  const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: { [OTHER]: { recs: R.poles(OTHER, 2, { tag: 'rg26ctb', first: 9401 }), meta } } });
  try {
    await cefPut(A.page, cefText('JUAN CEF TEMPLATE'), 'juan-cef.dxf'); await cefPut(B.page, cefText('MARIA CEF TEMPLATE'), 'maria-cef.dxf');
    const juan = await cefOf(A.page, NAME), maria0 = await cefOf(B.page, OTHER);
    assert.equal(juan.kind, 'company'); assert.notEqual(juan.hash, maria0.hash, 'two phones, two company CEF templates');

    const f = await R.share(env, A.page, NAME, 'cef1.zip'), F = R.fileRead(f), T = F.points[0].tpl;
    assert.ok(T && T.cef && T.cef.hash === juan.hash && T.cef.name === 'juan-cef.dxf', `the file names the CEF template (${JSON.stringify(T)})`);
    const cefFiles = F.names.filter((n) => /^tpl\/cef-.*\.dxf$/.test(n)); assert.equal(cefFiles.length, 1, 'the CEF template once in the file');
    assert.equal(F.files.get(cefFiles[0]).toString('utf8'), cefText('JUAN CEF TEMPLATE'), 'the template itself');

    const a = await R.openWith(B.page, f, 'Open');
    assert.match(a.x, /CEF template: juan-cef\.dxf \(comes with it\)/, `said before opening (${a.x})`);
    const got = await cefOf(B.page, NAME);
    assert.deepEqual({ kind: got.kind, hash: got.hash, shared: got.shared }, { kind: 'company', hash: juan.hash, shared: true }, 'Maria’s copy prints on Juan’s CEF template');
    assert.equal((await cefOf(B.page, OTHER)).hash, maria0.hash, 'her own project on her own CEF template');
    assert.equal((await packKeys(B.page)).filter((k) => k.startsWith('~ceftplshare:')).length, 1, 'kept once');

    await R.openWith(B.page, f, 'Replace'); await R.openWith(B.page, f, 'Keep both');
    assert.equal((await packKeys(B.page)).filter((k) => k.startsWith('~ceftplshare:')).length, 1, 'opened again, and kept beside: still once');
    const both = (await R.projects(B.page)).find((n) => n !== NAME && n !== OTHER);
    assert.equal((await cefOf(B.page, both)).hash, juan.hash, 'the copy kept beside too');

    /* Juan's own template on Maria's phone: nothing kept apart */
    const C = await env.open({ dev: R.PHONE, user: R.MARIA, projects: { [OTHER]: { recs: R.poles(OTHER, 2, { tag: 'rg26ctc', first: 9501 }), meta } } });
    try {
      await cefPut(C.page, cefText('JUAN CEF TEMPLATE'), 'same-cef.dxf'); await R.openWith(C.page, f, 'Open');
      assert.match((await R.offer(C.page, f)).x, /CEF template: juan-cef\.dxf \(the same as this phone’s\)/); await R.press(C.page, 'Cancel'); await R.settled(C.page);
      assert.equal((await packKeys(C.page)).filter((k) => k.startsWith('~ceftplshare:')).length, 0, 'the same as the phone’s own: no second copy');
      assert.equal((await cefOf(C.page, NAME)).hash, juan.hash);
    } finally { await C.ctx.close(); }
    assert.deepEqual([...A.errors, ...B.errors], [], 'no error on the page');
  } finally { await A.ctx.close(); await B.ctx.close(); }
});

test('another company’s project whose CEF plans were on the generic template stays on it; the receiver’s own keep the receiver’s', { timeout: 600000 }, async () => {
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' };
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME2]: { recs: R.poles(NAME2, 3, { tag: 'rg26ctd', first: 9601 }), meta } } });
  const P = await env.open({ dev: R.COMPUTER, user: R.PEDRO, projects: { [OTHER]: { recs: R.poles(OTHER, 2, { tag: 'rg26cte', first: 9701 }), meta } } });
  try {
    await cefPut(A.page, null); await cefPut(P.page, cefText('PEDRO CEF TEMPLATE'), 'pedro-cef.dxf');
    assert.equal((await cefOf(A.page, NAME2)).kind, 'generic', 'Juan’s CEF plans are on the generic template');
    const f = await R.share(env, A.page, NAME2, 'cef2.zip');
    await R.openWith(P.page, f, 'Open', ['Open anyway']);
    assert.equal((await cefOf(P.page, NAME2)).kind, 'generic', 'on Pedro’s computer too (not on Pedro’s company template)');
    assert.equal((await cefOf(P.page, OTHER)).kind, 'company', 'Pedro’s own project on his company’s');
    assert.deepEqual([...A.errors, ...P.errors], [], 'no error on the page');
  } finally { await A.ctx.close(); await P.ctx.close(); }
});
