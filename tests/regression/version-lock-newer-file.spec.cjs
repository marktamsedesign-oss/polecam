/* Regression test. What the user saw (2026-12-14, the 7.57 prompt, part 2): a project file made with a newer G-eSAA opened on a phone with an older
   one, which could not read all of it and lost or changed parts of the project without a word; between two G-eSAA Betas of the same version too.
   Fixed in 7.57 / 2.45.58: "This file was made with G-eSAA <x>. Update G-eSAA on this phone to <x> or newer to open it." with Close (and Update
   when there is internet); nothing is opened. A later Beta of the same version counts as newer on a Beta phone.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const R = require('./_app.cjs');

const APP = R.src('app.js');
const VER = /const APP_VER = '([^']+)'/.exec(APP)[1], BET = /const APP_BETA = '([^']+)'/.exec(APP)[1];
const later = (v) => { const p = v.split('.').map(Number); p[p.length - 1]++; return p.join('.'); };
/** fileNewer and verNums as app.js has them, on a made-up phone ({ app, beta }). */
function newerOn(me) {
  const vn = /\n  (const verNums = [^\n]+)\n/.exec(APP), i = APP.indexOf('  function fileNewer(by, me0) {'), j = APP.indexOf('\n  }\n', i);
  assert.ok(vn && i > 0 && j > i, 'fileNewer and verNums are in app.js');
  return vm.runInNewContext(`(() => { ${vn[1]}\n ${APP.slice(i, j + 4)}\n return (by) => fileNewer(by); })()`, { APP_VER: me.app, BETA: !!me.beta, APP_BETA: me.beta || '' });
}

test('which files are newer than the phone: the version first, then the Beta of the same version', () => {
  const beta = newerOn({ app: '2.45.58', beta: '7.57' }), main = newerOn({ app: '2.45.58' });
  assert.equal(beta({ app: 'G-eSAA 2.45.59' }), true, 'a later version');
  assert.equal(beta({ app: 'G-eSAA 2.46.0', beta: '1.0' }), true, 'a later version, whatever its Beta');
  assert.equal(beta({ app: 'G-eSAA 2.45.58', beta: '7.58' }), true, 'the same version, a later Beta: refused on a Beta phone');
  assert.equal(beta({ app: 'G-eSAA 2.45.58', beta: '7.57' }), false, 'the same Beta');
  assert.equal(beta({ app: 'G-eSAA 2.45.58', beta: '7.56' }), false, 'an earlier Beta');
  assert.equal(beta({ app: 'G-eSAA 2.45.58' }), false, 'the same version from G-eSAA (not Beta)');
  assert.equal(beta({ app: 'G-eSAA 2.45.57', beta: '7.99' }), false, 'an earlier version, whatever its Beta');
  assert.equal(main({ app: 'G-eSAA 2.45.58', beta: '7.58' }), false, 'the same version on G-eSAA (not Beta): opened');
  assert.equal(main({ app: 'G-eSAA 2.45.59' }), true);
  assert.equal(beta({}), false, 'a file of an app too old to say its version: opened as before');
});

test('a Beta phone refuses a file from a later Beta of its version, and from a newer version: said, nothing opened', { timeout: 600000 }, async () => {
  const env = await R.start(), NAME = 'RG VERSION LOCK DEMO', recs = R.poles(NAME, 3, { tag: 'rg26vlk' });
  try {
    const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs } }, beta: true });
    const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: { 'RG OTHER': { recs: R.poles('RG OTHER', 2, { tag: 'rg26vlo', first: 9801 }) } }, beta: true });
    try {
      assert.equal(await B.page.evaluate(() => document.body.innerText.includes('BETA') || !!document.querySelector('.beta, #betaBadge')), true, 'G-eSAA Beta');
      const f = await R.share(env, A.page, NAME, 'vlock.zip'), F = R.fileRead(f);
      assert.equal(F.bundle.exportedBy.app.replace(/^G-eSAA\s*/, ''), VER); assert.equal(F.bundle.exportedBy.beta, BET, 'the file says the app and the Beta that made it');
      const before = await R.projects(B.page);
      for (const [file, app, beta] of [['vlock-beta.zip', VER, later(BET)], ['vlock-ver.zip', later(VER), '']]) {
        const g = R.fileWith(env, f, file, (b) => { b.exportedBy.app = `G-eSAA ${app}`; if (beta) b.exportedBy.beta = beta; else delete b.exportedBy.beta; });
        const a = await R.offer(B.page, g), x = beta ? `${app} · Beta ${beta}` : app;
        assert.equal(a.t, 'Update G-eSAA first');
        assert.equal(a.x, `This file was made with G-eSAA ${x}. Update G-eSAA on this phone to ${x} or newer to open it.`);
        assert.deepEqual(a.b, ['Close', 'Update']);
        await R.press(B.page, 'Close'); await R.settled(B.page);
        assert.deepEqual(await R.projects(B.page), before, `not opened (${x})`);
      }
      await R.openWith(B.page, f, 'Open'); assert.ok((await R.projects(B.page)).includes(NAME), 'the same Beta: opened');
      assert.deepEqual([...A.errors, ...B.errors], [], 'no error on the page');
    } finally { await A.ctx.close(); await B.ctx.close(); }
  } finally { await env.stop(); }
});
