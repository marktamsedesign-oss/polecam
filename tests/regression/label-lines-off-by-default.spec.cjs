/* Regression test. What the owner saw (Found: 2026-12-19, on Beta 7.65 / 2.45.66, a plan's pole ID with a thin grey line to its pole): "can you disable
   by default all line pointing same as this one? and then for all drawing elemets, allow user to turn it on one by one or all similar as needed."
   Fixed in: Beta 7.66 / 2.45.67: the thin line from a label to what it names (a pole ID's line back to its pole, a pole's details', a number's, a
   photo's, a span length's and a loop's) is off as the app comes (Plan style › Lines to the pole: every chip off; the job says leadOff), on the
   Drawing, in the DXF and in the PDF. On the Drawing a label's Line turns its own on (This one) or every one of its kind (All like it); Plan style ›
   Lines to the pole › IDs and labels turns them all on. A Plan style saved before 7.66 starts with them off once (ld66), then keeps the user's choice.
   Arrows and callouts (a closure's label, a cable's label) and the user's notes stay as before.
   The rule it guards: no thin label line unless the user turned it on.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email, number and place is made up.
   Run: node --test tests/regression/label-lines-off-by-default.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');
const { editOn } = require('../drawing-edit.cjs');

const SEED = fs.readFileSync(path.join(R.root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const T0 = R.T0, LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad)), dLat = (m) => m / (RR * rad);
const pole = (P, id, poleId, lat, lon) => ({ id, project: P, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: { owner: 'DEMO TELCO', height: '9.14' } });
/** A made-up As-Plan: a site, then 14 proposed poles close together (12 m apart, a bend half way) on one new cable, so that the IDs crowd. */
function proj(P) {
  const recs = [{ id: 'xs', project: P, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE X', status: 'Existing', lat: LA0, lon: LO0, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: {} }], ids = ['xs'];
  for (let j = 1; j <= 14; j++) { const id = `x_${j}`; ids.push(id); recs.push(pole(P, id, `DEMO-POLE-${String(j).padStart(3, '0')} C01_D01`, LA0 + (j > 7 ? dLat((j - 7) * 12) : 0), LO0 + dLon(Math.min(j, 7) * 12))); }
  const F = [{ n: 1, fid: 'afx', cab: 'F12', side: 'auto', ex: false, path: ids, fromSt: '', toSt: '', o: R.JUAN.name, t: T0 }];
  return { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: ids.slice(1).map((id, i) => [ids[i], id, 'F12']), fibers: F } };
}
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); return s; } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function drawing(page) {
  await R.closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  for (let i = 0; i < 3; i++) { const q = await R.asked(page, 1500); if (!q) break; await R.press(page, q.b[q.b.length - 1]); await page.waitForTimeout(500); }
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.08, r.width * 0.5, r.height * 0.5); }, [LA0 + dLat(30), LO0 + dLon(60)]);
}
/** every item of the plan that takes a Line, with its two-point lines drawn now (a line to what it names) */
const lineItems = (page) => page.evaluate(() => { const M = window.__polecam.drwMv(); return M.items.map((m) => { const f = window.__polecam.drwMvItem(m.id) || {}, o = window.__polecam.drwOwn(m.id); return { id: m.id, kind: f.kind, lead: !!(f.can && f.can.lead), n: o ? o.lines.filter((L) => L.length === 2).length : 0 }; }).filter((x) => x.lead); });
const sels = (page) => page.evaluate(() => window.__polecam.drwMv().sels || []);
async function select(page, id) {
  let m = await page.evaluate((x) => window.__polecam.drwMv().items.find((y) => y.id === x), id); if (!m) throw new Error(`${id} not on the plan`);
  await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(150);
  for (let k = 1; k <= 8; k++) { m = await page.evaluate((x) => window.__polecam.drwMv().items.find((y) => y.id === x), id);
    await page.mouse.click(m.x, m.y); await page.waitForTimeout(380); const s = await sels(page); if (s.length === 1 && s[0] === id) return; }
  throw new Error(`${id} not selected; under it: ${JSON.stringify(await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y), [m.x, m.y]))}`);
}
const tbClick = (page, a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0} ${v0 || ''}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
async function more(page) { if (!(await page.evaluate(() => document.querySelector('#drawTb [data-a="xtra"]').getAttribute('aria-expanded') === 'true'))) await tbClick(page, 'xtra'); await page.waitForTimeout(150); }
const kept = (page, n) => page.evaluate((x) => { const m = JSON.parse(localStorage.getItem('polecam.settings')).meta[x]; return { mvStyle: m.mvStyle || {}, mvKind: m.mvKind || {} }; }, n);

test('label lines: off as the app comes; one turned on with Line (This one), every one of its kind (All like it); the DXF the same; Plan style › IDs and labels', async () => {
  const P = 'DEMO LABEL LINES', { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: proj(P) }, seed: [SEED, 'plan-seed-made-up-blocks.dxf'] });
  try {
    assert.deepEqual(await page.evaluate(() => { const S = window.__polecam.style.pl(); return [S.lead, S.num.leader]; }), [{ photo: false, details: false, labels: false }, false], 'Plan style › Lines to the pole: all off as the app comes');
    await drawing(page); let s = await shown(page); await editOn(page);
    let L = await lineItems(page);
    assert.ok(L.length > 10, `items that take a Line: ${L.length}`);
    assert.deepEqual(L.filter((x) => x.n > 0 && x.kind !== 'closurelabel' && x.kind !== 'cable').map((x) => x.id), [], 'no thin label line on the Drawing as it comes');
    /* every kind on from Plan style: the lines that the plan would draw */
    const KS = ['photo', 'details', 'number', 'labels'], plOpen = async () => { await page.click('#drawSetBtn'); await page.waitForTimeout(700); await page.evaluate(() => { document.getElementById('stPole').open = true; }); };
    await plOpen(); for (const k of KS) await page.click(`#stLead [data-k="${k}"]`); s = await shown(page, (x) => x.n > s.n); await page.waitForTimeout(1200); s = await shown(page);
    assert.deepEqual(await page.evaluate(() => { const S = window.__polecam.style.pl(); return [S.lead, S.num.leader]; }), [{ photo: true, details: true, labels: true }, true], 'all on');
    L = await lineItems(page); const W = L.filter((x) => x.n > 0 && x.kind !== 'closurelabel' && x.kind !== 'cable');
    assert.ok(W.length >= 2, `lines drawn with every kind on: ${JSON.stringify(W)}`);
    const byK = {}; for (const x of W) (byK[x.kind] || (byK[x.kind] = [])).push(x.id); const K = Object.keys(byK).find((k) => byK[k].length >= 2);
    assert.ok(K, `a kind with two lines at least: ${JSON.stringify(byK)}`);
    /* all off again: none */
    for (const k of KS) await page.click(`#stLead [data-k="${k}"]`); s = await shown(page, (x) => x.n > s.n); await page.waitForTimeout(1200); s = await shown(page);
    L = await lineItems(page); assert.deepEqual(L.filter((x) => x.n > 0 && x.kind !== 'closurelabel' && x.kind !== 'cable').map((x) => x.id), [], 'off again: none');
    await page.click('#drawSetBtn'); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(300); // (Plan style closed)
    /* one: Line (This one) */
    const [a, b] = byK[K];
    await select(page, a); await more(page);
    assert.equal(await page.evaluate(() => document.querySelector('#drawTb [data-a="lead"]').getAttribute('aria-pressed')), 'false', 'its Line shows off');
    await tbClick(page, 'lead'); s = await shown(page, (x) => x.n > s.n);
    assert.deepEqual((await kept(page, P)).mvStyle[a], { lead: true }, 'kept: this one\'s line on');
    L = await lineItems(page); assert.ok(L.find((x) => x.id === a).n > 0, `${a}: its line now`); assert.equal(L.find((x) => x.id === b).n, 0, `${b}: still none`);
    /* every one of its kind: All like it, then Line */
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); await select(page, b); await more(page); await tbClick(page, 'scope', 'kind'); await page.waitForTimeout(150); await tbClick(page, 'lead'); s = await shown(page, (x) => x.n > s.n);
    assert.deepEqual((await kept(page, P)).mvKind[K], { lead: true }, `kept: every ${K}'s line on`);
    L = await lineItems(page); for (const id of byK[K]) assert.ok(L.find((x) => x.id === id).n > 0, `${id}: its line now`);
    for (const x of L.filter((y) => y.kind !== K && y.kind !== 'closurelabel' && y.kind !== 'cable')) assert.equal(x.n, 0, `${x.id} (${x.kind}): still none`);
    /* the DXF: the job says leadOff, with that kind on */
    await page.evaluate(async () => { // (the export's job and DXF, the builder run on the page as the export runs it)
      if (!window.GeDxfTpl) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'dxftpl.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
      const T = window.GeDxfTpl, real = T.__real || T.build; T.__real = real; T.__w = true; window.__bx = []; // (__w: built on the page, not in a worker)
      T.build = function (seed, job) { const out = real.call(this, seed, job); window.__bx.push({ job: JSON.parse(JSON.stringify({ leadOff: job.leadOff, leaders: job.leaders, styleKind: job.styleKind })), movable: out.report.movable.map((m) => ({ id: m.id, handles: m.handles })), text: out.text }); return out; }; });
    await R.exportPlan(page); const X = await page.evaluate(() => window.__bx[window.__bx.length - 1]);
    assert.equal(X.job.leadOff, true, 'job.leadOff'); assert.deepEqual(X.job.leaders, { photo: false, details: false, number: false, labels: false }); assert.deepEqual(X.job.styleKind[K], { lead: true });
    const ents = new Map(); { const Rw = X.text.split(/\r?\n/); let cur = null; for (let i = 0; i + 1 < Rw.length; i += 2) { const c = +Rw[i].trim(), v = Rw[i + 1].trim(); if (c === 0) { cur = { type: v, g: {} }; continue; } if (cur) { (cur.g[c] || (cur.g[c] = [])).push(v); if (c === 5) ents.set(v, cur); } } }
    const open2 = (id) => { const m = X.movable.find((x) => x.id === id); return m ? m.handles.map((h) => ents.get(h)).filter((e) => e && (e.type === 'LINE' || (e.type === 'LWPOLYLINE' && !(+((e.g[70] || ['0'])[0]) & 1)))).length : -1; };
    for (const id of byK[K]) assert.ok(open2(id) > 0, `${id}: its line in the DXF`);
    for (const x of W.filter((y) => y.kind !== K)) assert.equal(open2(x.id), 0, `${x.id}: no line in the DXF`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a Plan style saved before 7.66 starts with every line to the pole off, once; the user\'s choice kept after that', async () => {
  const P = 'DEMO LABEL LINES OLD', { page, errors, ctx } = await env.open({ dev: R.PHONE, projects: { [P]: proj(P) }, settings: { plStyle: { lead: { photo: true, details: true }, num: { leader: true, h: 4 } } } });
  try {
    assert.deepEqual(await page.evaluate(() => { const S = window.__polecam.style.pl(); return [S.lead, S.num.leader, S.num.h]; }), [{ photo: false, details: false, labels: false }, false, 4], 'the lines off; the rest of the saved style kept');
    await page.evaluate(() => window.__polecam.style.set('lead', 'photo', true));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).plStyle.ld66), true, 'saved with ld66');
    await page.reload(); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__polecam.style.pl().lead.photo), true, 'the user\'s choice kept after a reload');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
