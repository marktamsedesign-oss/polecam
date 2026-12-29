/* Regression test (the owner's settings prompt of 29 Dec 2026, 1.2). What happened: a phone that joined for the first time also took a company list that was signed by a key only the list itself named, although the app's website names the owner's
   key (org.json); and after a change of the admin PIN, the second list sent was refused on new phones until org.json was replaced.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87.
   The rules: a first list is taken only when the key org.json names signed it, or a key handed over from it: each PIN change adds a step to the list (chain: the old key signs the new one), each step checked. A phone that has the list takes its updates as
   before. The invite's code and the person's details go to the sheet address inside the signed list, never to the one in the link.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every key, name and address is made up.
   Run: node --test tests/regression/first-join-only-the-owners-list.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto'), path = require('node:path'), R = require('./_app.cjs'), H = require('../tpl-admin.cjs'); let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const { subtle } = crypto.webcrypto, b64u = (u) => Buffer.from(u).toString('base64url'), EC = { name: 'ECDSA', namedCurve: 'P-256' };
async function key() { const kp = await subtle.generateKey(EC, true, ['sign', 'verify']); return { pub: b64u(await subtle.exportKey('raw', kp.publicKey)), sign: async (t) => b64u(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, Buffer.from(t, 'utf8'))) }; }
const LIST = 'demolist000001', REAL = 'https://script.google.com/macros/s/DEMO-REAL-SHEET/exec', OTHER = 'https://script.google.com/macros/s/DEMO-OTHER-SHEET/exec';
const step = async (from, to) => ({ f: from.pub, k: to.pub, s: await from.sign(`gesaa-key-step|${LIST}|${from.pub}|${to.pub}`) });
/** A signed list as Setup makes it: signer signs, its key is k (the list's own: -1; the one before a PIN change: -2; an admin named in it: 0). */
async function list(signer, k, o) { const b = JSON.stringify({ t: 'polecam-team', v: 3, id: LIST, name: 'DEMO TELCO list', rev: 1, at: '2026-12-29T08:00:00.000Z', admins: [], key: signer.pub, co: ['DEMO TELCO', 'DEMO CONTRACTOR'], src: { url: REAL, key: 'demoread' }, pol: { owner: 'DEMO TELCO' }, ...o }); return { b, s: await signer.sign(b), k }; }
const code = (l) => `PCT0:${b64u(Buffer.from(JSON.stringify(l), 'utf8'))}`;
/** A new phone of an app whose website names the key (org.json) opens each link: which list it has after. */
async function join(org, links) {
  const { ctx, page, errors } = await H.open(env.browser, env.base, { state: { user: null, team: null, projects: [], points: [], sampleDone: true, saveCheck: false }, sheet: null, org }); const sent = []; page.on('request', (q) => { if (/^https:\/\/script\.google\.com/.test(q.url())) sent.push({ url: q.url(), body: q.postData() || '' }); });
  try {
    await page.waitForFunction(() => window.__polecam && window.__polecam.joining && window.__polecam.joining.org(), null, { timeout: 20000 }); const out = [];
    for (const l of links) { const done = page.evaluate((t) => window.__polecam.joining.open(t), l); for (let i = 0; i < 60; i++) { const r = await Promise.race([done.then(() => 'done', (e) => `error ${e.message}`), page.waitForTimeout(200).then(() => '')]); if (r) break; await page.evaluate(() => { if (!document.getElementById('askBox').hidden) { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => /Use this list/.test(x.textContent)); if (b) b.click(); } }); }
      out.push(await page.evaluate(() => { const t = window.__polecam.S.team; return { rev: t ? t.rev : 0, key: t ? t.key : '', say: document.getElementById('toast').textContent }; })); }
    return { out, sent, errors };
  } finally { await ctx.close(); }
}
test('a first list: signed by the owner’s key, or a key handed over from it; never by one only the list names', { timeout: 110000 }, async () => {
  const own = await key(), two = await key(), three = await key(), wrong = await key(), org = { app: 'PoleCam', type: 'polecam-org', id: LIST, name: 'DEMO TELCO list', key: own.pub }, link = async (l) => `${env.base}#join=${code(await l)}`;
  const s12 = await step(own, two), s23 = await step(two, three), bad = { ...s23, s: s12.s }, one = async (l) => { const r = await join(org, [await link(l)]); assert.deepEqual(r.errors, []); return r.out[0]; };
  const [named, named2, real, once, onceOld, twice, wrongStep, gap, stranger, sameKey] = await Promise.all([
    one(list(wrong, 0, { key: own.pub, admins: [{ n: 'Somebody', k: wrong.pub }] })), one(list(wrong, 0, { key: undefined, admins: [{ n: 'Somebody', k: wrong.pub }] })), one(list(own, -1)),
    one(list(own, -2, { key: two.pub, prevKey: own.pub, rev: 4, chain: [s12] })), one(list(own, -2, { key: two.pub, prevKey: own.pub, rev: 4 })), one(list(three, -1, { rev: 9, chain: [s12, s23] })),
    one(list(three, -1, { rev: 9, chain: [s12, bad] })), one(list(three, -1, { rev: 9, chain: [s23] })), one(list(wrong, -1, { chain: [s12, s23] })), one(list(two, -1, { rev: 5, chain: [s12] }))]);
  for (const [n, r] of Object.entries({ named, named2, wrongStep, gap, stranger })) { assert.equal(r.rev, 0, `${n}: refused`); assert.match(r.say, /^Not accepted: /, n); }
  assert.equal(real.rev, 1, 'the owner’s'); assert.equal(once.rev, 4, 'after one PIN change'); assert.equal(onceOld.rev, 4, 'the same from an older version'); assert.equal(sameKey.rev, 5, 'the next save after it'); assert.equal(twice.rev, 9, 'three saves and two PIN changes later'); assert.equal(twice.key, three.pub);
});
test('a phone that has the list takes its updates as before; the invite’s code goes to the sheet of the signed list only', { timeout: 60000 }, async () => {
  const own = await key(), two = await key(), org = { app: 'PoleCam', type: 'polecam-org', id: LIST, name: 'DEMO TELCO list', key: own.pub }, L = async (l, tail) => `${env.base}#join=${code(await l)}${tail || ''}`;
  const r = await join(org, [await L(list(own, -1), '&co=DEMO%20CONTRACTOR&iv=DEMOCODE1234'), await L(list(own, -2, { key: two.pub, prevKey: own.pub, rev: 2 })), await L(list(two, -1, { rev: 3 })), await L(list(own, -1, { rev: 2 }))]);
  assert.deepEqual(r.out.map((x) => x.rev), [1, 2, 3, 3]); assert.deepEqual(r.errors, []); for (const q of r.sent) assert.ok(q.url.startsWith(REAL), 'only the address inside the signed list');
  const V = await H.open(env.browser, env.base, { state: { user: null, team: null, projects: [], points: [], sampleDone: true, saveCheck: false }, sheet: null, org }); const got = []; try { V.page.on('request', (q) => { if (/^https:\/\/script\.google\.com/.test(q.url())) got.push([q.url().split('?')[0], q.postData() || '', q.url()]); }); await V.page.waitForFunction(() => window.__polecam && window.__polecam.joining && window.__polecam.joining.org(), null, { timeout: 20000 });
    await V.page.evaluate((t) => { window.__polecam.joining.open(t).catch(() => {}); }, `${env.base}#i=DEMO-OTHER-SHEET-000001.DEMOCODE1234.AAAAAAAAAAAA`); await V.page.waitForTimeout(1500); await V.page.evaluate(async () => { const V1 = window.__polecam; V1.S.user = { name: 'Pia Demo', mobile: '09170000003', email: 'pia@demo-contractor.example', company: 'DEMO CONTRACTOR' }; V1.S.inviteCode = 'DEMOCODE1234'; await V1.joining.redeem(); });
    for (const [u, b] of got) assert.ok(!/pia@|09170000003/.test(b), `no details to ${u}`); } finally { await V.ctx.close(); }
});
test('Setup: a PIN change adds its step, twice; a new phone takes the last list; at most 20 steps', { timeout: 110000 }, async () => {
  const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.10.gs')), A = await H.makeAdmin(env.browser, env.base, SH), V = await H.open(env.browser, env.base, { state: A, sheet: SH }); let last = null;
  try {
    const type = async (v) => { await H.until(V.page, () => !document.getElementById('pinBox').hidden, null, 10); await V.page.fill('#pinInput', v); await V.page.evaluate(() => document.getElementById('pinYes').click()); await V.page.waitForTimeout(300); };
    let p0 = H.PIN; for (const pin of ['5678', '', '9012']) { // (the admin's own way: Admin settings, the PIN, All settings, Change PIN, Send)
      const r0 = await V.page.evaluate(() => window.__polecam.S.team.rev); await H.closeAll(V.page); await V.page.evaluate(() => document.getElementById('settingsBtn').click()); await V.page.waitForTimeout(400); await V.page.evaluate(() => document.getElementById('goAdmin').click()); await V.page.waitForTimeout(400);
      if (await V.page.isVisible('#admPin')) { await V.page.fill('#admPin', p0); await V.page.click('#admUnlock'); } await H.until(V.page, () => !document.getElementById('admMain').hidden, null, 20); await V.page.evaluate(() => { if (!document.getElementById('admHome').hidden) document.getElementById('admAll').click(); }); await V.page.waitForTimeout(300);
      if (pin) { await V.page.evaluate(() => document.getElementById('admChangePin').click()); await type(pin); await type(pin); p0 = pin; } await V.page.evaluate(() => document.getElementById('admSave').click()); await H.answer(V.page, 'OK'); await H.until(V.page, (r) => window.__polecam.S.team.rev === r + 1, r0, 20); }
    last = await V.page.evaluate(() => { const t = window.__polecam.S.team; return { chain: t.chain, key: t.key, rev: t.rev, l: { b: t.b, s: t.s, k: t.k } }; }); assert.equal(last.rev, 4); assert.equal(last.chain.length, 2); assert.equal(last.chain[0].f, A.team.key); assert.equal(last.chain[1].k, last.key);
    assert.equal(await V.page.evaluate(() => { const V1 = window.__polecam, b = JSON.parse(V1.S.team.b); return V1.joining.valid({ ...b, chain: Array(20).fill(b.chain[0]) }) && !V1.joining.valid({ ...b, chain: Array(21).fill(b.chain[0]) }) && !V1.joining.valid({ ...b, chain: [{ k: 1 }] }); }), true);
  } finally { await V.ctx.close(); }
  const r = await join({ app: 'PoleCam', type: 'polecam-org', id: A.team.id, name: A.team.name, key: A.team.key }, [`${env.base}#join=${code(last.l)}`]); assert.equal(r.out[0].rev, 4, 'org.json is still the first one');
});
