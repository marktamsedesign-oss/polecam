/* REGRESSION TEST. Found: 2026-12-23 (the owner, with pictures: "comparing the layers and project pane, the layers is much more intuitive and easily understood
   while the expanded project folders is very not good. have it fix"; and of the map's "SHOWN · VIEW ONLY" box: "remove this. i do not want this").
   Fixed in: Beta 7.68 / 2.45.69.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up. Run: node --test tests/regression/projects-pane-like-layers.spec.cjs
   What it guards (the computer's Projects pane with folders): plain rows of one height, no boxes; the arrow, tick, folder or colour and the name each in one
   line down the list, set in by level; a tick on every folder (territories too) that shows or hides all in it, the task you work on too in the Globe view;
   a task named by its kind whatever its project is called (its own name in the title, and found by the search; two of a kind told apart); Open, the
   icons and ⋯ only on the row pointed at, picked or with the keyboard, and never clickable while they are not seen; at 240 px too. No box on the map
   lists what is shown. Browser test (Playwright), local server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');
let env; before(async () => { env = await P.start(); }); after(async () => { if (env) await env.stop(); });

const OWN = 'Old long survey name of the field team 2';
const data = () => { const d = P.projects(), b = P.proj('B', 'As-built'); d[OWN] = { recs: P.poles(OWN, 4, { tag: 'ownnm' }), meta: b.meta }; return d; };
const open = async (o) => { const x = await env.open({ dev: P.COMPUTER, projects: data(), project: P.NAME.AP, settings: { territories: ['T3', 'T5'], pane: { open: true, show: {} } }, ...(o || {}) }); await x.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); }); await x.page.waitForTimeout(400);
  await P.rightClick(x.page, P.fname('A')); await P.pick(x.page, 'Expand all folders'); await x.page.mouse.move(900, 500); await x.page.waitForTimeout(200); return x; };
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('#ppRows [data-pf]')].map((r) => { const f = r.classList.contains('pf-fold'), b = r.getBoundingClientRect(), x = (q) => { const e = r.querySelector(q); return e ? Math.round(e.getBoundingClientRect().left - b.left) : null; }, cs = getComputedStyle(r);
  return { f, d: Number(r.style.getPropertyValue('--d')) || 0, t: r.querySelector(f ? '.pf-nm' : '.pp-name').textContent, title: (r.querySelector('.pp-name') || {}).title || '', h: Math.round(b.height), line: !!(f && r.querySelector('.pf-dt')), tick: x('input[type=checkbox]'), ic: x(f ? '.pf-tw svg, .pf-ico' : '.pp-sw'), nm: x(f ? '.pf-nm' : '.pp-name'), border: cs.borderTopWidth, name: r.dataset.name || '' }; }));
const ticks = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#ppRows [data-pf]')].map((r) => { const c = r.querySelector('input[type=checkbox]'); return [r.classList.contains('pf-fold') ? r.querySelector('.pf-nm').textContent : r.dataset.name, c.indeterminate ? 'part' : c.checked ? 'on' : 'off']; })));
const tick = async (page, key) => { const h = (await P.row(page, key)).asElement(); await h.scrollIntoViewIfNeeded(); await (await h.$('input[type=checkbox]')).click(); await page.waitForTimeout(250); };

test('plain rows as in Layers: one height, no boxes, ticks and names in line by level, at 300 and 240 px; a task named by its kind', async () => {
  const { ctx, page, errors } = await open();
  for (const w of [300, 240]) {
    await page.evaluate((x) => document.getElementById('projPane').style.setProperty('width', `${x}px`, 'important'), w); await page.waitForTimeout(200);
    const L = await rows(page); assert.equal(L.length, 10, '2 territories, 3 projects, 5 tasks');
    for (const r of L) { assert.equal(r.border, '0px', `${r.t}: no box`); assert.notEqual(r.tick, null, `${r.t}: a tick`); if (!r.line) assert.ok(r.h >= 24 && r.h <= 28, `${w} px, ${r.t}: ${r.h} px high`); else assert.ok(r.h <= 46, `an open project folder with its one small line: ${r.h}`); }
    for (const k of ['tick', 'nm']) for (const f of [true, false]) for (const d of [0, 1, 2]) { const at = L.filter((r) => r.d === d && r.f === f).map((r) => r[k]); assert.ok(at.every((x) => Math.abs(x - at[0]) <= 1), `${w} px, ${k} at level ${d}: ${at}`); }
    const by = (d) => L.find((r) => r.d === d).tick; assert.ok(by(0) < by(1) && by(1) < by(2), 'set in by level');
  }
  const T = (await rows(page)).filter((r) => !r.f); assert.deepEqual(T.map((r) => r.t).sort(), ['As-Built', 'As-Built', 'As-Plan', 'As-Plan', 'As-Plan']);
  assert.ok(T.find((r) => r.name === OWN).title.startsWith(OWN), 'its own name when pointed at');
  await page.fill('#ppQ', 'long survey name'); await page.waitForTimeout(500); const F = (await rows(page)).filter((r) => !r.f); assert.deepEqual(F.map((r) => r.name), [OWN], 'found by its own name'); assert.ok(F[0].t.includes(OWN), F[0].t);
  assert.deepEqual(errors, []); await ctx.close();
});

test('Open, the icons and the ⋯ show on the row pointed at only, and cannot be clicked while they are not seen', async () => {
  const { ctx, page, errors } = await open(), seen = (n) => page.evaluate((k) => { const r = [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === k), b = r.querySelector('.pp-open'), q = r.querySelector('.pp-ics') || b, cs = getComputedStyle(q), a = b.getBoundingClientRect(), at = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2); return { op: Number(cs.opacity) * Number(getComputedStyle(b).opacity), hit: b.contains(at) || at === b }; }, n);
  assert.deepEqual(await seen(P.NAME.BP), { op: 0, hit: false });
  const h = (await P.row(page, P.NAME.BP)).asElement(); await h.scrollIntoViewIfNeeded(); await h.hover(); await page.waitForTimeout(250); assert.deepEqual(await seen(P.NAME.BP), { op: 1, hit: true });
  await (await h.$('.pp-open')).click(); await page.waitForFunction((n) => window.__polecam.S.project === n, P.NAME.BP); await page.waitForTimeout(500);
  assert.match(await page.evaluate((n) => [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === n).textContent, P.NAME.BP), /Working on/);
  assert.deepEqual(errors, []); await ctx.close();
});

test('a tick on every folder shows or hides all in it, the task you work on too; no box on the map lists what is shown', async () => {
  const { ctx, page, errors } = await open(), A = P.fname('A'), B = P.fname('B'), box = () => page.evaluate(() => !!(document.getElementById('ppLegend') || document.querySelector('.pp-legend')) || /view only/i.test(document.getElementById('map').innerText));
  let k = await ticks(page); assert.deepEqual([k['Territory T3'], k[A], k[P.NAME.AP], k[P.NAME.AB], k[B]], ['part', 'part', 'on', 'off', 'off'], 'the open task shows');
  await tick(page, 'Territory T3'); k = await ticks(page); assert.deepEqual([k['Territory T3'], k[A], k[P.NAME.AB], k[B], k[P.NAME.BP], k[OWN], k['Territory T5']], ['on', 'on', 'on', 'on', 'on', 'on', 'off'], 'the territory: all in it');
  await page.evaluate(() => { const V = window.__polecam, p = V.points[0]; V.map.setView([p.lat, p.lon], 17, { animate: false }); }); await page.waitForTimeout(700); assert.ok((await page.evaluate(() => window.__polecam.pfAuto.overlay().length)) > 0, 'shown on the map'); assert.equal(await box(), false, 'no box over the map');
  await tick(page, A); k = await ticks(page); assert.deepEqual([k[A], k[P.NAME.AP], k[P.NAME.AB], k[B], k['Territory T3']], ['off', 'off', 'off', 'on', 'part'], 'its folder unticked: the open task is off the map too');
  assert.equal(await page.evaluate(() => window.__polecam.S.project), P.NAME.AP, 'nothing opened or closed'); await tick(page, A); k = await ticks(page); assert.equal(k[P.NAME.AP], 'on');
  await tick(page, P.NAME.AP); k = await ticks(page); assert.deepEqual([k[P.NAME.AP], k[A], k['Territory T3']], ['off', 'part', 'part'], 'its own tick: its folders follow');
  assert.deepEqual(errors, []); await ctx.close();
});

test('a phone: ticked tasks on the map with no box over it', async () => {
  const { ctx, page, errors } = await env.open({ dev: P.PHONE, projects: data(), project: P.NAME.AP, settings: { territories: ['T3', 'T5'], pane: { show: { [P.NAME.BP]: true, [OWN]: true } } } });
  await page.evaluate(() => { const V = window.__polecam, p = V.points[0]; V.map.setView([p.lat, p.lon], 17, { animate: false }); }); await page.waitForTimeout(800);
  assert.ok((await page.evaluate(() => window.__polecam.pfAuto.overlay().length)) > 0); assert.equal(await page.evaluate(() => !!document.querySelector('#ppLegend, .pp-legend')), false);
  assert.deepEqual(errors, []); await ctx.close();
});
