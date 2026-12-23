/* Shared by the navigation regression tests (Beta 7.69): made-up projects of a survey with the plans made from it, on a phone (412 x 915) and a
   computer (1280 x 900). Not a test itself. Every name, number and place is made up (tests/splice-cef-fixture.cjs: MAPLE HILL, a new tower site, and
   CEDAR POINT, an existing one, joined by one 24C cable on five poles; here with a closure on a pole and an ODF, so that every step of the
   route is done). */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const A = require('./_app.cjs');
const CF = require('../splice-cef-fixture.cjs');

const PHONE = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true }, DESK = { viewport: { width: 1280, height: 900 } };
const clone = (x) => JSON.parse(JSON.stringify(x));
const BASE = CF.build();
const S1 = 'cfsite01', S2 = 'cfsite02', P3 = 'cftp03';
/** The made-up project. o: { name, purpose ('As-plan' when not given), plans: the CEF plans it has (both when not given: [] none), splice2: saved splicing
    work, cables: false (no route), edit(b) }. The ids are the same in each: one project of these on a phone at a time, or o.tag before each id. */
function proj(o) {
  o = o || {}; let b = clone(BASE); const at = b.recs.find((r) => r.id === P3), s2 = b.recs.find((r) => r.id === S2);
  b.recs.push({ ...at, id: 'cfcl01', element: 'Closure', poleId: 'CL-0701', poleType: undefined, boq: undefined }, { ...s2, id: 'cfodf1', element: 'ODF', poleId: 'ODF-0701', siteKind: undefined });
  b.meta.links.push([S2, 'cfodf1', 'F24']);
  b.meta.purpose = o.purpose || 'As-plan'; const keep = o.plans || ['cefmpl01', 'cefcdr02']; b.meta.cef.plans = b.meta.cef.plans.filter((p) => keep.includes(p.id));
  if (o.splice2) b.meta.splice2 = clone(o.splice2); if (o.cables === false) { b.meta.links = []; b.meta.fibers = []; }
  if (o.edit) o.edit(b);
  if (o.tag) b = JSON.parse(JSON.stringify(b).replace(/"(cf(?:site|tp|cl|odf)\d+)"/g, (_, i) => `"${o.tag}${i}"`));
  const name = o.name || b.name; b.recs.forEach((r) => { r.project = name; });
  return { name, recs: b.recs, meta: b.meta };
}
/** { name: { recs, meta } } of the projects given, as _app.cjs opens them. */
const set = (...L) => Object.fromEntries(L.map((p) => [p.name, { recs: p.recs, meta: p.meta }]));
const wait = (page, ms) => page.waitForTimeout(ms);
/** Waited for: f in the page, true within s seconds. */
async function until(page, f, arg, s) { for (let i = 0; i < (s || 20) * 10; i++) { if (await page.evaluate(f, arg)) return true; await wait(page, 100); } return false; }
/** A page of the plans (/splice\.html/ or /cef\.html/) once it is ready: its frame. */
async function frame(page, re, ready) {
  for (let i = 0; i < 300; i++) { const f = page.frames().find((x) => re.test(x.url())); if (f && await f.evaluate(ready).catch(() => false)) return f; await wait(page, 100); }
  throw new Error(`${re} did not open: ${page.frames().map((x) => x.url()).join(', ')}`);
}
const splicePage = (page) => frame(page, /splice\.html/, () => !!(window.UIpanel && window.AskPage && window.AskPage.state && window.AskPage.state.ctx));
const cefPage = (page) => frame(page, /cef\.html/, () => !!(window.CEF && window.CEF.ready() && document.getElementById('bDone') && document.getElementById('bDone').offsetParent));
/** The splicing questions answered as a user does on its panel: MAPLE HILL to CEDAR POINT, 12 fibers. begun: the first is answered already. */
const answer = (fr, begun) => fr.evaluate((b) => { const U = window.UIpanel; if (!b) U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }, !!begun);
/** Saved splicing work, all answered as answer() does, as the app keeps it (meta.splice2): ready. */
const SAVED = { v: 2, A: { v: 1, start: S1, started: true, off: {}, to: [S2], later: [], toDone: true, count: 12, counts: {}, countDone: true, size: {}, split: {}, testedDone: false, live: {}, tubes: {}, draft: { live: {}, tubes: {} }, legs: {}, ids: {}, coords: {}, locked: false, tfpt: {} },
  D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest' }, at: '2026-12-02T03:00:00.000Z', by: 'Juan Demo', o: 'demo-phone', made: '2026-12-02T03:00:00.000Z' };
/** The steps on the Projects screen (opened when it is not): [{ t (title), s (its line), done, now (the next one) }]. */
async function steps(page) {
  await page.evaluate(() => { if (document.getElementById('projects').hidden) document.getElementById('projectBtn').click(); }); await wait(page, 500);
  return page.evaluate(() => [...document.querySelectorAll('#wfSteps .step')].map((s) => ({ t: s.querySelector('.t b').textContent, s: s.querySelector('.t span').textContent, done: s.classList.contains('done'), now: s.classList.contains('now') })));
}
/** A computer's Capture view (it opens in the Globe view, which has no strip): the small camera, as a user does. On a phone: nothing to do. */
async function capture(page) {
  if (!(await page.evaluate(() => document.body.classList.contains('gg-on')))) return;
  await page.click('#captureBtn'); await until(page, () => document.body.classList.contains('gg-cap'), null, 5); await wait(page, 300);
}
/** The sheet on top (its id), '' none. */
const top = (page) => page.evaluate(() => { const L = [...document.querySelectorAll('section.sheet')].filter((s) => !s.hidden); return L.length ? L.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).pop().id : ''; });
/** The Drawing opened from the bottom bar (its own button), as most users open it. */
async function drawing(page) { await page.evaluate(() => document.getElementById('drawBtn').click()); if (!(await until(page, () => !document.getElementById('drawing').hidden, null, 20))) throw new Error('the Drawing did not open'); await wait(page, 700); if (await page.evaluate(() => !document.getElementById('askBox').hidden)) { await page.evaluate(() => { const b = document.querySelector('#askBox .askx') || [...document.querySelectorAll('#askBox button')].pop(); b.click(); }); await wait(page, 300); } }
/** The made-up plan template (with its blocks) on the device: the Drawing shows the plan's preview, with View and Edit. */
async function template(page) {
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; S.exp = { ...(S.exp || {}), dxfMode: 'tpl' }; S.drwGuideOff = true; window.__polecam.persist();
  }, fs.readFileSync(path.resolve(__dirname, '..', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'));
}
/** Until the plan's preview is shown and none is being made. */
const planShown = async (page) => { if (!(await until(page, () => { const s = window.__polecam.drwPlan(); return !!(s && s.on && !s.busy); }, null, 60))) throw new Error('no plan preview'); await wait(page, 400); };
/** The Drawing's card of what is tapped: null (none), else { t: its first line, b: its buttons as seen, open: Details open, info: the line under it, plain:
    the line alone, in: the card on the plan, clear of the round tools, and each button whole in it (reached by scrolling when the text is large) }. */
const card = (page) => page.evaluate(() => { const K = document.getElementById('drawCard'); if (!K.offsetParent) return null; const r = K.getBoundingClientRect(), W = document.getElementById('drawWrap').getBoundingClientRect(), B = [...K.querySelectorAll('.dcrow button')].filter((x) => x.offsetParent), T = [...document.querySelectorAll('.drwtools>button')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect());
  return { t: document.getElementById('drawCardT').textContent, b: B.map((x) => x.textContent), open: document.getElementById('drawCardMore').open, info: document.getElementById('drawInfo').textContent, plain: K.classList.contains('plain'),
    in: r.left >= W.left && r.right <= W.right && r.top >= W.top && r.bottom <= W.bottom + 0.5 && T.every((t) => t.left >= r.right || t.bottom <= r.top || t.top >= r.bottom) && B.every((x) => { const q = x.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && x.scrollWidth <= x.clientWidth + 1 && (q.bottom <= r.bottom || K.scrollHeight > K.clientHeight); }) }; });
/** Where the Drawing looks, and View or Edit. */
const look = (page) => page.evaluate(() => { const v = window.__polecam.drawView(), M = window.__polecam.drwMode(); return { x: Math.round(v.cx * 10), y: Math.round(v.cy * 10), sc: Math.round(v.sc * 1000), mode: M ? M.mode : '' }; });
/** The ID of the record whose form is open, as shown (its prefix and its number). */
const recId = (page) => page.evaluate(() => document.getElementById('poleId').value); // (the page's own reading: with the prefix, which is a button beside the field)
/** The tabs of the Drawing (page) or of a plan's page (its frame): [{ t, on, dot: 'ok' | 'miss' | '', w (its height), say }]; null: none shown. */
const tabs = (f) => f.evaluate(() => { const T = document.getElementById('drwTabs') || document.getElementById('planTabs'); if (!T || !T.offsetParent) return null;
  return [...T.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const d = b.querySelector('.pdot'), c = d && getComputedStyle(d).display !== 'none' ? (d.classList.contains('ok') ? 'ok' : d.classList.contains('miss') ? 'miss' : '') : '', r = b.getBoundingClientRect(), s = b.querySelector('span') || b;
    return { t: b.textContent, on: b.getAttribute('aria-selected') === 'true', dot: c, h: Math.round(r.height), say: b.getAttribute('aria-label') || '', cut: s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).display !== 'inline', out: r.left < -0.5 || r.right > innerWidth + 0.5 }; }); });
/** The tabs in short: ['Plan*', 'CEF plan ok', 'Splicing miss']. */
const tabsSay = async (f) => { const L = await tabs(f); return L && L.map((x) => `${x.t}${x.on ? '*' : ''}${x.dot ? ` ${x.dot}` : ''}`); };
/** The back button of a plan's page: its words as shown, its size, what it says to a screen reader. */
const back = (fr) => fr.evaluate(() => { const b = document.getElementById('doneBtn') || document.getElementById('bDone'), l = b.querySelector('.lbl'), r = b.getBoundingClientRect(); return { t: l && l.offsetParent && l.getBoundingClientRect().width > 8 ? b.innerText.replace(/\s+/g, ' ').trim() : '(no word)', w: Math.round(r.width), h: Math.round(r.height), say: `${b.getAttribute('aria-label')} · ${b.title}`, out: r.left < 0 || r.right > innerWidth }; });
const goBack = async (page, fr) => { await fr.click('#doneBtn, #bDone'); await wait(page, 900); };
/** The screens open, from the bottom one up. */
const sheets = (page) => page.evaluate(() => [...document.querySelectorAll('section.sheet')].filter((s) => !s.hidden).sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)).map((s) => s.id));
module.exports = { ...A, A, drawing, template, planShown, card, look, recId, tabs, tabsSay, back, goBack, sheets, PHONE412: PHONE, DESK, S1, S2, P3, proj, set, until, frame, splicePage, cefPage, answer, SAVED, steps, capture, top, clone, wait };
