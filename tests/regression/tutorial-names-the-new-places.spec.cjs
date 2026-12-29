/* Regression test (the owner's settings prompt of 29 Dec 2026, section 4: "When you rename a button, change the same words in app.js, tutorial.js and the README's help", and "with an older script the app works exactly as before").
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: with the script v2.43.13 the Tutorial shows and finds the topics of the new Invite, Me, My team, My company and Admin, and no text names a row that isn't there any more (Settings → Team, Reset user, Your company, Invite a coworker); with an older script the topics and
   the words are those of before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/tutorial-names-the-new-places.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const NEW = ['invite13', 'me13', 'team13', 'co13'], OLD = ['account', 'team'], GONE = /Settings (?:→|›) (?:Team\b|Reset user|Your company|Invite a coworker|Invite a vendor|You\b|Account\b)/;
const read = (page) => page.evaluate(() => { const T = window.GESAA_TUTORIAL, ids = [...document.querySelectorAll('#tutList [data-tut], #tutList [data-id], #tutList details')].length; return { ids, text: document.getElementById('tutList').textContent, titles: T.all.map((t) => [t.id, t.title]) }; });
async function open(page) { await Q.H.closeAll(page); await page.evaluate(() => window.__polecam.openTutorial ? window.__polecam.openTutorial() : document.getElementById('tutorialBtn').click()); await page.waitForSelector('#tutList:not([hidden])'); await page.waitForTimeout(500); await page.evaluate(() => { document.querySelectorAll('#tutList details').forEach((d) => { d.open = true; }); }); await page.waitForTimeout(200); return read(page); }
const has = (r, id) => r.text.includes(r.titles.find((t) => t[0] === id)[1]);
test('with the script v2.43.13: the new topics and the new words', { timeout: 60000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), { page, ctx, errors } = await Q.phone(env, w, maria); try {
    const r = await open(page); assert.deepEqual(NEW.map((i) => has(r, i)), [true, true, true, true]); assert.deepEqual(OLD.map((i) => has(r, i)), [false, false]); assert.doesNotMatch(r.text, GONE); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('with the script v2.43.13: the admin guide says what is so now', { timeout: 60000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), { page, ctx, errors } = await Q.phone(env, w, ana); try {
    await open(page); await page.evaluate(() => document.querySelector('#tutAud [data-aud="admin"]').click()); await page.waitForTimeout(300); const ids = await page.evaluate(() => [...document.querySelectorAll('#tutList .tuttopic')].map((b) => b.dataset.topic)), bad = []; assert.ok(ids.includes('adm-open13') && !ids.includes('adm-save') && !ids.includes('adm-remove'));
    for (const id of ids) { await page.evaluate((x) => document.querySelector(`#tutList .tuttopic[data-topic="${x}"]`).click(), id); await page.waitForTimeout(60); const x = await page.evaluate(() => document.getElementById('tutTopic').innerText); if (/People and invites|Company look|Field rules|Type the admin PIN|Admin settings ›/.test(x)) bad.push(id); if (/^adm-(perms|logos|checklist|standards|lists)$/.test(id) && /Send to all phones|then Save|next list version/.test(x)) bad.push(`${id}: it is saved at once`); if (id === 'adm-packs') assert.match(x, /Look and maps → Offline map packs: paste .* They are saved for everyone at once/); await page.goBack(); await page.waitForTimeout(60); }
    assert.deepEqual(bad, []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('with an older script: as before', { timeout: 60000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), { page, ctx, errors } = await Q.phone(env, w, maria); try {
    await page.route((u) => /\/exec/.test(String(u)), (x) => x.abort()); await page.evaluate(() => { const S = window.__polecam.S; S.cloud.sv = 'v2.43.12'; }); const r = await open(page); assert.deepEqual(NEW.map((i) => has(r, i)), [false, false, false, false]); assert.deepEqual(OLD.map((i) => has(r, i)), [true, true]); assert.match(r.text, GONE); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
/** Every "Show me" that leads to Settings or Admin, tapped: its screen opens and the ring stands on its control, or its own note says when it is shown (as regression/v225/tutall.py does with an older script). */
const GO = ['settings', 'profile', 'admin', 'team', 'mbxset', 'camera', 'exports', 'maps', 'storage', 'log'];
async function walk(page, aud, part) {
  const L = await page.evaluate(([go, au]) => window.GESAA_TUTORIAL.all.filter((t) => t.v !== 12 && t.aud === au).map((t) => ({ id: t.id, steps: t.steps.filter((s) => s.go || s.hl).map((s, k) => [k, s]).filter(([, s]) => go.includes((s.go || '').split(':')[0])) })).flatMap((t) => t.steps.map(([k, s]) => [t.id, k, s.hl || ''])), [GO, aud]), bad = [], mine = L.filter((x, i) => i % part[1] === part[0]);
  for (const [id, k, hl] of mine) { await Q.H.closeAll(page); await page.evaluate(() => document.getElementById('tutorialBtn').click()); await page.waitForTimeout(150); await page.evaluate((a) => { const b = document.querySelector(`#tutAud [data-aud="${a}"]`); if (b && b.getClientRects().length) b.click(); }, aud); if (!(await page.evaluate((x) => { const b = document.querySelector(`#tutList .tuttopic[data-topic="${x}"]`); if (b) b.click(); return !!b; }, id))) continue; await page.waitForTimeout(150);
    await page.locator('#tutSteps .show').nth(k).click(); let st = null; for (let i = 0; i < 20; i++) { await page.waitForTimeout(150); st = await page.evaluate(() => { const tip = document.getElementById('tutTip'), spot = document.getElementById('tutSpot'), w = tip && tip.querySelector('p.tutwhen'); return { tip: !!tip, spot: !!spot && spot.style.display !== 'none', when: !!w && !w.hidden }; }); if (st.tip && (st.spot || st.when || !hl)) break; }
    if (!(st.tip && (st.spot || st.when || !hl))) bad.push([id, k, hl, st]); await page.evaluate(() => { const b = [...document.querySelectorAll('#tutTip button')].find((x) => /Close|End|✕|×/.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (b) b.click(); }); await page.waitForTimeout(100); }
  return { bad, n: mine.length };
}
for (const [who, aud] of [['MARIA', 'user'], ['ANA', 'admin']]) test(`with the script v2.43.13: every “Show me” of ${aud === 'user' ? 'a coordinator’s' : 'the admin guide’s'} Settings topics finds its place`, { timeout: 118000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), P = await Promise.all([0, 1, 2].map(() => Q.phone(env, w, who === 'ANA' ? ana : maria))); try {
    const r = await Promise.all(P.map((p, i) => walk(p.page, aud, [i, 3]))); assert.deepEqual(r.flatMap((x) => x.bad), []); assert.ok(r.reduce((a, x) => a + x.n, 0) > 12, 'the topics are there'); P.forEach((p) => assert.deepEqual(p.errors, []));
  } finally { for (const p of P) await p.ctx.close(); }
});
