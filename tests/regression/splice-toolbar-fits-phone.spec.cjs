/* What the owner saw: on a phone the splicing details' strip of tools scrolled sideways: Detailed, A3 sheets, Export, the Splicing panel and Start again were
   off the screen, and Start again, which clears the work, sat among the everyday tools.
   Found: 2026-12-23 (the owner's navigation list, gap 6). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: under 900 px the strip holds View and Edit, Add, Undo, Single line and Detailed, Export, the Splicing panel and More, all on the screen at
   360 px and up, at any text size, with nothing to scroll sideways. More (an icon over its word) opens Redo, Arrange, A3 sheets and Start again, which is last,
   red, and still asks first: the same buttons, with their ids, keys and hidden rules (view only: no Add, no Start again; Arrange with Detailed only). From
   900 px the strip is as it was, with no More; a screen turned or resized moves them. It fails if the strip ever scrolls sideways on a phone again.
   Changed on purpose in Beta 8.2 / 2.46.2 (the owner, 1 Jan 2027: "can you create a page ... that shows the whole splicings without slices"): one button more, Whole, beside A3 sheets on a computer and in More on a phone; a view-only project has it too. The strip still has to fit.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-toolbar-fits-phone.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const phone = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
const PHONE_ROW = ['View', 'Edit', 'Add', 'Undo', 'Single line', 'Detailed', 'Export', 'Splicing', 'More'], DESK_ROW = ['View', 'Edit', 'Add', 'Undo', 'Redo', 'Single line', 'Detailed', 'Whole', 'A3 sheets', 'Export', 'Splicing', 'Start again'];
const splice = async (page) => { await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow[data-spl] [data-spl="open"]').click()); const f = await N.splicePage(page); await N.wait(page, 500); return f; };
/** The strip as seen: its buttons' words, whether it can scroll, those not wholly on the screen, cut words, narrow ones, and buttons without an icon over the word. */
const row = (fr) => fr.evaluate(() => { const R = document.getElementById('drwRow'), B = [...R.querySelectorAll('button')].filter((b) => b.offsetParent), r = (b) => b.getBoundingClientRect(), nm = (b) => b.lastChild.textContent.trim();
  return { t: B.map(nm), scroll: R.scrollWidth > R.clientWidth + 0.5 || R.scrollLeft > 0, off: B.filter((b) => r(b).left < -0.5 || r(b).right > innerWidth + 0.5 || r(b).top < 0).map(nm), cut: B.filter((b) => b.scrollWidth > b.clientWidth + 1).map(nm), small: B.filter((b) => r(b).width < 30 || r(b).height < 44).map(nm),
    flat: B.filter((b) => { const i = b.querySelector('svg'); return !i || getComputedStyle(b).flexDirection !== 'column'; }).map(nm) }; });
/** More's list as seen: null (closed) or [[id, its words, can be pressed]…]. */
const more = (fr) => fr.evaluate(() => { const m = document.getElementById('moreMenu'); if (!m.offsetParent && getComputedStyle(m).display === 'none') return null; const r = m.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) return ['off the screen'];
  return [...m.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => [b.id, b.lastChild.textContent.trim(), !b.disabled]); });
const fits = (s, at) => assert.deepEqual([s.scroll, s.off, s.cut, s.small, s.flat], [false, [], [], [], []], `${at}: ${JSON.stringify(s)}`);

for (const [w, h] of [[360, 740], [412, 915]]) {
  test(`1. ${w} px: the strip fits, at the usual and the largest text; More holds the rest; Start again asks; view only`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: phone(w, h) }); const fr = await splice(page);
    for (const fs of ['1', '1.45', '1']) { await fr.evaluate((v) => document.documentElement.style.setProperty('--fs', v), fs); await N.wait(page, 150); const s = await row(fr); assert.deepEqual(s.t, PHONE_ROW, fs); fits(s, `${w} px, text ${fs}`); }
    assert.equal(await more(fr), null); await fr.click('#moreBtn'); await N.wait(page, 250); assert.deepEqual(await more(fr), [['redoBtn', 'Redo', false], ['arrBtn', 'Arrange', true], ['wholeBtn', 'Whole', true], ['sheetsBtn', 'A3 sheets', true], ['resetBtn', 'Start again', true]], 'Single line, begun before 7.71: Arrange puts its rows whole on the sheets');
    await page.goBack(); await N.wait(page, 300); assert.equal(await more(fr), null, 'the phone\'s Back closes the list'); assert.deepEqual(await N.sheets(page), ['projects', 'spliceSheet'], 'not the page');
    await fr.click('[data-view="det"]'); await N.wait(page, 400); fits(await row(fr), 'Detailed'); await fr.click('#moreBtn'); await N.wait(page, 250); assert.deepEqual((await more(fr)).map((x) => x[0]), ['redoBtn', 'arrBtn', 'wholeBtn', 'sheetsBtn', 'resetBtn'], 'Detailed: Arrange too, Start again last');
    assert.ok(await fr.evaluate(() => { const c = getComputedStyle(document.getElementById('resetBtn')).color.match(/\d+/g).map(Number); return c[0] > 180 && c[1] < 90 && c[2] < 90; }), 'red');
    await fr.click('#resetBtn'); await N.wait(page, 400); assert.equal(await more(fr), null); assert.match(await fr.evaluate(() => (document.getElementById('ovl').hidden ? '' : document.getElementById('ovl').textContent)), /^Start again\?Start the splicing details of .* again\?/, 'asked first');
    await page.goBack(); await N.wait(page, 300); assert.equal(await fr.evaluate(() => window.AskPage.state.A.start), N.S1, 'nothing cleared');

    /* the same buttons: Undo, then Redo in More, and its key */
    const n = () => fr.evaluate(() => window.AskPage.state.A.count); await fr.evaluate(() => { window.UIpanel.qAct('count', '6'); }); await N.wait(page, 300); assert.equal(+(await n()), 6); await fr.click('#undoBtn'); await N.wait(page, 200); assert.equal(+(await n()), 12);
    await fr.click('#moreBtn'); await N.wait(page, 200); assert.deepEqual((await more(fr))[0], ['redoBtn', 'Redo', true]); await fr.click('#redoBtn'); await N.wait(page, 200); assert.equal(+(await n()), 6); assert.equal(await more(fr), null);
    await fr.click('#undoBtn'); await N.wait(page, 200); await fr.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true, bubbles: true }))); await N.wait(page, 200); assert.equal(+(await n()), 6, 'Ctrl+Y');
    await fr.click('#moreBtn'); await N.wait(page, 200); await fr.click('#sheetsBtn'); await N.wait(page, 600); assert.equal(await fr.evaluate(() => document.getElementById('ovl').hidden), false, 'A3 sheets opens'); await page.goBack(); await N.wait(page, 300);

    await fr.evaluate(() => { window.AskPage.state.viewOnly = 'demo'; window.AskPage.render(); }); await N.wait(page, 200); let s = await row(fr); assert.deepEqual(s.t, PHONE_ROW.filter((x) => x !== 'Add')); fits(s, 'view only');
    await fr.click('#moreBtn'); await N.wait(page, 200); assert.deepEqual((await more(fr)).map((x) => x[0]), ['redoBtn', 'wholeBtn', 'sheetsBtn'], 'view only: no Arrange, no Start again'); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. a computer: the strip as it was; a window made narrow and wide again moves them, and back', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.DESK }); const fr = await splice(page);
  const all = () => fr.evaluate(() => [...document.querySelectorAll('#drwRow > *:not([hidden])')].map((x) => x.id || x.className)), ids = await all(), ROW = ['vseg', 'ibw addw', 'rsep', 'undoBtn', 'redoBtn', 'rsep', 'vseg v2', 'rsep', 'wholeBtn', 'sheetsBtn', 'exportBtn', 'panelBtn', 'resetBtn'];
  /* (beta 7.71: the single line of a splicing kept by an earlier version has something to arrange: Arrange is there until it is pressed) */
  assert.deepEqual(ids, [...ROW.slice(0, 7), 'arrBtn', ...ROW.slice(7)]); fits(await row(fr), 'a computer, with Arrange'); await fr.click('#arrBtn'); await N.wait(page, 400); assert.deepEqual(await all(), ROW);
  let s = await row(fr); assert.deepEqual(s.t, DESK_ROW); fits(s, 'a computer'); await fr.click('[data-view="det"]'); await N.wait(page, 400); s = await row(fr); assert.deepEqual(s.t, [...DESK_ROW.slice(0, 7), 'Arrange', ...DESK_ROW.slice(7)]);
  await page.setViewportSize({ width: 412, height: 860 }); await N.wait(page, 500); s = await row(fr); assert.deepEqual(s.t, PHONE_ROW); fits(s, 'made narrow'); await fr.click('#moreBtn'); await N.wait(page, 200); assert.equal((await more(fr)).length, 5);
  await page.setViewportSize({ width: 1280, height: 900 }); await N.wait(page, 500); assert.equal(await more(fr), null); s = await row(fr); assert.deepEqual(s.t, [...DESK_ROW.slice(0, 7), 'Arrange', ...DESK_ROW.slice(7)], 'in their places again'); assert.deepEqual(errors, []); await ctx.close();
});
