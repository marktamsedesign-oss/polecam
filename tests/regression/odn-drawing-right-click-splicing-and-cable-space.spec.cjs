/* What the owner asked (25 Dec 2026, photos of an FTTH project on the Drawing): photo 1, "can you add go to splicing when right clicked?"; photo 2, "when the user is moving the NAP or LCP id, a
   guiding line is generated pointing where it is related to, but NAP labels should be this line is pointing to not on the pole as it is today"; photo 3, the space between cables "just wide
   enough to see the cables differently (and allow the user to change the offset if right clicked or plan style)".
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule it guards (app.js drwCtxOdn, drwNamesAt, odnGapPut; modules/odn/odn.js gapOf), an ODN project of either version:
   - a right-click on a NAP or LCP block, in View and in Edit, offers Go to splicing: the splicing opens on that LCP, and its back comes to the Drawing again; on a phone the tapped box's card
     has the button, and in Edit that card stays one row;
   - the line of an ID being moved starts at the box it names (Version 1: the LCP's own half for the LCP's ID, the NAP's for the NAP's), not at the pole; dropped, its place is kept as before;
   - a right-click on a cable offers Space between cables; the choice is the project's own (meta.odn.draw.gap), reaches the plan, is one step of Undo, and Plan style shows and changes the same;
   - an ACCESS project's menu has neither.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V1 = require('./_odnv1.cjs'), V2 = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (L) => L.map(([x, y]) => { const q = N.at(x, y); return { lat: q.lat, lon: q.lon }; }), way = (id, name, L) => ({ type: 'way', id, tags: { highway: 'residential', name }, geometry: ll(L) });
const STREETS = { version: 0.6, elements: [way(1, 'DEMO MAIN ST', [[-40, -3.4], [300, -3.4]]), way(2, 'DEMO A ST', [[123.4, -3.4], [123.4, 380]])] };
const settled = async (page) => { await page.waitForTimeout(700); for (let i = 0; i < 150; i++) { if (await page.evaluate(() => { const s = window.__polecam.drwPlan(); return !!s && s.on && !s.busy && !s.pending; })) break; await page.waitForTimeout(100); } await page.waitForTimeout(250); };
const items = (page) => page.evaluate(() => window.__polecam.drwMv().items.map((m) => ({ id: m.id, kind: m.kind, x: m.x, y: m.y, w: m.w, h: m.h, deg: m.deg, box: m.box, anchor: m.anchor })));
const item = async (page, id) => { const m = (await items(page)).find((q) => q.id === id); assert.ok(m, `${id} on the Drawing`); return m; };
const look = async (page, r, sc) => { await page.evaluate(([la, lo, s]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, s, c.width * 0.5, c.height * 0.5); }, [r.lat, r.lon, sc || 0.06]); await page.waitForTimeout(600); };
const menu = (page) => page.evaluate(() => { const M = document.getElementById('drawCtx'); return M.hidden ? null : [...M.querySelectorAll('button')].map((b) => b.dataset.a + (b.dataset.v != null ? `:${b.dataset.v}` : '') + (b.getAttribute('aria-checked') === 'true' ? '*' : '')); });
const rclick = async (page, x, y) => { await page.mouse.move(x, y); await page.mouse.click(x, y, { button: 'right' }); await page.waitForTimeout(250); return menu(page); };
const gap = (page) => page.evaluate(async () => { const j = await window.__polecam.planJobNow(); return [j.odn.gap || 1, (window.__polecam.S.meta[window.__polecam.S.project].odn.draw || {}).gap || null]; });
const inSplicing = async (page) => { await page.waitForSelector('#spliceSheet:not([hidden])', { timeout: 15000 }); let fr = null; for (let i = 0; i < 80 && !fr; i++) { fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())) || null; if (!fr) await page.waitForTimeout(100); } assert.ok(fr, 'the ODN splicing page'); await fr.waitForFunction(() => window.AskPage && window.AskPage.compute() && document.querySelector('.olcp'), null, { timeout: 15000 }); return fr; };
const back = async (page) => { await page.evaluate(() => history.back()); await page.waitForFunction(() => document.getElementById('spliceSheet').hidden && !document.getElementById('drawing').hidden, null, { timeout: 15000 }); await settled(page); };

for (const ver of [1, 2]) test(`computer, Version ${ver}: Go to splicing, the line of a moved ID, the space between the cables`, async () => {
  const P = `DEMO V${ver} MENU`, L = (ver === 1 ? V1 : V2).toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  try {
    await N.synced(page); await N.drawing(page); await settled(page);
    const two = L.recs.find((r) => r.nap && r.nap2), id = two.id; await look(page, two); let b = await item(page, `nap:${id}`), M = await rclick(page, b.x, b.y);
    assert.deepEqual(M, ['edit', 'gospl', 'lk', 'opm', 'bound', 'ord'], 'View: Edit this, Go to splicing ((beta 7.77, on purpose) Highlight its link, Draw its boundary; (beta 7.78, on purpose) Power meter test; (beta 7.80, on purpose) Names and order)'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-v${ver}-1.png` });
    await page.click('#drawCtx [data-a="gospl"]'); const fr = await inSplicing(page); /* (beta 7.77) the exact NAP: picked, its row marked and in view */ { const z = await fr.evaluate((k) => { const S = window.AskPage, z = S.compute().naps.find((x) => x.rec === k), r = document.querySelector('#fib .at'), b = r && r.getBoundingClientRect(); return { want: z ? `nap:${z.key}` : '', is: S.state.at, id: z ? z.id : '', t: r ? r.textContent : '', on: !!b && b.top < innerHeight && b.bottom > 0 }; }, id); assert.equal(z.is, z.want); assert.ok(z.on && z.t.includes(z.id), JSON.stringify(z).slice(0, 200)); } const seen = await fr.evaluate((k) => { const B = window.AskPage.compute(), l = B.lcps.find((x) => x.pole === k || x.rec === k), e = l && document.querySelector(`[data-lcp="${l.key}"]`), r = e && e.getBoundingClientRect(); return { l: !!l, on: !!r && r.top < innerHeight && r.bottom > 0 }; }, id);
    assert.deepEqual(seen, { l: true, on: true }, 'the splicing stands at that LCP'); await back(page);
    // Edit: the tools of what is selected, then Go to splicing
    await page.click('#drawModeEdit'); await page.waitForTimeout(500); await look(page, two); const lab = ver === 1 ? `idt:${id}:2` : `idt:${id}`; let q = await item(page, lab); M = await rclick(page, q.x, q.y); assert.ok(M && M.includes('gospl') && M.length > 3 && !M.includes('cabgap'), `the ID's menu: ${M}`); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    // an ID moved: the line starts at its own box
    b = await item(page, `nap:${id}`); const drag = async (i, dx, dy) => { const m = await item(page, i); await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x + dx / 2, m.y + dy / 2, { steps: 4 }); await page.mouse.move(m.x + dx, m.y + dy, { steps: 4 }); const D = await page.evaluate(() => window.__polecam.drwMv().drag); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-v${ver}-2-${i.split(':').length}.png` }); return D; };
    const far = (p, z) => Math.hypot(p[0] - z[0], p[1] - z[1]), local = (p) => { const a = b.box[4] * Math.PI / 180, x = p[0] - b.box[0], y = p[1] - b.box[1]; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]; };
    const D1 = await drag(lab, 60, -70); assert.ok(D1 && D1.line, 'its line while it is moved'); const f1 = local(D1.line.from); assert.ok(Math.abs(f1[0]) <= b.box[2] / 2 && Math.abs(f1[1]) <= b.box[3] / 2, `from inside its block: ${f1.map((v) => v.toFixed(1))} of ${b.box[2].toFixed(1)} × ${b.box[3].toFixed(1)}`);
    assert.ok(far(D1.line.from, q.anchor) > 1.5, 'not from the pole'); await page.mouse.up(); await settled(page); const q2 = await item(page, lab); assert.ok(far(q2.box, q.box) > 1.5, 'it went where it was put'); assert.deepEqual(q2.anchor.map((v) => v.toFixed(1)), q.anchor.map((v) => v.toFixed(1)), 'its place is kept from the same point as before');
    if (ver === 1) { const n1 = `idt:${id}`, D2 = await drag(n1, -50, 80), f2 = local(D2.line.from); assert.ok(Math.abs(f1[0] - f2[0]) > 0.35 * b.box[2], `the NAP's ID from the NAP's half, the LCP's from the LCP's: ${f1[0].toFixed(1)}, ${f2[0].toFixed(1)}`); await page.mouse.up(); await settled(page); }
    // a cable: the space between the cables, one step of Undo, the same in Plan style
    const undo0 = await page.evaluate(() => window.__polecam.drwMv().undo.length); assert.deepEqual(await gap(page), [1, null]); const at = async () => { await look(page, two, 0.2); const W = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left + 80, r.top + 120, r.right - 120, r.bottom - 120]; }); return (await items(page)).filter((m) => m.kind === 'cableline' && m.x > W[0] && m.y > W[1] && m.x < W[2] && m.y < W[3]); };
    let C = await at(); assert.ok(C.length, 'a cable in view'); let hit = null; for (const c of C) { M = await rclick(page, c.x, c.y); if (M && M.includes('cabgap')) { hit = c; break; } await page.keyboard.press('Escape'); await page.waitForTimeout(100); } assert.ok(hit, `a cable's menu has it: ${M}`); assert.ok(M.includes('gospl'), 'and Go to splicing');
    await page.click('#drawCtx [data-a="cabgap"]'); await page.waitForTimeout(150); M = await menu(page); assert.deepEqual(M.filter((x) => /^cabgapto/.test(x)), ['cabgapto:0.7', 'cabgapto:1*', 'cabgapto:1.5', 'cabgapto:2.2', 'cabgapto:3']); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-v${ver}-3.png` });
    await page.click('#drawCtx [data-a="cabgapto"][data-v="2.2"]'); await settled(page); assert.deepEqual(await gap(page), [2.2, 2.2], 'the project keeps it and the plan has it'); assert.equal(await page.evaluate(() => window.__polecam.drwMv().undo.length), undo0 + 1, 'one step'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-v${ver}-4.png` });
    await page.click('#drawUndo'); await settled(page); assert.deepEqual(await gap(page), [1, null], 'undone'); await page.click('#drawRedo'); await settled(page); assert.deepEqual(await gap(page), [2.2, 2.2], 'and again');
    await N.openStyle(page); const row = await page.evaluate(() => { const o = document.getElementById('stOdn'); o.open = true; const s = document.getElementById('psOdnGap'); s.scrollIntoView({ block: 'center' }); return { v: s.value, o: [...s.options].map((x) => x.text), shown: s.offsetWidth > 0 }; }); assert.deepEqual(row, { v: '2.2', o: ['Closest', 'Close', 'Wider', 'Wide', 'Widest'], shown: true });
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-v${ver}-5.png` }); await page.selectOption('#psOdnGap', '1'); await page.waitForTimeout(400); assert.deepEqual(await gap(page), [1, null], 'Plan style: as it comes again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('phone: a NAP or LCP tapped on the Drawing has the splicing in its card, one row in Edit', async () => {
  const P = 'DEMO V1 CARD', L = V1.toApp(P), { page, errors, ctx } = await env.open({ dev: R.PHONE, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  try {
    await N.synced(page); await N.drawing(page); await settled(page); const r = L.recs.find((x) => x.nap && !x.nap2);
    for (const ed of [false, true]) {
      if (ed) { await page.click('#drawModeEdit'); await page.waitForTimeout(500); } await look(page, r); const b = await item(page, `nap:${r.id}`); await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(700);
      const c = await page.evaluate(() => { const g = document.getElementById('drawSplGo'), k = document.getElementById('drawCard').getBoundingClientRect(), z = g && g.getBoundingClientRect(); return { go: !!g && g.offsetWidth > 0, h: k.height, bh: z ? z.height : 0, r: z ? z.right : 0, w: innerWidth }; });
      if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-phone-${ed ? 2 : 1}.png` }); assert.ok(c.go && c.r <= c.w + 0.5, `the card has it: ${JSON.stringify(c)}`); if (ed) assert.ok(c.h <= 84.5, `one row in Edit: ${c.h} px`);
    }
    await page.evaluate(() => document.getElementById('drawSplGo').click()); const fr = await inSplicing(page); assert.ok(fr); await back(page); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/* (beta 7.84, on purpose: the owner finalized on 29 Dec 2026 that Core and Access get the link highlighter and the ways of the boxes, Go to splicing among them; the ODN's own items stay the ODN's) */
test('an ACCESS project: Go to splicing and the link highlighter, none of the ODN\'s own items', async () => {
  const P = 'DEMO ACCESS MENU', L = V1.toApp(P), meta = { ...L.meta, net: 'access' }; delete meta.odn; const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta } } });
  await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  try {
    await N.synced(page); await N.drawing(page); await settled(page); const r = L.recs.find((x) => x.nap && x.nap2); await look(page, r); const I = (await items(page)).filter((m) => m.id.includes(r.id) && m.kind !== 'span'); for (const m of I.slice(0, 6)) { const M = await rclick(page, m.x, m.y); assert.ok(!M || !M.some((x) => /^(cabgap|bound|ord|opm)/.test(x)), `${m.id}: ${M}`); if (M && /^nap:/.test(m.id)) assert.ok(M.some((x) => /^gospl/.test(x)) && M.some((x) => /^lk/.test(x)), `${m.id}: ${M}`); await page.keyboard.press('Escape'); await page.waitForTimeout(80); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
