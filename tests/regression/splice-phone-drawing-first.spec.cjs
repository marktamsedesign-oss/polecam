/* What the owner saw (23 Dec 2026, a photo of the phone): "on mobile, some info takes too much space of the splicing details. is there a better way?": over
   the splicing drawing a note of three lines, a dark label of two ("Detailed · As-Plan · View · / PDF: 3 sheets"), and the panel over the lower half of
   the screen: the drawing had a narrow strip left between them. Asked how, the owner chose "Drawing first".
   Found: 2026-12-23. Fixed in: Beta 7.70 / 2.45.71.
   The rule it guards: under 900 px the splicing page opens with its panel lowered to one row, its status (1 to do ▾) and the next step; a tap on its head, a
   pull or the status raises it, the next step opens its question. Each note over the drawing is one line (▾: a tap reads it all, another folds it again; no ▾
   when it is all there). The label is one short line: how many sheets the PDF takes, its (i) as before. The drawing has most of the screen, its round
   buttons clear of the panel, and away while the panel is raised over them. From 900 px nothing changed: the label's words, the panel at the side.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-phone-drawing-first.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const NOTE = 'SITE-0001: the CEF plan\'s riser pole is not a pole of the survey (none within 10 m), so its closure is on a pole of its own here, and the BOQ counts it from the CEF plan.';
const splice = async (page) => { await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow[data-spl] [data-spl="open"]').click()); const f = await N.splicePage(page); await N.wait(page, 600); return f; };
const note = async (page, fr, t) => { await fr.evaluate((s) => { window.AskPage.state.cefNote = s; window.AskPage.render(); }, t); await N.wait(page, 150); };
/** The page as seen: the panel, the note, the label, the drawing's free height (from under the label's line to the panel), the round buttons clear of it or not. */
const seen = (fr) => fr.evaluate(() => { const g = (id) => document.getElementById(id), r = (e) => e.getBoundingClientRect(), p = g('panel'), P = r(p), n = g('cefNote'), c = g('viewChip'), st = r(g('stage')), hd = g('pstat').firstElementChild, line = (e) => { const s = document.createRange(); s.selectNodeContents(e); return new Set([...s.getClientRects()].filter((q) => q.width > 1 && q.height > 6).map((q) => Math.round(q.top / 12))).size; };
  const T = [...document.querySelectorAll('.rtools .round')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
  return { c: ['peek', 'half', 'full'].find((k) => p.classList.contains(k)), h: Math.round(P.height), row: Math.round(r(hd).bottom) <= innerHeight && [...hd.querySelectorAll('button')].every((b) => r(b).bottom <= innerHeight + 0.5 && b.scrollWidth <= b.clientWidth + 1), note: n.hidden ? null : { h: Math.round(r(n).height), more: n.classList.contains('nmore'), cut: n.scrollWidth > n.clientWidth + 1, t: n.textContent },
    chip: { t: c.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(r(c).height), lines: line(c), out: r(c).right > innerWidth }, free: (P.top - st.top) / innerHeight, tools: T.length, clear: T.every((b) => r(b).bottom <= P.top + 0.5), next: ((g('pstat').querySelector('.next span') || {}).textContent || '') }; });

for (const [w, h] of [[360, 740], [412, 915]]) {
  test(`1. ${w} px: the drawing first; the panel, the notes and the label one row each; each opens when wanted`, async () => {
    const P = N.proj({}), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } }); const fr = await splice(page); await note(page, fr, NOTE);
    let s = await seen(fr); assert.equal(s.c, 'peek', 'the panel lowered'); assert.ok(s.h <= 100, `one row: ${s.h} px`); assert.ok(s.row, 'its status and the next step whole'); assert.equal(s.next, 'Where the work starts'); assert.ok(s.free > 0.6, `the drawing has most of the screen: ${s.free.toFixed(2)}`);
    assert.ok(s.note.h <= 40 && s.note.more && s.note.cut, `the note one line: ${JSON.stringify(s.note)}`); assert.equal(s.note.t, NOTE, 'all of it kept'); assert.match(s.chip.t, /^PDF: \d+ sheets? i$/); assert.ok(s.chip.h <= 40 && s.chip.lines === 1 && !s.chip.out, JSON.stringify(s.chip)); assert.ok(s.tools >= 4 && s.clear, 'the round buttons clear of the panel');

    await fr.click('#cefNote'); s = await seen(fr); assert.ok(s.note.h > 50 && !s.note.cut && s.note.more, `a tap: all of it: ${JSON.stringify(s.note)}`); assert.equal(await fr.evaluate(() => document.getElementById('cefNote').getAttribute('aria-expanded')), 'true'); await fr.click('#cefNote'); assert.ok((await seen(fr)).note.h <= 40, 'again: one line');
    await note(page, fr, 'A short note.'); s = await seen(fr); assert.deepEqual([s.note.more, s.note.cut], [false, false], 'nothing more to read: no arrow'); await note(page, fr, NOTE);
    await fr.click('#viewChip .ib'); await N.wait(page, 200); assert.match(await fr.evaluate(() => [...document.querySelectorAll('.poptx')].filter((x) => !x.hidden && x.getClientRects().length).map((x) => x.textContent).join()), /View: a tap selects a part/, 'its (i) as before'); await page.goBack(); await N.wait(page, 300);

    await fr.click('#missBtn'); await N.wait(page, 500); s = await seen(fr); assert.equal(s.c, 'half', 'the status: its list, the panel raised'); assert.ok(await fr.evaluate(() => !!document.querySelector('#missList').offsetParent)); assert.equal(s.tools, 0, 'the round buttons away under it'); await fr.click('#missBtn');
    const hd = await fr.evaluate(() => { const r = document.querySelector('#phead .grab').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 2]; }), box = await (await fr.frameElement()).boundingBox(); await page.touchscreen.tap(box.x + hd[0], box.y + hd[1]); await N.wait(page, 400); await fr.evaluate(() => { window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); }); await N.wait(page, 400);
    s = await seen(fr); assert.equal(s.c, 'peek'); await fr.click('#pstat .next'); await N.wait(page, 500); assert.notEqual((await seen(fr)).c, 'peek', 'the next step: its question, the panel raised');

    for (const fs of ['1.45', '1']) { await fr.evaluate((v) => { document.documentElement.style.setProperty('--fs', v); window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); window.UI.render(); }, fs); await N.wait(page, 450); s = await seen(fr); assert.ok(s.row && s.h <= 130, `text ${fs}: the row whole: ${JSON.stringify(s)}`); assert.ok(s.chip.lines === 1 && !s.chip.out && s.note.h <= 52, `text ${fs}: one line each: ${JSON.stringify(s)}`); }
    await N.answer(fr); await N.wait(page, 400); await fr.evaluate(() => { window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); window.UI.setView('det'); }); await N.wait(page, 500); s = await seen(fr); assert.match(s.chip.t, /^PDF: \d+ sheets? i$/, 'Detailed: the same'); assert.ok(s.row && s.free > 0.6, JSON.stringify(s)); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. a computer: as before: the label says which drawing, the purpose and View or Edit; the panel at the side; the note whole', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.DESK }); const fr = await splice(page); await note(page, fr, NOTE); const s = await seen(fr);
  assert.match(s.chip.t, /^Single line · As-Plan · View · PDF: \d+ sheets? i$/); assert.equal(s.chip.lines, 1); assert.deepEqual([s.note.more, s.note.cut], [false, false]); const p = await fr.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { w: r.width, right: Math.round(innerWidth - r.right), h: r.height / innerHeight }; });
  assert.ok(p.right === 0 && p.w >= 300 && p.w < 600 && p.h > 0.7, JSON.stringify(p)); assert.ok(s.tools >= 4); await page.setViewportSize({ width: 412, height: 860 }); await N.wait(page, 500); assert.equal((await seen(fr)).note.cut, true, 'made narrow: one line'); await page.setViewportSize({ width: 1280, height: 900 }); await N.wait(page, 500); assert.equal((await seen(fr)).note.cut, false, 'and wide again'); assert.deepEqual(errors, []); await ctx.close();
});
