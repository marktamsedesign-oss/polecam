/* (stage 11, riser detail) the riser detail in the app: the user chooses per riser (the owner: "User chooses per riser"). In the browser.
   Run: node --test tests/riser-detail.spec.cjs (or python3 tests/run_all.py --only riser-detail).
   A made-up As-Plan project: a made-up tower, four made-up poles on a 12C figure 8 cable (the last one existing), a made-up handhole after it on a UG cable
   (the last pole: a riser, found from the cables); the made-up template with the plan's blocks on the phone.
   - The pole's form (AE to UG, under Riser): RISER DETAIL ON THE PLAN, Own sheet / On the plan (the default for an existing pole, shown chosen; (beta 7.52)
     the owner, 11 Dec: "Yes" to "should the default for a riser pole become On the plan instead of Own sheet?"; before: Own sheet) / None, and
     its sizes (blank: the standard's, the CEF editor's, as the field's hint); on a riser pole only. Saved in the record (riserDet: only what was set); the
     plan's job carries it; the plan draws it there (Export › Plan drawing: on the plan near its pole; its own sheet; none).
   - The Drawing (a computer): the riser pole selected, its tools Own sheet / On the plan / No detail (the one in its record pressed), also in its right-click
     menu; a choice changes its record, the plan made again shows it (the inset on the plan); Undo takes it back; a pole that is not a riser: no such tools.
     (beta 7.19, riser detail) the inset on the plan selected on its own (its pole's choices and Size with it), dragged and sized: kept as the Drawing keeps an
     item placed by hand (mvPin, mvStyle), the plan made again with it there and that size (drawn by the plan's worker with the CEF's model); Undo takes each back.
   (beta 7.20, riser detail) the owner (1 Dec): "Riser details, allow it to be edited as well the information inside as if it is a part of the plan drawing. and
   allow also to add a detail Existing Riser … a closure inside the HH/MH/SB … it should have a loop whether or not there is a closure". The form: RISER Proposed /
   Existing, CLOSURE ON THE RISER and CLOSURE INSIDE <the handhole> BELOW (None / New / Existing; as the records have them), Labels (each one's words, blank: the
   plan's own, shown as the hint; Hide), saved in the record (riserDet.kind, cloDn) and the project (mvText, mvHide of rdl:<pointId>:<key>), the plan drawing them.
   The Drawing: the inset's labels items of their own (carried with it), one edited with the text editor and made again with it, Undo; Proposed riser / Existing
   riser on the riser pole's tools changes its record, Undo.
   (beta 7.22, entrance post) the owner (1 Dec): "Concrete service entrance post … a replacement to our standard Riser pole that is usually provided by the building
   owner … with built-in Entrance conduits or … without" ("G.I. Pipe only … multiple pipe side by side"). The riser pole's form: RISER ON Pole / Post, built-in
   conduits / Post, G.I. pipe, how many side by side, the post's sizes (no U-guard, no encasement; the builder's hints), no pole owner or new pole size for a post;
   saved in the record, carried by the plan's job; the plan draws the post (its square, its detail) and counts it as itself (not a pole, no RTA; a proposed post
   its own PMI row), the BOQ the post and its G.I. pipes; back to Pole: as before.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..', 'app'), SHOTS = process.env.GESAA_SHOTS || '';
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const NAME = 'DEMO RISER DETAIL', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = [1, 2, 3, 4].map((i) => [`s${i}`, `CC-${9400 + i}`, LA0, LO0 + (i - 1) * DD]);
const RECS = [...POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: i === 3 ? 'Existing' : 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' } })),
  { id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:08:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} },
  { id: 'h1', project: NAME, element: 'Handhole', poleId: 'HH-9401', status: 'Proposed', lat: LA0 - 0.00025, lon: LO0 + 3 * DD + 0.0001, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }];
const LINKS = [['t1', 's1', 'F12'], ['s1', 's2', 'F12'], ['s2', 's3', 'F12'], ['s3', 's4', 'F12'], ['s4', 'h1', 'U144']];

/** The app with the made-up project and the made-up template on the phone (o.desk: a computer); each plan built kept (its points' riser details, its report's). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off',
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfPhotos: false, dxfLabels: 'std' }, meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
    for (const [g, f] of [['GeCefIso', 'modules/cef/20_isokit.js'], ['GeDxfTpl', 'dxftpl.js']]) if (!window[g]) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = f; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); // ((beta 7.19, riser detail) as the app loads them)
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ pts: job.pts.filter((p) => p.riserDet || p.riser).map((p) => ({ id: p.id, riser: p.riser, riserDet: p.riserDet || null })), riserDetails: out.report.riserDetails || null, sheets: (out.text.match(/\nAcDbLayout\r?\n  1\r?\n[^\r\n]+/g) || []).map((x) => x.split(/\r?\n/).pop()), inset: (out.text.match(/\nPLAN DETAIL PROPOSED\r?\n/g) || []).length, post: (out.text.match(/\nG-ESAA ENTRANCE POST\r?\n/g) || []).length, /* ((beta 7.22, entrance post)) */ pmi: { rows: job.pmiExtraRows || [], post: (job.values || {}).PMI_ENTRANCE_POST || null, pole: (job.values || {}).PMI_PROPOSED_POLE, coop: (job.values || {}).PMI_RTA_LOCAL_COOP, items: ((job.pmiItems || {}).points || []).filter((q) => q.v && q.v.PMI_ENTRANCE_POST).map((q) => q.id) }, lbl: ((out.report.movable || []).find((m) => m.id === 'lbl:s4') || {}).text || null }); return out; };
  }, SEED);
  return { ctx, page, errors };
}
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(500); }
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const recOf = (page, id) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.find((p) => p.id === x))), id);
/** Export › Plan drawing (each question answered as a user going on would): what the builder was given and made. */
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
/** A record's form opened, its AE to UG part shown (where the riser is): its riser detail as the form shows it (null: none there) */
async function form(page, id) {
  await closeAll(page); await page.evaluate((x) => window.__polecam.openEditorFor(x), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
  await page.evaluate(() => window.__polecam.edShow('#boqRowsUg'));
  return page.evaluate(() => { const b = document.querySelector('#editor .riserdet'); if (!b) return null; const ch = (el) => (el ? [...el.querySelectorAll('button')].map((c) => [c.textContent, c.getAttribute('aria-pressed')]) : null);
    return { label: b.querySelector('.lbl').textContent, chips: ch(b.querySelector('.chips')), sizes: [...b.querySelectorAll('.riserszs input')].map((i) => [i.dataset.k, i.placeholder, i.value]), shown: !!b.offsetParent,
      // ((beta 7.20, riser detail) the riser proposed or existing, its closures above and below, its labels)
      kind: ch(b.querySelector('.chips[data-k="kind"]')), cloUp: ch(b.querySelector('.chips[data-k="cloUp"]')), cloDn: ch(b.querySelector('.chips[data-k="cloDn"]')), lbls: [...b.querySelectorAll('.lbl')].map((x) => x.textContent), labels: [...b.querySelectorAll('.riserlbls textarea')].map((i) => [i.dataset.k, i.value]) }; });
}

test('the pole\'s form: a riser pole\'s detail (Own sheet, On the plan: the default for an existing pole, None) and its sizes, saved in its record; the plan draws it where chosen', async () => {
  const { ctx, page, errors } = await open();
  assert.deepEqual(await page.evaluate(() => window.__polecam.risers()), ['s4'], 'the riser found from the cables');
  assert.equal(await form(page, 's3'), null, 'a pole that is not a riser: none');
  let f = await form(page, 's4'); assert.ok(f && f.shown, 'the riser pole: under Riser');
  assert.equal(f.label, 'RISER DETAIL ON THE PLAN'); assert.deepEqual(f.chips, [['Own sheet', 'false'], ['On the plan', 'true'], ['None', 'false']], 'its default: on the plan (an existing pole; before beta 7.52: its own sheet)');
  assert.deepEqual(f.sizes.map((x) => [x[0], x[1]]), [['pipeD', '114.3'], ['pipeL', '2.7'], ['guardL', '1.9'], ['encW', '0.47'], ['encH', '1.73'], ['cdD', 'the span’s'], ['cdR', 'the span’s'], ['cdL', 'the plan’s']], 'blank: the standard\'s as its hint');
  const std = await page.evaluate(() => window.GeDxfTpl.riserStd()); for (const k of ['pipeD', 'pipeL', 'guardL', 'encW', 'encH']) assert.equal(f.sizes.find((x) => x[0] === k)[1], String(std[k]), `${k}: the builder's standard`);
  if (SHOTS) { await page.evaluate(() => { const b = document.querySelector('#editor .riserdet'); b.querySelector('details').open = true; b.scrollIntoView({ block: 'end' }); }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, 'riser-form.png') }); await page.evaluate(() => { document.querySelector('#editor .riserdet details').open = false; }); }
  // nothing set and saved: the record has none (the plan: on the plan near its pole, no sheet of its own)
  let e = await exportPlan(page); assert.deepEqual(e.pts.map((p) => [p.id, p.riser, p.riserDet]), [['s4', true, null]]); assert.deepEqual(e.riserDetails.map((x) => [x.id, x.show, x.sheet || null]), [['s4', 'plan', null]]); assert.ok(!e.sheets.includes('RISER DETAIL'), 'no sheet of its own'); assert.ok(e.riserDetails[0].plan && e.riserDetails[0].plan.w > 0, 'on the plan');
  // Own sheet chosen: saved in the record, the plan gives it its sheet
  await form(page, 's4'); await page.evaluate(() => { [...document.querySelectorAll('#editor .riserdet .chips button')].find((b) => b.textContent === 'Own sheet').click(); }); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'page' }); e = await exportPlan(page); assert.deepEqual(e.riserDetails.map((x) => [x.id, x.show, x.sheet]), [['s4', 'page', 'RISER DETAIL']]); assert.ok(e.sheets.includes('RISER DETAIL'));
  // On the plan, the riser pipe 3 m and the conduit 25 m typed: saved in the record, carried by the job, the plan draws it near its pole
  await form(page, 's4');
  await page.evaluate(() => { [...document.querySelectorAll('#editor .riserdet .chips button')].find((b) => b.textContent === 'On the plan').click(); });
  await page.waitForTimeout(200); f = await page.evaluate(() => [...document.querySelector('#editor .riserdet .chips').querySelectorAll('button')].map((c) => [c.textContent, c.getAttribute('aria-pressed')]));
  assert.deepEqual(f, [['Own sheet', 'false'], ['On the plan', 'true'], ['None', 'false']]);
  await page.evaluate(() => { const d = document.querySelector('#editor .riserdet details'); d.open = true; for (const [k, v] of [['pipeL', '3'], ['cdL', '25']]) { const i = document.querySelector(`#editor .riserdet input[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event('change')); } });
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan', pipeL: 3, cdL: 25 }, 'in its record: only what was set');
  e = await exportPlan(page);
  assert.deepEqual(e.pts.map((p) => [p.id, p.riserDet]), [['s4', { show: 'plan', pipeL: 3, cdL: 25 }]], 'the job carries it');
  const x = e.riserDetails[0]; assert.deepEqual([x.show, x.sizes.pipeL, x.sizes.cdL, x.sizes.cdFrom, x.to.id, x.texts.pipe, x.model], ['plan', 3, 25, 'typed', 'HH-9401', 'PROPOSED %%c114.3mm G.I. RISER PIPE, 3m', 'CEF']); // ((beta 7.19) with the CEF's model)
  assert.ok(x.plan && x.plan.w > 0, 'on the plan'); assert.ok(!e.sheets.includes('RISER DETAIL'), 'no sheet of its own');
  // ((beta 7.20, riser detail) the riser proposed (by default) or existing; its closures above and below (none recorded: None); its labels' words and Hide
  f = await form(page, 's4');
  assert.deepEqual([f.kind, f.cloUp, f.cloDn], [[['Proposed', 'true'], ['Existing', 'false']], [['None', 'true'], ['New', 'false'], ['Existing', 'false']], [['None', 'true'], ['New', 'false'], ['Existing', 'false']]], 'as the records have them');
  assert.ok(f.lbls.includes('RISER') && f.lbls.includes('CLOSURE ON THE RISER') && f.lbls.includes('CLOSURE INSIDE HH-9401 BELOW'), f.lbls.join(' / '));
  assert.deepEqual(f.labels.map((q) => q[0]), ['title', 'pole', 'guard', 'pipe', 'enc', 'cd', 'to', 'loop', 'gl', 'nts'], 'its labels (blank: the plan\'s own words)');
  const hint = await page.evaluate(() => document.querySelector('#editor .riserlbls textarea[data-k="pole"]').placeholder); assert.equal(hint, 'EXISTING POLE CC-9404', 'the plan\'s own words as the hint');
  await page.evaluate(() => { const B = (k, v) => document.querySelector(`#editor .riserdet .chips[data-k="${k}"] button[data-v="${v}"]`).click(); B('kind', 'existing'); });
  await page.waitForTimeout(150); await page.evaluate(() => document.querySelector('#editor .riserdet .chips[data-k="cloDn"] button[data-v="new"]').click()); await page.waitForTimeout(150);
  await page.evaluate(() => { const d = [...document.querySelectorAll('#editor .riserdet details')].pop(); d.open = true; const t = document.querySelector('#editor .riserlbls textarea[data-k="pole"]'); t.value = 'EXISTING CONCRETE POLE\nCC-9404'; t.dispatchEvent(new Event('change'));
    const h = document.querySelector('#editor .riserlbls input[data-k="nts"]'); h.checked = true; h.dispatchEvent(new Event('change')); });
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan', pipeL: 3, cdL: 25, kind: 'existing', cloDn: 'new' }, 'in its record');
  const pm = await page.evaluate(() => { const m = window.__polecam.S.meta['DEMO RISER DETAIL']; return { t: m.mvText || null, h: m.mvHide || null }; });
  assert.deepEqual([pm.t, pm.h], [{ 'rdl:s4:pole': ['EXISTING CONCRETE POLE', 'CC-9404'] }, { 'rdl:s4:nts': true }], 'its labels: kept for the project as the Drawing keeps its items\' edits');
  e = await exportPlan(page); const x2 = e.riserDetails[0];
  assert.deepEqual([x2.kind, x2.closures.up, x2.closures.dn, x2.texts.guard, x2.texts.cloDn, x2.texts.loop], ['existing', 'none', 'new', 'EXISTING U-GUARD, 1.9m', 'PROPOSED CLOSURE INSIDE HH-9401', x2.texts.loop], 'the plan draws it');
  assert.ok(/^PROPOSED .*LOOP/.test(x2.texts.loop) && !x2.labels.includes('nts') && x2.labels.includes('cloDn') && x2.labels.includes('fib'), JSON.stringify(x2.labels));
  // None: no detail
  await form(page, 's4'); await page.evaluate(() => { [...document.querySelectorAll('#editor .riserdet .chips button')].find((b) => b.textContent === 'None').click(); });
  await page.waitForTimeout(200); assert.equal(await page.evaluate(() => !!document.querySelector('#editor .riserdet details')), false, 'None: no sizes');
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.equal((await recOf(page, 's4')).riserDet.show, 'none'); e = await exportPlan(page); assert.deepEqual([e.riserDetails[0].show, e.inset, e.sheets.includes('RISER DETAIL')], ['none', 0, false]);
  assert.deepEqual(errors, []); await ctx.close();
});

test('the Drawing: a riser pole\'s tools Own sheet / On the plan / No detail (and in its right-click menu) change its record; the plan made again shows it; Undo takes it back', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  const pl = () => page.evaluate(() => window.__polecam.drwPlan()), mv = () => page.evaluate(() => window.__polecam.drwMv()), tb = () => page.evaluate(() => window.__polecam.drwTb());
  const shown = async (when) => { let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); return s; } } throw new Error(`no plan shown: ${JSON.stringify(s)}`); };
  let s = await shown(); await editOn(page);
  const sel = async (id) => { let m = (await mv()).items.find((q) => q.id === id); assert.ok(m, `${id} on the plan`); await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(100); m = (await mv()).items.find((q) => q.id === id);
    for (let k = 0; k < 6; k++) { await page.mouse.click(m.x, m.y); await page.waitForTimeout(380); const S0 = (await mv()).sels; if (S0 && S0.length === 1 && S0[0] === id) return; } throw new Error(`${id} not selected`); };
  const seg = async () => (await tb()).tools.find((t) => t.a === 'riserdet');
  await sel('pole:s3'); assert.equal((await seg()).hidden, true, 'not a riser: no such tools');
  await sel('pole:s4'); let R = await seg(); assert.equal(R.hidden, false, 'the riser pole: its detail\'s tools');
  assert.deepEqual(R.seg.map((b) => [b.v, b.pressed]), [['page', 'false'], ['plan', 'true'], ['none', 'false']], 'as its record has it (none set: on the plan; before beta 7.52: its own sheet)');
  // the right-click menu: the same three
  const m4 = (await mv()).items.find((q) => q.id === 'pole:s4'); await page.mouse.click(m4.x, m4.y, { button: 'right' }); await page.waitForTimeout(300);
  const C = await page.evaluate(() => window.__polecam.drwCtx()); assert.ok(C.open); assert.deepEqual(C.items.filter((i) => i.a === 'riserdet').map((i) => [i.v, i.cap]), [['page', 'Own sheet'], ['plan', 'On the plan'], ['none', 'No detail']]);
  const n00 = s.n; await page.evaluate(() => [...document.querySelectorAll('#drawCtx button')].find((b) => b.dataset.a === 'riserdet' && b.dataset.v === 'page').click()); await page.waitForTimeout(600);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'page' }, 'Own sheet: in its record');
  s = await shown((x) => x.n > n00); R = await seg(); assert.deepEqual(R.seg.map((b) => b.pressed), ['true', 'false', 'false'], 'the pole still selected, Own sheet pressed');
  assert.equal((await mv()).items.find((q) => q.id === 'riser:s4'), undefined, 'on its own sheet: no detail on the plan');
  // the toolbar: On the plan
  const n0 = s.n; await page.evaluate(() => document.querySelector('#drawTb [data-a="riserdet"] button[data-v="plan"]').click()); await page.waitForTimeout(600);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan' }, 'in its record');
  s = await shown((x) => x.n > n0); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'riser-drawing.png') });
  R = await seg(); assert.deepEqual(R.seg.map((b) => b.pressed), ['false', 'true', 'false'], 'the pole still selected, On the plan pressed');
  // ((beta 7.19, riser detail) the detail on the plan: selected on its own, moved, sized; kept as an item placed by hand; Undo takes each back)
  let it = (await mv()).items.find((q) => q.id === 'riser:s4'); assert.ok(it && it.kind === 'riserdet' && it.how === 'auto' && it.handles > 50, `the detail on the plan: ${JSON.stringify(it && [it.kind, it.how, it.handles])}`);
  assert.equal(it.name, 'Riser detail of CC-9404');
  await sel('riser:s4'); const tb1 = await tb(), vis = (a) => !(tb1.tools.find((t) => t.a === a) || { hidden: true }).hidden;
  assert.deepEqual(['riserdet', 's+', 's-', 'rot+', 'color'].map(vis), [true, true, true, false, false], 'its tools: where it goes, its size'); assert.deepEqual((await seg()).seg.map((b) => b.pressed), ['false', 'true', 'false']);
  it = (await mv()).items.find((q) => q.id === 'riser:s4'); const b0 = it.box.slice(), n1 = s.n;
  await drag(page, it.x, it.y, -40, -30); const k1 = (await mv()).tools; assert.ok(k1.mvPin['riser:s4'] && Array.isArray(k1.mvPin['riser:s4'].at), `its place kept: ${JSON.stringify(k1.mvPin)}`);
  s = await shown((x) => x.n > n1); it = (await mv()).items.find((q) => q.id === 'riser:s4');
  assert.equal(it.how, 'by hand'); assert.ok(it.box[0] < b0[0] - 1 && it.box[1] > b0[1] + 1, `the plan made again: where it was put (${b0.slice(0, 2)} → ${it.box.slice(0, 2)})`);
  await sel('riser:s4'); const n2 = s.n; await page.evaluate(() => document.querySelector('#drawTb [data-a="s+"]').click()); await page.waitForTimeout(500);
  assert.equal((await mv()).tools.mvStyle['riser:s4'].scale, 1.25, 'its size kept'); s = await shown((x) => x.n > n2); const it2 = (await mv()).items.find((q) => q.id === 'riser:s4');
  assert.ok(Math.abs(it2.box[2] / b0[2] - 1.25) < 0.01, `the plan made again: 1.25 times as large (${b0[2]} → ${it2.box[2]})`); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'riser-inset-moved.png') });
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.equal(((await mv()).tools.mvStyle || {})['riser:s4'], undefined, 'Undo: its size');
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.equal(((await mv()).tools.mvPin || {})['riser:s4'], undefined, 'Undo: its place');
  // ((beta 7.20, riser detail) its labels: items of their own on the plan, carried with it; one edited with the Drawing's text editor (kept per project), Undo takes it back
  const LBs = (await mv()).items.filter((q) => q.kind === 'riserlbl'), dI = (await mv()).items.find((q) => q.id === 'riser:s4');
  assert.ok(LBs.length >= 9 && LBs.every((q) => q.id.startsWith('rdl:s4:')), LBs.map((q) => q.id).join(' ')); assert.deepEqual(dI.with.slice().sort(), LBs.map((q) => q.id).sort(), 'carried with the detail');
  assert.equal(LBs.find((q) => q.id === 'rdl:s4:pole').name, 'Riser detail of CC-9404 · pole');
  await page.evaluate(() => { const m = window.__polecam.drwMvItem('rdl:s4:pole'); window.__polecam.drwView({ cx: m.box[0], cy: m.box[1], sc: 7 }); window.__polecam.drwRedraw(); }); await page.waitForTimeout(300);
  await sel('rdl:s4:pole'); assert.equal(((await tb()).tools.find((t) => t.a === 'text') || { hidden: true }).hidden, false, 'Edit text');
  const n3 = s.n; await page.evaluate(() => document.querySelector('#drawTb [data-a="text"]').click()); await page.waitForTimeout(600);
  await page.fill('#drawTxtArea', 'EXISTING POLE CC-9404\nDEMO'); await page.click('#drawTxtYes'); await page.waitForTimeout(500);
  assert.deepEqual((await mv()).tools.mvText['rdl:s4:pole'], ['EXISTING POLE CC-9404', 'DEMO'], 'kept as an edited text');
  s = await shown((x) => x.n > n3); assert.deepEqual((await page.evaluate(() => window.__polecam.drwMvItem('rdl:s4:pole'))).text, ['EXISTING POLE CC-9404', 'DEMO'], 'the plan made again with it');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'riser-label-edited.png') });
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.equal(((await mv()).tools.mvText || {})['rdl:s4:pole'], undefined, 'Undo: its text');
  // ((beta 7.20, riser detail) the riser proposed or existing, on the pole's tools (and its right-click menu): changes its record; Undo
  await sel('pole:s4'); let RK = (await tb()).tools.find((t) => t.a === 'riserkind'); assert.equal(RK.hidden, false); assert.deepEqual(RK.seg.map((b) => [b.v, b.pressed]), [['proposed', 'true'], ['existing', 'false']]);
  await page.evaluate(() => document.querySelector('#drawTb [data-a="riserkind"] button[data-v="existing"]').click()); await page.waitForTimeout(600);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan', kind: 'existing' }, 'in its record');
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan' }, 'Undo: back');
  await sel('pole:s4');
  // the toolbar: No detail; Undo: back to On the plan, then to Own sheet, then to none set
  await page.evaluate(() => document.querySelector('#drawTb [data-a="riserdet"] button[data-v="none"]').click()); await page.waitForTimeout(600);
  assert.equal((await recOf(page, 's4')).riserDet.show, 'none');
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'plan' }, 'Undo: back');
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.deepEqual((await recOf(page, 's4')).riserDet, { show: 'page' }, 'Undo: back to Own sheet');
  await page.click('#drawUndo'); await page.waitForTimeout(700); assert.equal((await recOf(page, 's4')).riserDet, undefined, 'Undo: as it was');
  assert.deepEqual(errors, []); await ctx.close();
});

test('(beta 7.22) the riser on a concrete service entrance post: chosen in the pole\'s form (built-in conduits or G.I. pipes, how many), saved, drawn and counted as itself', async () => {
  const { ctx, page, errors } = await open();
  const chips = (k) => page.evaluate((x) => { const c = document.querySelector(`#editor .riserdet .chips[data-k="${x}"]`); return c ? [...c.querySelectorAll('button')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]) : null; }, k);
  const tap = async (k, v) => { await page.evaluate(([x, y]) => document.querySelector(`#editor .riserdet .chips[data-k="${x}"] button[data-v="${y}"]`).click(), [k, String(v)]); await page.waitForTimeout(200); };
  const boqKs = () => page.evaluate(() => [...document.querySelectorAll('#editor .boqrow')].map((r) => r.dataset.k));
  let e = await exportPlan(page); assert.deepEqual([e.pmi.coop, e.pmi.pole, e.post], ['1', '3', 0], 'before: an existing electric pole in RTA LOCAL COOP');
  await form(page, 's4');
  assert.deepEqual(await chips('post'), [['Pole', 'true'], ['Post, built-in conduits', 'false'], ['Post, G.I. pipe', 'false']], 'RISER ON: a pole by default');
  assert.equal(await chips('pipes'), null); assert.ok((await boqKs()).includes('owner'));
  await tap('post', 'pipe'); assert.deepEqual((await chips('pipes')).map((q) => q[1]), ['true', 'false', 'false', 'false', 'false', 'false'], 'G.I. PIPES SIDE BY SIDE: 1 by default'); await tap('pipes', 2);
  const sz = await page.evaluate(() => { const d = document.querySelector('#editor .riserdet details'); d.open = true; return [...document.querySelectorAll('#editor .riserdet .riserszs input')].map((i) => [i.dataset.k, i.placeholder]); });
  const std = await page.evaluate(() => window.GeDxfTpl.postStd());
  assert.deepEqual(sz, [['postW', String(std.postW)], ['postH', String(std.postH)], ['pipeD', std.pipeD], ['pipeL', String(std.pipeL)], ['cdD', 'the span’s'], ['cdR', 'the span’s'], ['cdL', 'the plan’s']], 'the post\'s sizes, the builder\'s as the hints; no U-guard, no encasement');
  const lb = await page.evaluate(() => [...document.querySelectorAll('#editor .riserlbls > label')].map((l) => [l.querySelector('textarea').dataset.k, l.firstChild.textContent]));
  assert.ok(lb.some(([k, t]) => k === 'pole' && t === 'Post') && lb.some(([k, t]) => k === 'pipe' && t === 'G.I. pipe') && !lb.some(([k]) => k === 'guard' || k === 'enc'), JSON.stringify(lb));
  assert.ok(!(await boqKs()).includes('owner'), 'a post: no pole owner');
  if (SHOTS) { await page.evaluate(() => document.querySelector('#editor .riserdet').scrollIntoView({ block: 'start' })); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, 'entrance-post-form.png') }); }
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.deepEqual((await recOf(page, 's4')).riserDet, { post: 'pipe', pipes: 2 }, 'in its record');
  e = await exportPlan(page); const x = e.riserDetails[0];
  assert.deepEqual(e.pts.map((p) => [p.id, p.riserDet]), [['s4', { post: 'pipe', pipes: 2 }]], 'the job carries it');
  assert.deepEqual([x.show, x.post, x.texts.pole, x.texts.pipe, x.texts.title], ['plan', { kind: 'pipe', n: 2, w: 0.3, h: 6, existing: true }, 'EXISTING CONCRETE SERVICE ENTRANCE POST', 'PROPOSED 2 x %%c50mm G.I. PIPE ON POST, 3.0m, W/ WEATHERHEAD', 'RISER DETAIL – ENTRANCE POST CC-9404']);
  assert.ok(e.post > 0 && !e.sheets.includes('RISER DETAIL') && x.plan && x.plan.w > 0, 'its square on the plan, its detail on the plan near it (nothing set)'); assert.deepEqual(e.lbl.slice(0, 2), ['EX. ENTRANCE POST', 'CC-9404'], 'its words on the plan');
  assert.deepEqual([e.pmi.coop, e.pmi.pole, e.pmi.post, e.pmi.rows], ['0', '3', null, []], 'not a pole: no RTA; an existing post: no row of its own');
  let T = await page.evaluate(() => window.__polecam.boqTable()), rows = T.rows.map((r) => r.cells.slice(0, 4));
  assert.deepEqual(rows.filter((r) => /post/i.test(r[0])), [['G.I. pipe on post', 'Ø50 mm, 3 m each', 'New', 2]], 'the BOQ: its new G.I. pipes (an existing post not counted)');
  // proposed: counted as itself (not a proposed pole), its PMI row, no new pole size asked for
  await form(page, 's4'); await page.evaluate(() => { const s = document.getElementById('svStatus'); s.value = 'Proposed'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(400);
  const ks = await boqKs(); assert.ok(!ks.includes('height') && !ks.includes('cls') && ks.includes('riser'), `a proposed post: no new pole size or class: ${ks}`);
  await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  e = await exportPlan(page);
  assert.deepEqual([e.pmi.pole, e.pmi.post, e.pmi.rows, e.pmi.items], ['3', '1', [['PROPOSED CONCRETE ENTRANCE POST', 'PMI_ENTRANCE_POST']], ['s4']], 'its own PMI row (and the sheet\'s BOQ: its point)');
  assert.deepEqual([e.riserDetails[0].post.existing, e.riserDetails[0].texts.pole, e.riserDetails[0].show], [false, 'PROPOSED CONCRETE SERVICE ENTRANCE POST', 'none'], 'proposed: no detail by default, as a proposed pole');
  T = await page.evaluate(() => window.__polecam.boqTable()); rows = T.rows.map((r) => r.cells.slice(0, 4));
  assert.deepEqual(rows.filter((r) => /post|Globe pole/i.test(r[0])), [['Concrete service entrance post', 'With G.I. pipe on its face', 'New', 1], ['G.I. pipe on post', 'Ø50 mm, 3 m each', 'New', 2]], 'the BOQ: the post and its pipes');
  // built-in conduits, then back to a pole: as before
  await form(page, 's4'); await tap('post', 'conduit'); assert.deepEqual((await chips('pipes')).map((q) => q[1]), ['false', 'true', 'false', 'false', 'false', 'false'], 'built-in: how many kept from the pipes');
  assert.deepEqual((await chips('kind')) || null, null, 'no detail (proposed): no riser chips'); await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  e = await exportPlan(page); assert.deepEqual([e.riserDetails[0].post.kind, e.riserDetails[0].post.n, e.riserDetails[0].kind], ['conduit', 2, 'proposed'], 'built-in conduits, as many as set; a proposed post\'s: proposed');
  await form(page, 's4'); await tap('post', ''); await page.evaluate(() => document.getElementById('edSave').click()); await page.waitForTimeout(1500);
  assert.equal((await recOf(page, 's4')).riserDet, undefined, 'a pole again: nothing of the post kept'); e = await exportPlan(page); assert.deepEqual([e.post, e.pmi.post, e.riserDetails[0].post], [0, null, undefined]);
  assert.deepEqual(errors, []); await ctx.close();
});
