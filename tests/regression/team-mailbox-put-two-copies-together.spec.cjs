/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (2026-12-14): a project that came through the team mailbox was put together with the copy on the phone, record by record and
   edit by edit, and Sync did it by itself. The owner's decision for 7.57: "two users' edits are never merged", for the team mailbox too.
   Fixed in Beta 7.57 / 2.45.58: a task or an update from the mailbox is a whole project. It is never opened by Sync alone; opened by the user it says
   what it holds, and a project that is already on the phone is asked about: Replace, Keep both or Cancel. An update with only the changes (sent by
   an older app) is refused. Nothing that writes a file's project puts it together with the one on the phone (the writing itself refuses).
   Run: node --test tests/regression/team-mailbox-put-two-copies-together.spec.cjs   (made-up users, names and places; no mailbox server: the item
   and its file are put in the list by a test hook) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO TEAM TASK';
const item = (tid, n, full) => ({ tid, size: 1000, created: '2026-11-02T08:00:00.000Z', meta: { v: 1, kind: 'update', tk: 'tkdemo1', project: NAME, from: R.JUAN.email, fromName: R.JUAN.name, fromRole: 'Field Partner', to: R.MARIA.email, n, full, recs: 4, photos: 0, at: '2026-11-02T08:00:00.000Z' } });
const put = (page, it, file) => page.evaluate(([i, b64]) => window.__polecam.team.mbx.fake(i, b64), [it, fs.readFileSync(file).toString('base64')]);
const inbox = (page) => page.evaluate(() => (window.__polecam.team.mbx.inbox() || []).map((x) => x.tid));
const ids = (recs) => recs.map((r) => `${r.id}:${r.poleId}`);

test('the app has no way left to put a file’s project together with the one on the phone', () => {
  const app = R.src('app.js');
  const has = (re) => re.test(app); // (not assert.match: a failure would print the whole file)
  assert.equal(has(/mode === 'merge'|mode !== 'merge'|o\.mode \|\| 'merge'/), false, 'the writing has no merge mode');
  assert.equal(has(/is already on this \$\{DEV\}: it is opened only after you chose Replace or Keep both/), true, 'and refuses a project of a name that is here when nobody was asked');
  assert.equal(has(/Download and merge|Merge anyway|merged into “/), false, 'no word on the screen says a project is merged');
  assert.equal(has(/Only the changes · for your team leader/), false);
});

test('an update from the team mailbox: not by Sync; Cancel, Replace, Keep both; only the changes refused', { timeout: 420000 }, async () => {
  const recs = R.poles(NAME, 4);
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs } } });
  const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: { [NAME]: { recs, meta: { mode: 'survey', purpose: 'As-plan', team: { role: 'co', tk: 'tkdemo1', by: R.MARIA.email, to: [R.JUAN.email] } } } } });
  try {
    // each changed a different pole, and Maria made a Drawing edit: a merge would have kept both changes
    await A.page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); p.poleId = 'CC-JUAN'; p.updated = '2026-11-02T07:00:00.000Z'; }, recs[2].id);
    await B.page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); p.poleId = 'CC-MARIA'; p.updated = '2026-11-02T07:30:00.000Z'; }, recs[1].id);
    await R.metaEdit(B.page, NAME, { mvHide: { [`num:${recs[0].id}`]: 1 } });
    const f = await R.share(env, A.page, NAME, 'team.zip'), juan = ids(await R.recsOf(A.page, NAME)), mariaBefore = ids(await R.recsOf(B.page, NAME));
    assert.notDeepEqual(juan, mariaBefore);

    // Sync never opens it by itself
    await put(B.page, item('g1', 2, true), f);
    assert.equal(await B.page.evaluate(() => window.__polecam.team.mbx.autoOk('g1')), false, 'Sync does not take an update for a project on this phone');
    assert.equal(await B.page.evaluate(() => window.__polecam.team.mbx.autoOpen('g1')), null, 'and opening it “by Sync” does nothing');
    assert.deepEqual(ids(await R.recsOf(B.page, NAME)), mariaBefore); assert.deepEqual(await inbox(B.page), ['g1']);

    // opened by Maria: asked; Cancel changes nothing and it stays in the mailbox
    let done = B.page.evaluate(() => window.__polecam.team.mbx.open('g1')), a = await R.asked(B.page, 30000);
    assert.equal(a.t, `${NAME} is already on this phone`); assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace']); assert.match(a.x, /From Juan Demo/); assert.match(a.x, /update 2/); assert.match(a.x, /Survey · 4 records/);
    await R.press(B.page, 'Cancel'); await done; await R.settled(B.page);
    assert.deepEqual(ids(await R.recsOf(B.page, NAME)), mariaBefore, 'Cancel: nothing changed'); assert.deepEqual(await inbox(B.page), ['g1'], 'and it stays in the mailbox');
    assert.deepEqual(await R.projects(B.page), [NAME]);

    // Replace: Maria's copy is Juan's, exactly; her own change and her Drawing edit are gone; the team's details stay
    done = B.page.evaluate(() => window.__polecam.team.mbx.open('g1')); a = await R.asked(B.page, 30000); await R.press(B.page, 'Replace'); await done; await R.settled(B.page);
    assert.deepEqual(ids(await R.recsOf(B.page, NAME)), juan, 'Replace: the records are Juan’s (not a mix of the two)');
    const m = await R.metaOf(B.page, NAME); assert.equal(m.mvHide, undefined, 'her Drawing edit went with her copy'); assert.equal(m.team.tk, 'tkdemo1', 'the team’s task stays with the project'); assert.equal(m.recv[`mbx:${R.JUAN.email}`].n, 2);
    assert.deepEqual(await inbox(B.page), [], 'taken out of the mailbox'); assert.deepEqual(await R.projects(B.page), [NAME]);

    // Keep both: a copy beside it, the one here untouched
    await B.page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); p.poleId = 'CC-MARIA-2'; }, recs[0].id);
    const here = ids(await R.recsOf(B.page, NAME));
    await put(B.page, item('g2', 3, true), f);
    done = B.page.evaluate(() => window.__polecam.team.mbx.open('g2')); a = await R.asked(B.page, 30000); await R.press(B.page, 'Keep both'); await done; await R.settled(B.page);
    assert.deepEqual(await R.projects(B.page), [NAME, `${NAME} (from Juan)`].sort()); assert.deepEqual(ids(await R.recsOf(B.page, NAME)), here, 'Keep both: the one here is not touched');
    const copy = await R.recsOf(B.page, `${NAME} (from Juan)`); assert.deepEqual(copy.map((r) => r.poleId), (await R.recsOf(A.page, NAME)).map((r) => r.poleId)); assert.ok(copy.every((r) => !recs.some((x) => x.id === r.id)), 'the copy has records of its own');
    assert.equal((await R.metaOf(B.page, `${NAME} (from Juan)`)).team, undefined, 'the copy is not the team’s task');

    // only the changes (an older app's update): refused, nothing changes
    await R.openProject(B.page, NAME); await put(B.page, item('g3', 4, false), f);
    done = B.page.evaluate(() => window.__polecam.team.mbx.open('g3')); a = await R.asked(B.page, 30000);
    assert.equal(a.t, 'Only the changes'); assert.match(a.x, /holds only the changes/); assert.match(a.x, /no longer added/); assert.deepEqual(a.b, ['Remove it from the mailbox', 'Close']);
    await R.press(B.page, 'Close'); await done; await R.settled(B.page);
    assert.deepEqual(ids(await R.recsOf(B.page, NAME)), here); assert.deepEqual(await inbox(B.page), ['g3']);

    // the writing itself: a project of a name that is here, with nobody asked, is refused (no caller can merge by leaving the choice out)
    const raw = await B.page.evaluate((b64) => window.__polecam.shareOpen.raw(b64, ''), fs.readFileSync(f).toString('base64'));
    assert.match(raw.error, /is already on this phone/); assert.deepEqual(ids(await R.recsOf(B.page, NAME)), here);
    assert.deepEqual(A.errors, []); assert.deepEqual(B.errors, []);
  } finally { await A.ctx.close(); await B.ctx.close(); }
});
