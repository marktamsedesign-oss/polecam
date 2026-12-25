/* What the owner saw: the badge beside the project's name (the top bar, Projects, the list of tasks) said SURVEY for an As-Plan, an As-Built, an Audit and a
   CEF-Plan alike, so an As-Built looked like the As-Plan it was made from; only the splicing page said which. A new task's title repeated the task's word.
   Found: 2026-12-23 (the owner's navigation list, gap 7). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: a survey task's badge says AS-PLAN, AS-BUILT (green, as on the splicing page), AUDIT or CEF-PLAN, in the top bar, on Projects, in its
   list and in the Projects pane of a computer; PAT, CLEANUP and FAT keep their words and colours. Beside the badge a task named by the New project form shows
   its site only, a second task of its kind with its number, and its full name on hover; a task with a name of its own keeps it. With no project there is no
   badge. It fails if a survey task reads SURVEY again.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/badge-says-purpose.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const F = 'PLA_DEMO_0701_DEMOSITE INDIA', WHITE = 'rgb(255, 255, 255)', GREEN = 'rgb(43, 138, 62)', NAVY = /^rgb\((\d+), (\d+), (\d+)\)$/;
const acc = (stage) => (b) => { b.meta.mode = 'acceptance'; b.meta.stage = stage; delete b.meta.purpose; b.recs.forEach((r) => { r.kind = 'acceptance'; r.defs = []; }); };
/* name, purpose, its badge, its background, its title beside the badge */
const T = [['DEMO OWN NAME', 'As-plan', 'AS-PLAN', WHITE, 'DEMO OWN NAME'], [`${F}_ASBUILT`, 'As-built', 'AS-BUILT', GREEN, 'DEMOSITE INDIA'], [`${F}_ASBUILT2`, 'As-built', 'AS-BUILT', GREEN, 'DEMOSITE INDIA (2)'], [`${F}_AUDIT`, 'Audit', 'AUDIT', WHITE, 'DEMOSITE INDIA'], [`${F}_CEFPLAN`, 'CEF-plan', 'CEF-PLAN', WHITE, 'DEMOSITE INDIA'],
  [`${F}_PAT`, 'PAT', 'PAT', 'rgb(255, 212, 59)', 'DEMOSITE INDIA'], ['DEMO CLEANING', 'Cleanup', 'CLEANUP', 'rgb(255, 169, 77)', 'DEMO CLEANING'], ['DEMO FINAL', 'FAT', 'FAT', 'rgb(105, 219, 124)', 'DEMO FINAL']];
const all = () => N.set(...T.map(([name, p], i) => N.proj({ name, tag: `t${i}`, purpose: p, plans: [], edit: (b) => { b.meta.site = 'PLA_DEMO_0701_DEMOSITE INDIA'; b.meta.siteFields = [['Site name', 'DEMOSITE INDIA']]; b.recs = b.recs.slice(0, 4); b.meta.links = []; b.meta.fibers = []; delete b.meta.cef; if (['PAT', 'Cleanup', 'FAT'].includes(p)) acc(p)(b); } })));
/** The badge and the title: of the top bar and of Projects, as seen. */
const bar = (page, b, t) => page.evaluate(([bi, ti]) => { const x = document.getElementById(bi), n = document.getElementById(ti), r = x.getBoundingClientRect(), c = getComputedStyle(x); return { b: x.textContent, bg: c.backgroundColor, ink: c.color, t: n.textContent, hover: n.title, whole: r.width > 0 && r.left >= 0 && r.right <= innerWidth && x.scrollWidth <= x.clientWidth + 1 && x.getClientRects().length === 1 }; }, [b, t]);

for (const [dev, D, desk] of [['a phone', N.PHONE412, false], ['a computer', N.DESK, true]]) {
  test(`1. ${dev}: each task's badge in the top bar, on Projects and in the list${desk ? ', and in the Projects pane' : ''}`, async () => {
    const { ctx, page, errors } = await N.open(env, { projects: all(), dev: D });
    for (const [name, , word, bg, title] of T) {
      await N.openProject(page, name); let s = await bar(page, 'modeBadge', 'projectName'); assert.deepEqual([s.b, s.bg, s.t, s.hover, s.whole], [word, bg, title, name, true], `top bar: ${JSON.stringify(s)}`); if (word === 'AS-BUILT') assert.equal(s.ink, WHITE); else assert.match(s.ink, NAVY);
      await page.evaluate(() => document.getElementById('projectBtn').click()); await N.wait(page, 400); s = await bar(page, 'projBadge', 'curName'); assert.deepEqual([s.b, s.bg, s.t, s.hover, s.whole], [word, bg, title, name, true], `Projects: ${JSON.stringify(s)}`);
      const L = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#taskList .task')].map((x) => { const b = x.querySelector('.badge.cat'); return [x.dataset.name, [b.textContent, getComputedStyle(b).backgroundColor]]; })));
      assert.deepEqual(L, Object.fromEntries(T.filter((x) => x[0] !== name).map((x) => [x[0], [x[2], x[3]]])), 'the list: every other task'); await N.closeAll(page);
    }
    if (desk) { const M = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#ppRows .pp-row')].filter((r) => r.dataset.name).map((r) => [r.dataset.name, r.querySelector('.pp-meta > span').textContent]))); for (const [name, , word] of T) if (name in M) assert.equal(M[name], word, `the pane: ${name}`); assert.ok(Object.keys(M).length, 'rows in the pane'); }
    assert.equal(await page.evaluate(() => /\bSURVEY\b/.test([...document.querySelectorAll('.badge')].map((b) => b.textContent).join(' '))), false); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. a small phone at the largest text: the badge whole and the name still read', async () => {
  const [a] = T.slice(1), { ctx, page, errors } = await N.open(env, { projects: N.set(N.proj({ name: a[0], purpose: 'As-built' })), dev: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } });
  for (const fs of ['1', '1.45']) { await page.evaluate((v) => document.documentElement.style.setProperty('--fs', v), fs); await N.wait(page, 200); const s = await bar(page, 'modeBadge', 'projectName'); assert.deepEqual([s.b, s.whole], ['AS-BUILT', true], fs); assert.ok(await page.evaluate(() => document.getElementById('projectName').getBoundingClientRect().width >= 40), `${fs}: the name has room`); }
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. no project yet: no badge', async () => {
  const { ctx, page, errors } = await N.open(env, { projects: N.set() }); assert.match(await page.evaluate(() => document.getElementById('projectName').textContent), /^No project/);
  assert.equal(await page.evaluate(() => document.getElementById('modeBadge').getBoundingClientRect().width), 0, 'no project: no badge'); assert.deepEqual(errors, []); await ctx.close();
});
