/* Regression: from the ODN splicing page to the plan: a NAP, an LCP, a closure or a cable right-clicked (a long press on a phone), on the drawings or in Fibers, goes to the app's
   map, to the Drawing or to its record, and "‹ Back to splicing" brings the page back where it was; tapped on a sheet it is picked, with the same buttons.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74. The owner: "on ODN splicing, i cannot rightclick and go to map or drawing of that selected NAP or closure."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up network. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** Where the largest closed shape of a part is on the screen, the sheet scrolled to it: { x, y, i }. */
const at = (fr, ref) => fr.evaluate((r) => {
  const SP = window.Splice, A = window.AskPage.state.sheets[window.AskPage.state.view]; for (let i = 0; i < A.length; i++) { const B = A[i].prims.filter((p) => p.ref === r && (p.k === 'fl' || p.close)).map((p) => SP.primBox([p])).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0]; if (!B) continue;
    const e = document.querySelector(`.osh[data-sheet="${i}"]`), box = document.getElementById('sheets'), k = e.getBoundingClientRect().width / SP.SHEET.W; box.scrollTop += e.getBoundingClientRect().top - box.getBoundingClientRect().top + (SP.SHEET.H - B[3]) * k - 90; box.scrollLeft = Math.max(0, B[0] * k - 60);
    const q = e.getBoundingClientRect(); return { x: q.left + (B[0] + 1.2) * k, y: q.top + (SP.SHEET.H - B[1] - 1.2) * k, i }; } return null; }, ref);
const menu = (fr) => fr.evaluate(() => { const m = document.getElementById('ctxm'); return m && { name: m.querySelector('.cmh').firstChild.textContent, sub: m.querySelector('.cmh small').textContent, L: [...m.querySelectorAll('.cmi .cmt')].map((b) => b.textContent) }; });
const WAYS = ['Its splicing', 'Show on the map', 'Open in the Drawing', 'Open its record'];
/** A right-click (a computer) or a finger held (a phone) at a point of the page's frame. */
async function hold(page, fr, p, phone) {
  await fr.waitForTimeout(150); const f = await page.evaluate(() => { const r = document.querySelector('#spliceSheet iframe').getBoundingClientRect(); return [r.left, r.top]; }), x = p.x + f[0], y = p.y + f[1]; if (!phone) { await page.mouse.click(x, y, { button: 'right' }); await page.waitForTimeout(100); return; }
  const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(750); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(150);
}
const back = async (page, sel) => { await page.click(sel); let fr = null; for (let i = 0; i < 80 && !fr; i++) { fr = page.frames().find((f) => /vendor\/odn\/splice\.html/.test(f.url())) || null; await page.waitForTimeout(100); } await fr.waitForFunction(() => window.AskPage && window.AskPage.state.ready, null, { timeout: 15000 }); return fr; };

for (const [dn, dev, phone] of [['computer', R.COMPUTER, false], ['phone', R.PHONE, true]]) test(`${dn}: a NAP on the single line to the map and back; an LCP to the Drawing and back; a closure's record; Fibers' own rows`, async () => {
  const P = 'DEMO ODN GO', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    let fr = await Q.openSplicing(page); const pos = (fid) => page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id), c = window.__polecam.map.getCenter(); return Math.hypot((p.lat - c.lat) * 111000, (p.lon - c.lng) * 111000 * Math.cos(p.lat * Math.PI / 180)); }, fid), nap = `nap:${L.id('a3')}:1`;
    /* the single line: a NAP's box */
    await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await hold(page, fr, await at(fr, nap), phone); assert.deepEqual(await menu(fr), { name: 'L901_N02', sub: 'NAP 1:16 · DP-A3', L: [...WAYS, 'Use 2 × 1:8'] }); // (7.76.1: a NAP of 16 ports has its other splitters under the four ways)
    const was = await fr.evaluate(() => window.AskPage.placeOf()); await fr.click('#ctxm [data-go="map"]'); await page.waitForFunction(() => document.getElementById('spliceSheet').hidden); await page.waitForSelector('#hlChip:not([hidden])'); await page.waitForTimeout(600); assert.ok(await pos(L.id('a3')) < 3, 'the map is at the NAP'); assert.match(await page.textContent('#hlList'), /Back to splicing/);
    fr = await back(page, '#hlList'); assert.deepEqual(await fr.evaluate(() => window.AskPage.placeOf()), was, 'back where it was: the same view, sheet and NAP');
    /* tapped: picked, the same ways as buttons; the ✕ (and Esc) lets it go */
    assert.deepEqual(await fr.evaluate(() => [...document.querySelectorAll('#oPick button')].map((b) => b.textContent)), ['Splicing', 'Map', 'Drawing', 'Record', '✕']); assert.equal(await fr.evaluate(() => document.querySelectorAll('.oring').length), 1); await fr.click('#oPick [data-act="unpick"]'); assert.equal(await fr.evaluate(() => document.getElementById('oPick').hidden && !document.querySelector('.oring')), true);
    /* the detailed drawing: an LCP's 1:4, to the Drawing */
    await fr.click('[data-view="det"]'); await fr.waitForSelector('.osh svg'); await hold(page, fr, await at(fr, `lcp:${L.id('a2')}:1`), phone); const m = await menu(fr); assert.equal(m.name, 'LCP L901'); assert.deepEqual(m.L, WAYS); await fr.click('#ctxm [data-go="drw"]'); await page.waitForSelector('#drawing:not([hidden])'); await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.__polecam.drwFound().id), L.id('a2'), 'picked on the Drawing'); assert.ok(await page.evaluate(() => { const b = document.getElementById('drawSplBack'); return !!(b && b.offsetParent); }), '‹ Back to splicing on the Drawing');
    fr = await back(page, '#drawSplBack'); assert.equal(await fr.evaluate(() => window.AskPage.state.view), 'det');
    /* a closure on the detailed drawing: its splicing (beta 7.75: its panel, on the drawing), its record */
    const clo = await fr.evaluate(() => window.AskPage.compute().joints[0]); await hold(page, fr, await at(fr, 'clo:' + clo.fid), phone); assert.equal((await menu(fr)).name, clo.name); await fr.click('#ctxm [data-go="open"]'); await fr.waitForSelector('#elp:not([hidden]) #elFs'); assert.equal(await fr.evaluate(() => window.AskPage.state.view), 'det'); assert.deepEqual(await fr.evaluate(() => [...document.querySelectorAll('#elp .ogo button')].map((b) => b.textContent)), WAYS.slice(1), 'the same ways in the closure’s panel');
    await fr.click('#elp [data-go="rec"]'); await page.waitForSelector('#editor:not([hidden])'); assert.equal(await page.evaluate((id) => window.__polecam.points.find((p) => p.id === id).poleId === document.getElementById('poleId').value, clo.node), true); await page.goBack(); await page.waitForTimeout(400); fr = await back(page, '#hlList');
    /* Fibers: an output's row is the NAP it goes to, the card its LCP, the closure's row the closure */
    if (await fr.evaluate(() => window.AskPage.state.view) !== 'fib') await fr.click('[data-view="fib"]'); const mid = async (s) => fr.evaluate((q) => { const e = document.querySelector(q); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; }, s);
    for (const [s, w] of [[`[data-act="out"][data-lcp="${L.id('a2')}:1"][data-out="1"]`, 'L901_N02'], [`.olcp[data-lcp="${L.id('a2')}:1"] h3`, 'LCP L901'], [`.ojoin[data-joint="${clo.fid}"] p`, clo.name]]) { await hold(page, fr, await mid(s), phone); assert.equal((await menu(fr)).name, w, s); assert.equal(await fr.evaluate(() => window.AskPage.back()), true, 'Back closes the menu first'); assert.equal(await menu(fr), null); assert.equal(await fr.evaluate(() => document.getElementById('ovl').hidden), true, 'the press did not open the row'); }
    /* in Fibers a closure's splicing is its box, with the same ways */
    await hold(page, fr, await mid(`.ojoin[data-joint="${clo.fid}"] p`), phone); await fr.click('#ctxm [data-go="open"]'); await fr.waitForSelector('#ovl:not([hidden]) #oclo'); assert.deepEqual(await fr.evaluate(() => [...document.querySelectorAll('#ovl .ogo button')].map((b) => b.textContent)), WAYS.slice(1), 'the same ways in the closure’s box');
    assert.equal((await Q.kept(page, P)).A, null, 'looking saves nothing'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
