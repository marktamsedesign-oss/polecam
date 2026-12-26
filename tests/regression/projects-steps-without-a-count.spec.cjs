/* Regression test (the owner's interface prompt, fix 26, pick J). What the user saw: Projects said "2 of 7 steps done · show steps"; the owner had already taken step counts off the map.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: the bar stays, with "Show steps" or "Hide steps"; the count is in the button's aria-label, for screen readers. The list of the steps, and the next one marked, are as they were.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/projects-steps-without-a-count.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('no count to read; the bar, the steps and the aria-label', { timeout: 90000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev: U.P390, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await R.closeAll(page); await page.evaluate(() => { window.__polecam.S.tmSteps = false; document.getElementById('projectBtn').click(); }); await page.waitForTimeout(600); const st = () => page.evaluate(() => { const b = document.getElementById('tmStepsBtn'); return { t: b.textContent.replace(/\s+/g, ' ').trim(), a: b.getAttribute('aria-label') || '', w: document.getElementById('tmBar').style.width, open: !document.getElementById('wfSteps').hidden, exp: b.getAttribute('aria-expanded'), all: document.getElementById('projects').innerText }; });
    let s = await st(); assert.equal(s.t, 'Show steps'); assert.ok(!/\b\d+ of \d+\b(?! ports)/.test(s.all.split('\n').filter((l) => /step/i.test(l)).join('\n')), 'no "of 7" to read'); const m = /^(\d+) of (\d+) steps done: show the steps$/.exec(s.a); assert.ok(m, s.a); assert.equal(s.w, `${Math.round(m[1] / m[2] * 100)}%`, 'the bar as before'); assert.deepEqual([s.open, s.exp], [false, 'false']);
    await page.click('#tmStepsBtn'); await page.waitForTimeout(300); s = await st(); assert.equal(s.t, 'Hide steps'); assert.match(s.a, /hide the steps$/); assert.deepEqual([s.open, s.exp], [true, 'true']); const L = await page.evaluate(() => { const e = document.getElementById('wfSteps'); return [e.children.length || e.querySelectorAll('*').length, !!e.querySelector('.next, .now, [aria-current]')]; }); assert.ok(L[0] >= +m[2], `the list of the steps: ${L}`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
