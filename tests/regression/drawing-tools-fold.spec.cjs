/* What the owner saw: the Drawing's right side had up to ten round buttons with no words, over the plan; the CEF plan's and the splicing's looked like
   tools of the view. The map has had a fold for its tools since Beta 7.64; the Drawing had none.
   Found: 2026-12-23 (the owner's navigation list, gap 4). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: the CEF plan and the splicing are not in that column (they are the header's tabs). On a phone or a tablet it shows Edit route,
   Fit, Map and the fold (#drawToolsBtn, navy, an icon and no word, the last and lowest). The fold opens and closes Labels, Street View, Information,
   Regenerate and Get the roads, above the others, which stay where they are; it starts closed and the device remembers. Street View's little man still
   drags. No round button is under the header with its tabs or off the plan, at the largest text size and on a phone on its side too. What Regenerate
   says shows while folded; when the preview could not be made Regenerate itself does. A tutorial step on a folded button opens the fold. Edit route
   keeps its own column, a computer all of them. It fails if CEF or Splicing come back into the column or it grows past the plan again.
   Changed on purpose in beta 7.82 (the owner, 27 Dec 2026: "can you add a sliced view"): on a phone the button for the views side by side is one of the folded tools (the header is full there); on a tablet and a
   computer it is in the header.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/drawing-tools-fold.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const MAIN = ['drawEdit', 'drawFit', 'drawMap', 'drawToolsBtn'];
/** The round buttons as seen, from the top: their ids; out: those not wholly on the plan (under the header, off its foot or sides); touching: those over another. */
const column = (page) => page.evaluate(() => { const W = document.getElementById('drawWrap').getBoundingClientRect();
  const B = [...document.querySelectorAll('.drwtools > button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map((b) => ({ id: b.id, r: b.getBoundingClientRect(), text: [...b.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).length })).sort((a, b) => a.r.top - b.r.top || b.r.left - a.r.left);
  return { ids: B.map((b) => b.id), out: B.filter((b) => b.r.top < W.top - 0.5 || b.r.bottom > W.bottom + 0.5 || b.r.left < W.left - 0.5 || b.r.right > W.right + 0.5).map((b) => b.id), small: B.filter((b) => b.r.width < 44 || b.r.height < 44).map((b) => b.id), words: B.filter((b) => b.text).map((b) => b.id),
    touching: B.filter((a) => B.some((b) => b !== a && a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5)).map((b) => b.id), at: Object.fromEntries(B.map((b) => [b.id, [Math.round(b.r.left), Math.round(b.r.top)]])),
    fold: (() => { const f = document.getElementById('drawToolsBtn'); return { open: f.getAttribute('aria-expanded'), say: f.getAttribute('aria-label'), icon: f.querySelector('use').getAttribute('href') }; })() }; });
const press = async (page, id) => { await page.click(`#${id}`); await N.wait(page, 350); };
/** Regenerate and Get the roads as they show where the project has a plan template and roads (made up here: neither is in this project). */
const withPlan = (page) => page.evaluate(() => { const g = document.getElementById('drawRegen'), r = document.getElementById('drawRoads'); g.hidden = false; r.hidden = false; g.classList.add('withrd'); });
const phone = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
const fine = (c, at) => assert.deepEqual([c.out, c.touching, c.small, c.words], [[], [], [], []], `${at}: ${JSON.stringify(c)}`);

test('1. a phone: Edit route, Fit, Map and the fold; it opens, closes and is remembered; each folded tool works; Street View still drags', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.PHONE412 }); await N.drawing(page);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#drawCef, #drawSpl, .drwtools .pdot').length), 0, 'no CEF plan or Splicing button in the column: they are the tabs');
  let c = await column(page); assert.deepEqual(c.ids, MAIN, 'closed to start with'); fine(c, 'closed'); const at = c.at; assert.deepEqual(c.fold, { open: 'false', say: 'Show more drawing tools', icon: '#i-tools' });
  await press(page, 'drawToolsBtn'); c = await column(page); assert.deepEqual(c.ids, ['drawSplit', 'drawInfoBtn', 'drawPeg', 'drawLabels', ...MAIN]); fine(c, 'open'); assert.deepEqual(MAIN.map((k) => c.at[k]), MAIN.map((k) => at[k]), 'those always shown stay where they are');
  assert.deepEqual(c.fold, { open: 'true', say: 'Hide more drawing tools', icon: '#i-chev' });

  /* each does what it did */
  const on = (id) => page.evaluate((i) => document.getElementById(i).getAttribute('aria-pressed'), id);
  await press(page, 'drawLabels'); assert.equal(await on('drawLabels'), 'false'); await press(page, 'drawLabels'); assert.equal(await on('drawLabels'), 'true');
  const i0 = await on('drawInfoBtn'); await press(page, 'drawInfoBtn'); assert.notEqual(await on('drawInfoBtn'), i0); await press(page, 'drawInfoBtn');
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="http"]'); if (a) { e.preventDefault(); window.__opened.push(a.href); } }, true); });
  const G = await page.evaluate(() => { const b = document.getElementById('drawPeg').getBoundingClientRect(), v = document.getElementById('drawCanvas').getBoundingClientRect(); return [b.left + 24, b.top + 24, v.left + v.width / 2, v.top + v.height / 2 + 40]; });
  await page.mouse.move(G[0], G[1]); await page.mouse.down(); await page.mouse.move(G[0] - 40, G[1] - 20, { steps: 4 }); await page.mouse.move(G[2], G[3], { steps: 6 }); assert.equal(await page.evaluate(() => !document.getElementById('svPeg').hidden), true, 'the little man in the hand'); await page.mouse.up(); await N.wait(page, 400);
  const O = await page.evaluate(() => window.__opened); assert.equal(O.length, 1, JSON.stringify(O)); assert.match(O[0], /map_action=pano&viewpoint=12\.\d+,122\.\d+/, 'Street View where he was let go');

  /* remembered: open after the app starts again, then closed after it is closed */
  await page.reload(); await N.until(page, () => !!window.__gesaaUp, null, 30); await N.wait(page, 900); await N.closeAll(page); await N.drawing(page); assert.equal((await column(page)).fold.open, 'true', 'remembered open');
  await press(page, 'drawToolsBtn'); assert.deepEqual((await column(page)).ids, MAIN); await N.closeAll(page); await N.drawing(page); assert.deepEqual((await column(page)).ids, MAIN, 'and closed');

  /* Edit route: its own column, no fold */
  await press(page, 'drawEdit'); await N.wait(page, 600); c = await column(page); assert.ok(!c.ids.includes('drawToolsBtn') && c.ids.includes('drawLabels') && c.ids.includes('drawPeg') && !c.ids.includes('drawInfoBtn'), `Edit route as before: ${c.ids}`);
  await press(page, 'drawEdit'); await N.wait(page, 600); assert.deepEqual((await column(page)).ids, MAIN, 'the fold as it was'); assert.deepEqual(errors, []); await ctx.close();
});

test('2. seven screens, the normal and the largest text, Regenerate and Get the roads there too: no round button under the tabs, off the plan or over another', async () => {
  await Promise.all([[412, 915], [360, 740], [915, 412], [740, 360], [820, 1180]].map(async ([w, h]) => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: phone(w, h) }); await N.drawing(page);
    for (const fs of [1, 1.45]) for (const open of [false, true]) {
      await page.evaluate((v) => document.documentElement.style.setProperty('--fs', String(v)), fs); if (((await column(page)).fold.open === 'true') !== open) await press(page, 'drawToolsBtn'); await N.wait(page, 200); await withPlan(page);
      const c = await column(page), s = `${w} x ${h}, text ${fs}, ${open ? 'open' : 'closed'}`; fine(c, s); assert.deepEqual([...c.ids].sort(), (open ? [...MAIN, ...(w < 700 ? ['drawSplit'] : []), 'drawInfoBtn', 'drawPeg', 'drawLabels', 'drawRegen', 'drawRoads'] : MAIN).slice().sort(), s);
    }
    assert.deepEqual(errors, []); await ctx.close();
  }));
  for (const vp of [{ width: 1280, height: 900 }, { width: 1280, height: 640 }]) {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: { viewport: vp } }); await N.capture(page); await N.drawing(page); await withPlan(page);
    const c = await column(page); fine(c, `a computer, ${vp.height}`); assert.deepEqual([...c.ids].sort(), ['drawEdit', 'drawFit', 'drawInfoBtn', 'drawLabels', 'drawMap', 'drawPeg', 'drawRegen', 'drawRoads'], 'a computer: all of them, no fold'); assert.deepEqual(errors, []); await ctx.close();
  }
});

test('3. folded: what Regenerate says still shows, clear of the buttons; when the preview could not be made Regenerate is there; a tutorial step on the little man opens the fold', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.PHONE412 }); await N.drawing(page);
  const say = (t, cls) => page.evaluate(([t, c]) => { document.getElementById('drawRegen').hidden = false; const b = document.getElementById('drawRegenT'); b.textContent = t; b.className = `drwbub ${c}`; const r = b.getBoundingClientRect(), e = document.getElementById('drawEdit').getBoundingClientRect(); return { on: b.checkVisibility({ visibilityProperty: true }), in: r.left >= 0 && r.right <= innerWidth, clear: r.right <= e.left, w: Math.round(r.width), regen: document.getElementById('drawRegen').checkVisibility({ visibilityProperty: true }) && document.getElementById('drawRegen').getBoundingClientRect().width >= 44 }; }, [t, cls]); // (read at once: this project has no template, so the app hides Regenerate again)
  let q = await say('Making the plan preview\u2026', ''); assert.deepEqual([q.on, q.in, q.clear, q.w > 100, q.regen], [true, true, true, true, false], JSON.stringify(q));
  q = await say('The plan preview could not be made: DEMO. Try Regenerate; if it fails again, export to see the reason.', 'fail'); assert.deepEqual([q.on, q.in, q.clear, q.regen], [true, true, true, true], `what it says to press is there: ${JSON.stringify(q)}`);
  await page.evaluate(() => { const b = document.getElementById('drawRegenT'); b.textContent = ''; b.className = 'drwbub'; document.getElementById('drawRegen').hidden = true; }); await N.closeAll(page);

  await page.evaluate(() => document.getElementById('tutorialBtn').click()); await N.wait(page, 400); await page.evaluate(() => document.querySelector('#tutList .tuttopic[data-topic="drawing"]').click()); await N.wait(page, 400);
  await page.evaluate(() => { const li = [...document.querySelectorAll('#tutSteps li')].find((x) => /little man/.test(x.textContent) && /see Street View/.test(x.textContent.replace(/[*]/g, ''))) || [...document.querySelectorAll('#tutSteps li')].find((x) => /drag the little man/.test(x.textContent)); [...li.querySelectorAll('button')].find((b) => b.textContent === 'Show me').click(); }); await N.wait(page, 700);
  await N.drawing(page); assert.ok(await N.until(page, () => document.getElementById('drawToolsBtn').getAttribute('aria-expanded') === 'true', null, 10), 'the fold opened for the step');
  assert.ok(await N.until(page, () => { const s = document.getElementById('tutSpot').getBoundingClientRect(), b = document.getElementById('drawPeg').getBoundingClientRect(); return s.width > 0 && Math.abs(s.left + s.width / 2 - b.left - b.width / 2) < 6 && Math.abs(s.top + s.height / 2 - b.top - b.height / 2) < 6; }, null, 10), 'the little man ringed');
  assert.deepEqual(errors, []); await ctx.close();
});
