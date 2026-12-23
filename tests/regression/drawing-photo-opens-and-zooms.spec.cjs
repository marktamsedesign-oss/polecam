/* What the owner asked (23 Dec 2026, two screen pictures): "is it possible that if the user double clicked the photo on the drawing, the app should open
   the photo details as shown on photo1. in the same way if a pole or pin is clicked on the drawing, a option to open photos is needed for that selected pins.
   i want this photo to be zoom in an out as needed by the user". Until then a double-click on a photo of the Drawing did nothing but select it, the tapped
   pin's card had no way to its photos, and a photo full size had two sizes only (a tap: nearer, a tap: whole).
   Found: 2026-12-23. Fixed in: Beta 7.70 / 2.45.71.
   The rule it guards (app.js drwDblPhoto / drwPhotoOpen / pvZoom): on the Drawing, in View and in Edit, a photo double-clicked (a finger: double-tapped; one
   tap does not) opens it full size over the Drawing: its ID, date and time, ‹ Drawing, the record's other photos, Open record, and its tools (✎ Box · FOC ·
   Text, ⊥ Model, Read ID: the record opens over the Drawing on that photo). ‹ Drawing, × and Back: the Drawing where it was. The tapped pin's card has
   Photo, or Photos (n), when its record has any. Every full-size photo zooms from the whole photo to 10 times: two fingers, the wheel, − and +, the keys
   − + 0, a tap; what is under the fingers stays there; one finger or the mouse moves it, and that is neither a tap nor a swipe to the next photo.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, picture and place is made up.
   Run: node --test tests/regression/drawing-photo-opens-and-zooms.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const PIDS = ['cftp02', 'pz-b', 'pz-c', 'cftp03'];
const edit = (b) => { const r = (id) => b.recs.find((x) => x.id === id); r('cftp02').photos = [{ pid: 'cftp02', label: 'Photo' }, { pid: 'pz-b', label: 'Detail' }, { pid: 'pz-c', label: 'Photo' }]; r('cftp03').photos = [{ pid: 'cftp03', label: 'Photo' }]; r('cftp04').photos = []; };
/** Pictures big enough to zoom (900 x 1200, a pole on a sky), in place of the small ones the helper keeps. */
const pictures = (page) => page.evaluate(async (ids) => {
  const mk = (n) => { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#9ec5e8'; g.fillRect(0, 0, 900, 1200); g.fillStyle = '#8d8d88'; g.fillRect(420, 90, 60, 1000); g.fillStyle = '#111'; g.font = '700 40px sans-serif'; g.fillText(`DEMO ${n}`, 380, 600); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); };
  const B = []; for (let i = 0; i < ids.length; i++) B.push({ id: ids[i], clean: await mk(i + 1), thumb: null });
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('photos', 'readwrite'); B.forEach((b) => tx.objectStore('photos').put(b)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; });
}, PIDS);
const pv = (page) => page.evaluate(() => window.__polecam.pv());
const opened = async (page, cap) => { assert.ok(await N.until(page, (c) => { const s = window.__polecam.pv(), i = document.getElementById('pvImg'); return s.open && s.img && i.naturalWidth > 600 && s.cap.includes(c); }, cap, 8), `the photo of ${cap}: ${JSON.stringify(await pv(page))}`); await N.wait(page, 450); return pv(page); };
const shut = async (page, why) => { assert.ok(await N.until(page, () => !window.__polecam.pv().open, null, 5), why); await N.wait(page, 300); };
/** Where the plan draws a record's photo, on the screen. */
const frame = async (page, id) => { const f = await page.evaluate((i) => window.__polecam.drwPh().frames.find((x) => x.id === i), id); assert.ok(f, `the photo of ${id} is on the plan`); return f; };
/** The photo as shown: its place and size, the box it moves in, zoomed or not, − and + off or not. */
const img = (page) => page.evaluate(() => { const r = document.getElementById('pvImg').getBoundingClientRect(), b = document.getElementById('pvScroll').getBoundingClientRect(), v = document.getElementById('photoView'); return { x: r.left, y: r.top, w: r.width, h: r.height, bx: b.left, by: b.top, bw: b.width, bh: b.height, zoomed: v.classList.contains('zoomed'), out: document.getElementById('pvZOut').disabled, in: document.getElementById('pvZIn').disabled }; });
const near = (a, b, t, why) => assert.ok(Math.abs(a - b) <= t, `${why}: ${a} for ${b}`);
/** Fingers on the screen, as a phone sends them. */
const fingers = async (page, steps) => { const c = await page.context().newCDPSession(page); for (const [type, pts] of steps) { await c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await N.wait(page, 25); } await c.detach(); };

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  const desk = dev === 'a computer';
  const twice = async (page, f) => { if (desk) await page.mouse.dblclick(f.x, f.y); else { await page.touchscreen.tap(f.x, f.y); await N.wait(page, 60); await page.touchscreen.tap(f.x, f.y); } };
  const once = async (page, f) => { if (desk) await page.mouse.click(f.x, f.y); else await page.touchscreen.tap(f.x, f.y); };
  const start = async () => { const P = N.proj({ splice2: N.SAVED, edit }), o = await N.open(env, { projects: N.set(P), photos: PIDS, dev: D }); await pictures(o.page); await N.template(o.page); await N.capture(o.page); await N.drawing(o.page); await N.planShown(o.page); return o; };

  test(`1. ${dev}: a photo of the Drawing double-${desk ? 'clicked' : 'tapped'} opens, in View and in Edit; closed any way, the Drawing where it was; its other photos, its record, its tools`, async () => {
    const { ctx, page, errors } = await start(); let f = await frame(page, 'cftp03'); const at = await N.look(page); assert.equal(at.mode, 'view');
    await once(page, f); await N.wait(page, 900); assert.equal((await pv(page)).open, false, 'one tap does not open it');
    await twice(page, f); let s = await opened(page, 'TP-1003'); assert.match(s.cap, /^TP-1003 · \w{3} \d{1,2}, 2026, \d\d:\d\d [AP]M$/, 'its ID, its date and time'); assert.equal(s.sub, 'Pole · Existing'); assert.equal(s.num, '', 'the only one'); assert.equal((await img(page)).zoomed, false, 'whole: the double-click does not zoom it too');
    const shown = () => page.evaluate(() => [...document.querySelectorAll('#photoView button')].filter((b) => b.offsetParent).map((b) => b.textContent)); assert.deepEqual(await shown(), ['×', '‹ Drawing', '−', '+', 'Open record', '✎ Box · FOC · Text', '⊥ Model', '🔍 Read ID']);
    for (const how of ['#pvBack', '#pvClose', 'back']) { if (how === 'back') await page.goBack(); else await page.click(how); await shut(page, how); assert.deepEqual(await N.sheets(page), ['drawing'], how); assert.deepEqual(await N.look(page), at, `${how}: where it was`); if (how !== 'back') { await twice(page, f); await opened(page, 'TP-1003'); } }

    /* Edit: the same, the photo selected under it; a slower second tap is not a double-tap */
    await page.click('#drawModeEdit'); await N.wait(page, 300); f = await frame(page, 'cftp02'); await once(page, f); await N.wait(page, 700); assert.equal((await pv(page)).open, false); const sel = () => page.evaluate(() => window.__polecam.drwMv().sels.join()); assert.equal(await sel(), 'ph:cftp02', 'one tap selects it, as before');
    await twice(page, f); s = await opened(page, 'TP-1002'); assert.equal(s.num, '1 / 3'); assert.match(s.cap, /^TP-1002 · Overview · /);
    if (desk) await page.keyboard.press('ArrowRight'); else await page.click('#pvNext'); s = await opened(page, 'Detail'); assert.equal(s.num, '2 / 3'); assert.deepEqual((await shown()).slice(-2), ['✎ Box · FOC · Text', '⊥ Model'], 'the ID is read on the first photo');
    await page.click('#pvPrev'); await opened(page, 'Overview'); await page.keyboard.press('Delete'); await page.click('#pvBack'); await shut(page, '‹ Drawing'); assert.equal(await sel(), 'ph:cftp02', 'still selected'); assert.equal(await page.evaluate(() => !!((window.__polecam.S.meta[window.__polecam.S.project] || {}).mvHide || {})['ph:cftp02']), false, 'Delete with the photo open deletes nothing of the plan'); assert.equal((await N.look(page)).mode, 'edit');

    /* its record, and its tools on that photo, over the Drawing */
    await twice(page, f); await opened(page, 'TP-1002'); await page.click('#pvRec'); assert.ok(await N.until(page, () => !document.getElementById('editor').hidden)); await N.wait(page, 500); assert.equal(await N.recId(page), 'TP-1002'); assert.deepEqual(await N.sheets(page), ['drawing', 'editor']); await page.goBack(); await N.wait(page, 700); assert.deepEqual(await N.sheets(page), ['drawing']);
    for (const [k, i] of [['the first photo', 0], ['another', 1]]) { await twice(page, f); await opened(page, 'TP-1002'); if (i) { await page.click('#pvNext'); await opened(page, 'Detail'); } await page.click('#pvBox');
      assert.ok(await N.until(page, () => !document.getElementById('boxer').hidden), k); await N.wait(page, 400); assert.deepEqual(await N.sheets(page), ['drawing', 'editor', 'boxer'], k); await page.goBack(); await N.wait(page, 500); await page.goBack(); await N.wait(page, 700); assert.deepEqual(await N.sheets(page), ['drawing'], `${k}: back to the Drawing`); }
    await twice(page, f); await opened(page, 'TP-1002'); await page.click('#pvRead'); assert.ok(await N.until(page, () => document.getElementById('photoView').classList.contains('reading') && !document.getElementById('editor').hidden), 'Read ID: the record, its photo ready to read'); assert.deepEqual(errors, []); await ctx.close();
  });

  test(`2. ${dev}: the tapped pin's card has its photos`, async () => {
    const { ctx, page, errors } = await start(); const show = async (id) => { await page.evaluate((i) => window.__polecam.drwShow(i), id); await N.wait(page, 350); return N.card(page); };
    let c = await show('cftp04'); assert.deepEqual(c.b, ['Open record', 'Show on map'], 'none: no button'); c = await show('cftp03'); assert.deepEqual(c.b, ['Open record', 'Photo', 'Show on map']); c = await show('cftp02'); assert.deepEqual(c.b, ['Open record', 'Photos (3)', 'Show on map']); assert.ok(c.in, JSON.stringify(c)); const at = await N.look(page);
    await page.click('#drawCardPh'); const s = await opened(page, 'TP-1002 · Overview'); assert.equal(s.num, '1 / 3'); await page.click('#pvBack'); await shut(page, '‹ Drawing'); assert.equal((await N.card(page)).t, c.t, 'the pin still picked'); assert.deepEqual(await N.look(page), at);
    await page.click('#drawModeEdit'); await N.wait(page, 300); c = await show('cftp02'); assert.deepEqual(c.b, ['Open record', 'Photos (3)', 'Show on map'], 'in Edit too'); assert.ok(c.in, JSON.stringify(c)); 
    // moved by hand in Edit, it has Back to automatic too: on a phone still one line and one row, every button in the card, in short words where the whole ones do not fit
    const num = () => page.evaluate(() => { const V = window.__polecam, m = V.drwMv().items.find((x) => x.id === 'num:cftp02'); return { x: m.x, y: m.y, on: V.drwMv().sels.join() }; });
    let n = await num(); for (let k = 0; k < 6 && n.on !== 'num:cftp02'; k++) { await once(page, n); await N.wait(page, 450); n = await num(); } assert.equal(n.on, 'num:cftp02', 'its number picked');
    await page.mouse.move(n.x, n.y); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(n.x, n.y - 5 * k); await N.wait(page, 20); } await page.mouse.up(); await N.wait(page, 500); c = await N.card(page);
    const names = c.b.filter((b) => !/^(Splicing|Open its|Add its)/.test(b)); assert.deepEqual(names, ['Open record', 'Photos (3)', 'Show on map', 'Back to automatic']);
    const K = await page.evaluate(() => { const k = document.getElementById('drawCard'), q = k.getBoundingClientRect(), B = [...k.querySelectorAll('.dcrow button')].filter((b) => b.offsetWidth); return { h: k.offsetHeight, rows: new Set(B.map((b) => b.offsetTop)).size, over: k.querySelector('.dcrow').scrollWidth - k.querySelector('.dcrow').clientWidth, out: B.filter((b) => b.getBoundingClientRect().right > q.right).length, said: B.map((b) => (parseFloat(getComputedStyle(b).fontSize) ? b.textContent : getComputedStyle(b, '::after').content.split('"')[1])) }; });
    if (!desk) { assert.ok(K.h <= 84, `one line and one row: ${JSON.stringify(K)}`); assert.deepEqual([K.rows, K.out, K.over <= 0], [1, 0, true], JSON.stringify(K)); assert.ok(K.said.every(Boolean) && K.said.includes('Photos (3)') && K.said.includes('Automatic'), JSON.stringify(K)); } else assert.ok(K.said.includes('Back to automatic'), JSON.stringify(K));
    await page.screenshot({ path: process.env.SHOT ? `${process.env.SHOT}-${desk ? 'pc' : 'ph'}.png` : env.tmp('card.png') }); assert.deepEqual(errors, []); await ctx.close();
  });

  test(`3. ${dev}: a photo zoomed as wanted: − and +, ${desk ? 'the wheel, the keys, the mouse' : 'two fingers, one finger'}, a tap`, async () => {
    const { ctx, page, errors } = await start(); await page.evaluate(() => window.__polecam.drwShow('cftp02')); await N.wait(page, 300); await page.click('#drawCardPh'); await opened(page, 'TP-1002'); const w0 = await img(page); assert.deepEqual([w0.zoomed, w0.out, w0.in], [false, true, false], 'whole: − off');
    assert.ok(w0.x >= -0.5 && w0.x + w0.w <= D.viewport.width + 0.5 && w0.y >= w0.by - 1 && w0.y + w0.h <= w0.by + w0.bh + 1, `all of it in sight: ${JSON.stringify(w0)}`);
    await page.click('#pvZIn'); let r = await img(page); near(r.w / w0.w, 1.5, 0.02, '+'); near(r.x + r.w / 2, r.bx + r.bw / 2, 2, 'in the middle'); await page.click('#pvZIn'); r = await img(page); near(r.w / w0.w, 2.25, 0.02, '+ again'); await page.click('#pvZOut'); await page.click('#pvZOut'); r = await img(page); near(r.w, w0.w, 1, '− twice'); near(r.x, w0.x, 1, 'where it was'); assert.deepEqual([r.zoomed, r.out], [false, true], 'whole again');
    for (let k = 0; k < 12 && !(await img(page)).in; k++) await page.click('#pvZIn'); r = await img(page); near(r.w / w0.w, 10, 0.1, 'ten times at most'); assert.equal(r.in, true, '+ off');

    /* a tap: the whole photo, then nearer where tapped; a double-tap is one tap */
    const P = [w0.x + w0.w * 0.3, w0.y + w0.h * 0.7], tapAt = async (x, y) => { if (desk) await page.mouse.click(x, y); else await page.touchscreen.tap(x, y); await N.wait(page, 420); };
    await tapAt(r.bx + r.bw / 2, r.by + r.bh / 2); r = await img(page); assert.equal(r.zoomed, false, 'a tap: whole'); await tapAt(P[0], P[1]); r = await img(page); near(r.w / w0.w, 2.6, 0.02, 'a tap: nearer'); near(r.y + r.h * 0.7, r.by + r.bh / 2, 3, 'what was tapped, in the middle');
    await tapAt(r.bx + r.bw / 2, r.by + r.bh / 2); await twice(page, { x: P[0], y: P[1] }); await N.wait(page, 420); r = await img(page); near(r.w / w0.w, 2.6, 0.02, 'a double-tap: nearer, and it stays');

    /* moved: neither a tap nor a swipe to the next photo */
    const M = [r.bx + r.bw / 2, r.by + r.bh / 2], q = r;
    if (desk) { await page.mouse.move(M[0], M[1]); await page.mouse.down(); for (let k = 1; k <= 6; k++) await page.mouse.move(M[0], M[1] + 15 * k); await page.mouse.up(); } else await fingers(page, [['touchStart', [M]], ...[1, 2, 3, 4, 5, 6].map((k) => ['touchMove', [[M[0], M[1] + 15 * k]]]), ['touchEnd', []]]);
    await N.wait(page, 420); r = await img(page); near(r.y - q.y, 90, 4, 'moved with it'); near(r.w, q.w, 1, 'as near as it was'); assert.equal((await pv(page)).num, '1 / 3');

    if (desk) { const X = [r.bx + r.bw * 0.5, r.by + r.bh * 0.4], fy = (X[1] - r.y) / r.h; await page.mouse.move(X[0], X[1]); await page.mouse.wheel(0, -240); await N.wait(page, 150); let z = await img(page); assert.ok(z.w > r.w * 1.2, `the wheel: nearer (${z.w} from ${r.w})`); near(z.y + fy * z.h, X[1], 3, 'what is under the pointer stays there');
      for (let k = 0; k < 20; k++) await page.mouse.wheel(0, 240); await N.wait(page, 150); z = await img(page); assert.equal(z.zoomed, false, 'back: whole, never smaller'); near(z.w, w0.w, 1, 'its size');
      await page.keyboard.press('+'); near((await img(page)).w / w0.w, 1.5, 0.02, 'the key +'); await page.keyboard.press('-'); near((await img(page)).w, w0.w, 1, 'the key −'); await page.keyboard.press('+'); await page.keyboard.press('0'); assert.equal((await img(page)).zoomed, false, 'the key 0: whole');
    } else { const c = [r.bx + r.bw / 2, r.by + r.bh / 2], fy = (c[1] - r.y) / r.h, pair = (d) => [[c[0], c[1] - d], [c[0], c[1] + d]]; await fingers(page, [['touchStart', pair(60)], ...[70, 80, 90, 100, 110, 120].map((d) => ['touchMove', pair(d)]), ['touchEnd', []]]); await N.wait(page, 420);
      let z = await img(page); near(z.w / r.w, 2, 0.08, 'two fingers twice as far apart: twice as near'); near(z.y + fy * z.h, c[1], 6, 'what is between them stays there'); assert.equal((await pv(page)).num, '1 / 3', 'not a swipe');
      await fingers(page, [['touchStart', pair(200)], ...[160, 120, 80, 40, 20].map((d) => ['touchMove', pair(d)]), ['touchEnd', []]]); await N.wait(page, 420); z = await img(page); assert.equal(z.zoomed, false, 'together: whole, never smaller'); near(z.w, w0.w, 1, 'its size');
      const y = w0.y + w0.h / 2; await fingers(page, [['touchStart', [[300, y]]], ...[260, 220, 180, 140].map((x) => ['touchMove', [[x, y]]]), ['touchEnd', []]]); await N.wait(page, 600); assert.equal((await pv(page)).num, '2 / 3', 'whole: a swipe goes to the next photo, as before'); assert.equal((await img(page)).zoomed, false); }
    await page.click('#pvZIn'); assert.equal((await img(page)).zoomed, true); await page.click((await pv(page)).num === '1 / 3' ? '#pvNext' : '#pvPrev'); await N.wait(page, 600); assert.equal((await img(page)).zoomed, false, 'the next one: whole'); assert.deepEqual(errors, []); await ctx.close();
  });
}
