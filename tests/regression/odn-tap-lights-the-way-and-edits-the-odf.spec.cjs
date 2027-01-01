/* In the app, what the owner asked for (24 Dec 2026, after testing beta 7.75): "can you add link highlighter ... showing where it passess thru if i clicked a fiber or NAP ports or ODF ports or
   Splitter", "can you use some links labels or something where this fibers or subfeeder?" and "allow the ODF and closures sizes, names/id, existing or new be edited".
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rules it guards (modules/odn/splpage.js light, askAt, goLink, partOf; elpanel.js own, portUse; app.js odnSetPart):
   - a tap on a 1:4, a port or a fiber lights its way over the sheets, its NAPs filled, and says it; Esc takes it off; a tap on a leg's number goes to the other end, on its sheet;
   - the ODF's and a closure's ID, size and New / Existing are changed in their panel, are on the drawing at once, on their record in the project, and Undo puts them back;
   - an LCP is put on another ODF port from the port itself; on a phone every control is 44 px or more.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-tap-lights-the-way-and-edits-the-odf.spec.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), Q = require('./_odnpage.cjs'), W = require('./_odnnet.cjs'), P = 'DEMO ODN TAP';
let env; test.before(async () => { env = await R.start(); }); test.after(() => env.stop());
const open = async (dev) => { const L = W.toApp(P), o = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); return { ...o, L, fr: await Q.openSplicing(o.page) }; };
/** A tap on the first part of the drawing that is so: scrolled to the middle first. */
async function tap(page, fr, f) {
  const q = await fr.evaluate((src) => { const f = (0, eval)(src), SP = window.Splice, ST = window.AskPage.state, L = ST.sheets.det; for (let i = 0; i < L.length; i++) { const p = L[i].prims.find((x) => f(x, ST.B)); if (!p) continue; const b = SP.primBox([p]), sh = document.querySelector(`.osh[data-sheet="${i}"]`), box = document.getElementById('sheets'), X = p.k === 'pl' && !p.close ? [(p.pts[0][0] + p.pts[1][0]) / 2, (p.pts[0][1] + p.pts[1][1]) / 2] : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; let r = sh.getBoundingClientRect(); const k = r.width / SP.SHEET.W; box.scrollTop += r.top + (SP.SHEET.H - X[1]) * k - 300; r = sh.getBoundingClientRect(); return { x: r.left + X[0] * k, y: r.top + (SP.SHEET.H - X[1]) * k }; } return null; }, `(${f})`);
  assert.ok(q, `there is one: ${f}`); const o = await (await page.$('#spliceSheet iframe')).boundingBox(); await page.mouse.click(o.x + q.x, o.y + q.y); await page.waitForTimeout(150);
}
const lit = (fr) => fr.evaluate(() => ({ way: document.querySelectorAll('.otr .m').length, naps: document.querySelectorAll('.otr .z').length, says: document.getElementById('oPick').hidden ? '' : document.querySelector('#oPick .t').innerText.replace(/\s+/g, ' ') }));
const rec = (page, id) => page.evaluate((i) => { const r = window.__polecam.points.find((x) => String(x.id) === i); return { id: r.poleId, st: r.status, odf: (r.boq || {}).odf, cid: r.closureId, clo: (r.boq || {}).clo, cloSt: (r.boq || {}).cloSt }; }, id);

test('a tap lights the way of a 1:4, a port, a fiber; Esc takes it off; a leg’s number goes to its other end', async () => {
  const { page, fr, errors, ctx } = await open(R.COMPUTER); await fr.click('[data-view="det"]'); await fr.waitForSelector('.osh svg');
  await tap(page, fr, (p) => p.tr && p.tr[0] === 'l' && p.close); let g = await lit(fr); assert.match(g.says, /^L901 1:4 ODF port 2 → L901_N01, L901_N02, L901_N03, L901_N04$/); assert.equal(g.naps, 4); assert.ok(g.way > 10, `${g.way} lines`);
  await tap(page, fr, (p) => p.tr && p.tr[0] === 'p' && p.tr[1] === 3 && p.k === 'pl'); g = await lit(fr); assert.match(g.says, /^ODF port 3 L902 1:4 → L902_N01/); assert.equal(g.naps, 3);
  await tap(page, fr, (p, B) => p.tr && p.tr[0] === 'o' && p.k === 'pl' && !p.close && B.lcp[p.tr[1]].outs[p.tr[2]].path.length > 0); g = await lit(fr); assert.match(g.says, /^L901, output \d ODF port 2 → L901_N0\d$/); assert.equal(g.naps, 1);
  await tap(page, fr, (p) => p.tr && p.tr[0] === 'p' && p.tr[1] === 40 && p.k === 'pl'); g = await lit(fr); assert.match(g.says, /^ODF port 40 Spare: F40 of FEEDER 1/); assert.equal(g.naps, 0);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); assert.deepEqual(await lit(fr), { way: 0, naps: 0, says: '' });
  const top = () => fr.evaluate(() => document.getElementById('sheets').scrollTop), at = await fr.evaluate(() => { document.getElementById('sheets').scrollTop = 0; return 0; });
  await tap(page, fr, (p) => p.lk && p.lk[0] === 'leg2' && p.lk[1] === 1 && p.close); assert.ok(await top() > at + 100, 'gone to the leg'); assert.equal(await fr.evaluate(() => document.querySelectorAll('.oring.go').length), 1); const y = await fr.evaluate(() => { const r = document.querySelector('.oring.go').getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; }); assert.equal(y, true, 'the other end in view');
  assert.deepEqual(errors, []); await ctx.close();
});
test('the ODF’s and a closure’s ID, size and status, changed in their panel: on the record, on the drawing, and undone', async () => {
  const { page, fr, errors, ctx, L } = await open(R.COMPUTER), odf = L.id('odf'), f2 = L.id('f2'), was = await rec(page, odf), wc = await rec(page, f2); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg');
  const openIt = (ref) => fr.evaluate((r) => window.AskPage.panel().open(r), ref); assert.equal(await openIt(`pt:${odf}`), true); await fr.waitForSelector('[data-eown="name"]');
  await fr.fill('[data-eown="name"]', 'odf-77'); await fr.press('[data-eown="name"]', 'Enter'); await fr.selectOption('[data-eown="size"]', '72'); await fr.click('[data-act="eex"][data-v="1"]'); await Q.saved(page, fr);
  assert.deepEqual(await rec(page, odf), { ...was, id: 'ODF-77', st: 'Existing', odf: '72F' }); const words = () => fr.evaluate(() => document.getElementById('sheets').textContent); assert.match(await words(), /ODF-77/); assert.match(await words(), /72 PORTS/);
  await fr.click('#undoBtn'); await fr.click('#undoBtn'); await fr.click('#undoBtn'); await Q.saved(page, fr); assert.deepEqual(await rec(page, odf), was, 'undone, all three'); assert.doesNotMatch(await words(), /ODF-77/);
  const clo = await fr.evaluate((id) => 'clo:' + window.AskPage.state.B.joints.find((j) => j.node === id).fid, f2); assert.equal(await openIt(clo), true); await fr.waitForSelector('[data-eown="name"]'); await fr.fill('[data-eown="name"]', 'CL-88'); await fr.press('[data-eown="name"]', 'Enter'); await fr.selectOption('[data-eown="size"]', '144C'); await fr.click('[data-act="eex"][data-v="1"]'); await Q.saved(page, fr);
  assert.deepEqual(await rec(page, f2), { ...wc, cid: 'CL-88', clo: '144C', cloSt: 'Existing' }); assert.match(await words(), /CL-88/); assert.deepEqual(errors, []); await ctx.close();
});
test('an LCP put on another port, another fiber, or a spare port with its fiber, from the ODF; on a phone each control is 44 px high', async () => {
  const { page, fr, errors, ctx, L } = await open(R.PHONE); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${L.id('odf')}`); await fr.waitForSelector('[data-eown="name"]');
  const low = await fr.evaluate(() => [...document.querySelectorAll('.oedt input, .oedt select, .oedt button')].map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 44)); assert.deepEqual(low, []);
  /* (changed on purpose in Beta 8.1, the owner, 31 Dec 2026: "transfer the LCP ID on which port it is being use to accommodate the scenario that a some port of the ODF is damage or some Fibers is damage") from a free port: an LCP put on it with its own fiber, its ID with it; one tap gives it the port's
     number; from its own port: to another port, another fiber, or a port with the fiber that is on it */
  const pick = (n) => fr.evaluate((k) => { [...document.querySelectorAll(`#elp [data-act="efb"][data-f="${k}"]`)][0].dispatchEvent(new MouseEvent('click', { bubbles: true })); }, n), opts = () => fr.evaluate(() => [...document.querySelectorAll('[data-lcpmv] option')].map((o) => [o.value, o.textContent, o.parentElement.label || ''])), L901 = () => fr.evaluate(() => { const l = window.AskPage.state.B.lcps.find((x) => x.pole.endsWith('a2')); return [l.id, l.feed.port, l.feed.path[0].f]; });
  assert.deepEqual(await L901(), ['L901', 2, 2]); await pick(50); await fr.waitForSelector('[data-lcpmv]'); assert.ok(await fr.evaluate(() => document.querySelector('[data-lcpmv]').getBoundingClientRect().height) >= 43.5); const v = (await opts()).find((o) => /^L901 /.test(o[1])); assert.ok(v, 'L901 is offered'); assert.match(v[1], /now P2$/); await fr.selectOption('[data-lcpmv]', v[0]); await Q.saved(page, fr);
  assert.deepEqual(await L901(), ['L901', 50, 2], 'its fiber and its ID with it'); assert.ok((await Q.kept(page, P)).A); assert.match(await fr.textContent('.selbar'), /Its ID stays with it\. Port 50 is the port of L921\..*Name it L921, by its port/); await fr.click('.selbar [data-act="elno"]'); await page.waitForTimeout(400); assert.deepEqual(await L901(), ['L921', 50, 2], 'the port’s number, asked for'); await fr.click('#undoBtn'); await fr.click('#undoBtn'); assert.deepEqual(await L901(), ['L901', 2, 2]);
  await pick(2); await fr.waitForSelector('[data-lcpmv]'); const o = await opts(), g = (w) => o.filter((x) => x[2].startsWith(w)); assert.ok(g('Another port, the same fiber F2').length > 3 && g('Another fiber, the same port P2').length > 3 && g('Another port with its own fiber').length > 3, JSON.stringify([...new Set(o.map((x) => x[2]))])); await fr.selectOption('[data-lcpmv]', g('Another fiber').find((x) => /^F30 /.test(x[1]))[0]); await page.waitForTimeout(400); assert.deepEqual(await L901(), ['L901', 2, 30], 'another fiber, its port and ID as before');
  await fr.click('#undoBtn'); await page.waitForTimeout(500); await pick(2); await page.waitForTimeout(700); if (!(await fr.$('[data-lcpmv]'))) await pick(2); await fr.selectOption('[data-lcpmv]', g('Another port with its own fiber').find((x) => /^P50 · F50$/.test(x[1]))[0]); await page.waitForTimeout(400); assert.deepEqual(await L901(), ['L901', 50, 50]); assert.deepEqual(errors, []); await ctx.close();
});
