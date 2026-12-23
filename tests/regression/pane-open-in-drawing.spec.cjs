/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/pane-open-in-drawing.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B12): the pencil on a task row, and Open in Drawing in its ⋯, make that task the open one and open the Drawing on
   it, with tabs in its header: Plan, CEF plan and Splicing (the last two only for the survey kinds that have them). Open CEF plan and Open
   splicing in the ⋯ open those of that task, only for those kinds (a PAT has none of them, nor a pencil). While a cable is being drawn it is
   blocked ("Finish the cable first"). Back from the Drawing: the task stays the open one and the ticked tasks stay as they were. A tick is not
   a pencil: ticking never opens. Phone and computer. No page errors. Uses isolated browser profiles and a local HTTP server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fsp = require('node:fs/promises');
const path = require('node:path');
const A = require('./_app.cjs');

const SHOTS = process.env.SHOTS_DIR || '';
let env;
before(async () => { env = await A.start(); });
after(async () => { if (env) await env.stop(); });

const F = 'DEMODRW_S41_PLA41_HOTEL';
const SF = [['Project Name', 'DEMODRW'], ['Serial Number', 'S41'], ['PLA ID', 'PLA41'], ['Site name', 'HOTEL']];
const N = { plan: `${F}_ASPLAN`, built: `${F}_ASBUILT`, pat: `${F}_PAT` };
const OTHER = 'DEMO OTHER SURVEY';
function data() {
  const surv = (name, tag, la, purpose) => { const recs = A.poles(name, 3, { tag, la }).map((r, i) => (i === 0 && purpose === 'As-plan' ? { ...r, element: 'Site', poleId: 'DEMO SITE HOTEL' } : r)); return { recs, meta: { mode: 'survey', purpose, siteFields: SF, territory: 'T7', links: A.row(recs) } }; };
  return {
    [N.plan]: surv(N.plan, 'dwpln', 7.1046, 'As-plan'),
    [N.built]: surv(N.built, 'dwblt', 7.1050, 'As-built'),
    [N.pat]: { recs: A.poles(N.pat, 1, { tag: 'dwpat', la: 7.1054 }).map((r) => ({ ...r, status: undefined, details: [], defs: [] })), meta: { mode: 'acceptance', stage: 'PAT', siteFields: SF, territory: 'T7' } },
    [OTHER]: { recs: A.poles(OTHER, 1, { tag: 'dwoth', la: 7.30 }), meta: { mode: 'survey', purpose: 'As-plan' } },
  };
}
const PHONE = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true };
async function open(dev) {
  const o = await env.open({ projects: data(), project: OTHER, dev: dev || PHONE });
  await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  return o;
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
async function openProjects(page) { await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button')].map((b) => b.textContent)));
async function menuPick(page, label) { await until(page, () => !document.getElementById('pfMenu').hidden, null, 10); await page.evaluate((l) => { const b = [...document.querySelectorAll('#pfMenu button')].find((x) => x.textContent === l); if (!b) throw new Error(`no ${l}`); b.click(); }, label); await page.waitForTimeout(300); }
async function taskMenu(page, name) { await page.click(`#taskList button.tmtool.pfmove[aria-label="More ${name}"]`); await page.waitForTimeout(250); return menu(page); }
async function menuEsc(page) { await page.evaluate(() => { const b = document.querySelector('#pfMenu button'); if (b) b.focus(); }); await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
const shown = (page) => page.evaluate(() => Object.keys(window.__polecam.S.pane.show || {}).filter((k) => window.__polecam.S.pane.show[k]).sort());
const tabs = (page) => page.evaluate(() => { const t = document.getElementById('drwTabs'); return t.hidden ? null : [...t.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => `${b.textContent}${b.getAttribute('aria-selected') === 'true' ? '*' : ''}`); });
const state = (page) => page.evaluate(() => ({ project: window.__polecam.S.project, drawing: !document.getElementById('drawing').hidden, cef: !document.getElementById('cefSheet').hidden, splice: !document.getElementById('spliceSheet').hidden }));

test('a phone: the pencil opens that task\'s Drawing with its tabs; back keeps it open and the ticks; Open CEF plan and Open splicing; none for a PAT; blocked while a cable is drawn', async () => {
  const { ctx, page, errors } = await open();
  try {
    await openProjects(page);
    await page.click(`#taskList .taskcard[data-name="${N.built}"] input.pf-tk`); await page.waitForTimeout(300);
    assert.deepEqual(await shown(page), [N.built]); assert.equal((await state(page)).project, OTHER, 'the tick opens nothing');
    assert.equal(await page.evaluate((n) => !!document.querySelector(`#taskList .taskcard[data-name="${n}"] .pf-draw`), N.pat), false, 'a PAT: no pencil');
    await page.click(`#taskList .taskcard[data-name="${N.plan}"] .pf-draw`);
    await until(page, () => !document.getElementById('drawing').hidden, null, 20); await page.waitForTimeout(600);
    let s = await state(page); assert.equal(s.project, N.plan, 'the pencil: that task the open one'); assert.equal(s.drawing, true, 'its Drawing');
    assert.deepEqual(await tabs(page), ['Plan*', 'CEF plan', 'Splicing'], 'the tabs, Plan on');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('drawTitle')).display), 'none', 'the tabs in the title\'s place');
    const fit = await page.evaluate(() => { const r = document.getElementById('drwTabs').getBoundingClientRect(); return r.right <= innerWidth && r.height >= 40; }); assert.equal(fit, true, 'the tabs fit the phone');
    await shot(page, 'pencil-phone');
    // the CEF plan tab: that task's site pins and their CEF plans; Add opens its CEF plan over the Drawing; back comes to the Drawing
    await page.evaluate(() => document.querySelector('#drwTabs [data-tab="cef"]').click()); await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('drawCefMenu').hidden, [...document.querySelectorAll('#drawCefList .cefrow > span')].map((x) => x.firstChild.textContent)]), [false, ['DEMO SITE HOTEL']], 'its site pins, each with its CEF plan');
    await page.evaluate(() => document.querySelector('#drawCefList [data-cef="open"]').click());
    await until(page, () => !document.getElementById('cefSheet').hidden, null, 20);
    assert.equal((await state(page)).project, N.plan);
    await page.goBack(); await page.waitForTimeout(700);
    for (let i = 0; i < 3 && (await state(page)).cef; i++) { await page.goBack(); await page.waitForTimeout(500); }
    s = await state(page); assert.deepEqual([s.cef, s.drawing], [false, true], 'back: the Drawing again');
    // back from the Drawing: the task stays the open one; the ticks as they were; the tabs gone
    await A.closeAll(page);
    s = await state(page); assert.deepEqual([s.project, s.drawing], [N.plan, false]);
    assert.deepEqual(await shown(page), [N.built], 'the ticks as they were');
    assert.equal(await page.evaluate(() => document.getElementById('drwTabs').hidden), true, 'the tabs go with the Drawing');
    // the Drawing from its own button: the same tabs (changed on purpose in Beta 7.69 / 2.45.70, the owner's navigation list, gap 3: until then none; see plan-tabs-on-every-drawing.spec.cjs)
    await page.evaluate(() => document.getElementById('drawBtn').click()); await until(page, () => !document.getElementById('drawing').hidden, null, 20);
    assert.deepEqual(await tabs(page), ['Plan*', 'CEF plan', 'Splicing'], 'the Drawing button: the tabs too'); await A.closeAll(page);
    // the ⋯: Open CEF plan and Open splicing open those of that task (another task open first, so this one has its row)
    await A.openProject(page, OTHER);
    await openProjects(page);
    let M = await taskMenu(page, N.plan);
    assert.ok(M.includes('Open CEF plan'), JSON.stringify(M));
    await menuPick(page, 'Open CEF plan');
    await until(page, () => !document.getElementById('drawing').hidden && !document.getElementById('drawCefMenu').hidden, null, 20);
    assert.deepEqual(await tabs(page), ['Plan*', 'CEF plan', 'Splicing'], 'Open CEF plan: its Drawing with its site pins\' CEF plans');
    await A.closeAll(page); await openProjects(page);
    M = await taskMenu(page, N.built);
    for (const t of ['Open in Drawing', 'Open CEF plan', 'Open splicing']) assert.ok(M.includes(t), `an As-Built: ${t}`);
    await menuPick(page, 'Open splicing');
    await until(page, () => !document.getElementById('spliceSheet').hidden, null, 30);
    assert.equal((await state(page)).project, N.built, 'its splicing, the task opened');
    await A.closeAll(page);
    await openProjects(page);
    M = await taskMenu(page, N.pat);
    for (const t of ['Open in Drawing', 'Open CEF plan', 'Open splicing']) assert.ok(!M.includes(t), `a PAT: no ${t}`);
    await menuEsc(page);
    // while a cable is drawn: blocked
    await A.closeAll(page);
    await page.evaluate(() => document.getElementById('routeBtn').click()); await page.waitForTimeout(500);
    await openProjects(page);
    assert.equal(await page.evaluate((n) => document.querySelector(`#taskList .taskcard[data-name="${n}"] .pf-draw`).disabled, N.plan), true, 'the pencil disabled while a cable is drawn');
    await taskMenu(page, N.plan); await menuPick(page, 'Open in Drawing'); await page.waitForTimeout(400);
    s = await state(page); assert.deepEqual([s.project, s.drawing], [N.built, false], 'not opened');
    assert.ok((await A.said(page)).some((t) => /^Finish the cable first/.test(t)), JSON.stringify(await A.said(page)));
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a computer: the pencil in the pane opens that task\'s Drawing with its tabs; back keeps the task open and the ticks', async () => {
  const { ctx, page, errors } = await open({ viewport: { width: 1366, height: 900 } });
  try {
    await page.waitForSelector('#ppRows .pf-row', { timeout: 20000 });
    await page.click(`#ppRows .pp-row[data-name="${N.pat}"] input.pf-tk`); await page.waitForTimeout(300);
    assert.deepEqual(await shown(page), [N.pat]);
    const pen = `#ppRows .pp-row[data-name="${N.built}"] .pf-draw`;
    assert.equal(await page.evaluate((q) => !!document.querySelector(q), pen), true, 'the pane\'s pencil');
    await page.hover(`#ppRows .pp-row[data-name="${N.built}"]`); await page.click(pen);
    await until(page, () => !document.getElementById('drawing').hidden, null, 20); await page.waitForTimeout(600);
    let s = await state(page); assert.deepEqual([s.project, s.drawing], [N.built, true]);
    assert.deepEqual(await tabs(page), ['Plan*', 'CEF plan', 'Splicing']);
    await shot(page, 'pencil-computer');
    await page.evaluate(() => document.querySelector('#drwTabs [data-tab="splice"]').click());
    await until(page, () => !document.getElementById('spliceSheet').hidden, null, 30);
    await A.closeAll(page);
    s = await state(page); assert.deepEqual([s.project, s.drawing, s.splice], [N.built, false, false], 'back: the task still open');
    const sh = await shown(page);
    assert.ok(sh.includes(N.pat), 'the ticked task still shown'); assert.ok(sh.every((n) => [N.pat, OTHER].includes(n)), `and nothing else ticked by the pencil (the task left before stays shown, as the pane's Open does): ${sh}`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
