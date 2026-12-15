/* Regression test. What the user saw (the app scan of 2026-12-14, E21): a project sent with "Only the changes" (Share, or the team mailbox's update)
   carried only what was dated after the last send, so a plan that used an older photo arrived without it.
   Fixed in beta 7.57 / 2.45.58: "Only the changes" is gone from Share and from the team mailbox, and the one packer every send goes through
   (bundleZip: Share, the team mailbox's task and update, the test hooks) always packs the whole project with every photo, whatever it is asked.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. If it fails, a send can leave photos behind again. Every name and place here is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

const NAME = 'RG WHOLE SEND DEMO';
let env;
test.before(async () => { env = await R.start(); });
test.after(async () => { if (env) await env.stop(); });

test('a send asked for only what changed since a date still holds every record and every photo', { timeout: 300000 }, async () => {
  const recs = R.poles(NAME, 4, { tag: 'rg26wsd' });
  const A = await env.open({ dev: R.COMPUTER, projects: { [NAME]: { recs, meta: { mode: 'survey', purpose: 'As-plan', links: R.row(recs) } } }, photos: recs.map((r) => r.id) });
  try {
    const b64 = await A.page.evaluate((n) => window.__polecam.drwShare.zip(n, { n: 3, full: false, since: '2099-01-01T00:00:00.000Z', pts: [], route: false, sender: 'test' }), NAME);
    const F = R.zipFiles(Buffer.from(b64, 'base64')), b = JSON.parse(F.get('bundle.json').toString('utf8')), p = JSON.parse(F.get(b.projects[0].file).toString('utf8'));
    assert.equal(p.update && p.update.full, true, 'sent as the whole project');
    assert.equal(p.update.since, '', 'not "since" a date');
    assert.deepEqual(p.points.map((x) => x.id).sort(), recs.map((r) => r.id).sort(), 'every record');
    const ph = [...F.keys()].filter((k) => /^photos\/.+\.jpg$/.test(k)).map((k) => k.replace(/^photos\/|\.jpg$/g, '')).sort();
    assert.deepEqual(ph, recs.map((r) => r.id).sort(), 'every photo, old ones too');
    assert.ok(p.meta.links && p.meta.links.length === recs.length - 1, 'the route too');
    assert.deepEqual(A.errors, [], 'no error on the page');
  } finally { await A.ctx.close(); }
});

test('every send goes through the one packer, and it packs the whole project; the team mailbox has no "Only the changes"', () => {
  const app = R.src('app.js');
  assert.match(app, /async function bundleZip\(names, opt\) \{\n\s+const U = opt && opt\.update \? \{ \.\.\.opt\.update, full: true, since: '', pts: null \} : null;/, 'bundleZip makes every update whole');
  assert.match(app, /async function mbxBytes\(name, U, ref, say\) \{ const blob = await bundleZip\(/, 'the team mailbox packs with it');
  assert.match(app, /const W = mbxWhatFor\(name, to\), full = true \|\| full0,/, 'a field partner’s update is the whole project');
  assert.doesNotMatch(R.src('index.html'), /Only the changes/, 'no "Only the changes" choice on any screen');
});
