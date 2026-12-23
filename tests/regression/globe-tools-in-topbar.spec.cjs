/* REGRESSION TEST. Found: 2026-12-22 (the owner's request on Beta 7.66). Fixed in: Beta 7.67 / 2.45.68.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/globe-tools-in-topbar.spec.cjs
   What the owner asked for: "on computer setup, the default is Globe not capture. if Globe is set then these buttons … must be available always ..
   may be we can use this project button on top to be a toolbar holding the globe set of buttons... now the top will have a app version, toolbar +
   projects + refresh." So: a computer opens in the Globe view, also when it was closed in the Capture view; Folder, Pin, Path, Polygon, Import and
   Export KMZ are in the top bar all the time that view shows, between the app's version and the project; the Capture view and a phone have none.
   Tried at 1366 × 768 and at 1180 × 600, the smallest window with the computer's layout, with larger text and in both themes. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });
const bar = (page) => page.evaluate(() => {
  const r = (id) => { const e = document.getElementById(id), b = e.getBoundingClientRect(); return e.getClientRects().length ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width) } : null; };
  const B = [...document.querySelectorAll('#ggBar button')];
  return { tb: r('topbar'), brand: r('brandBtn'), gg: r('ggBar'), pb: r('projectBtn'), sync: document.getElementById('syncBtn') && r('syncBtn'), cap: document.body.classList.contains('gg-cap'), wide: document.documentElement.scrollWidth - innerWidth,
    names: B.map((b) => b.textContent.trim()), cut: B.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent.trim()), small: B.filter((b) => { const x = b.getBoundingClientRect(); return x.width && (x.height < 38 || x.width < 38); }).length }; });
const TOOLS = ['Folder', 'Pin', 'Path', 'Polygon', 'Import', 'Export KMZ'];

test('the tools are in the top bar from the start: the app and its version, the tools, the project, the refresh; they fit at the smallest computer window and with larger text, light and dark', async () => {
  for (const viewport of [T.DESK, T.SMALL]) for (const fs of ['', '1.3']) {
    const { ctx, page, errors } = await T.open({ viewport });
    // the tightest case: a long project name and the refresh (it shows when the phone has the team's online sheet)
    await page.evaluate(() => { document.getElementById('projectName').textContent = 'DEMO SITE WITH A VERY LONG NAME, NORTH OF THE MADE-UP RIVER · As-Built 2'; document.getElementById('syncBtn').hidden = false; });
    if (fs) await page.evaluate((v) => { document.documentElement.style.setProperty('--fs', v); window.dispatchEvent(new Event('resize')); }, fs);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme); await page.waitForTimeout(250);
      const b = await bar(page), at = `${viewport.width} px, text ${fs || '1'}, ${theme}`;
      assert.deepEqual(b.names, TOOLS, at); assert.deepEqual(b.cut, [], at); assert.equal(b.small, 0, at); assert.equal(b.wide <= 0, true, at);
      assert.ok(b.brand.r <= b.gg.l && b.gg.r <= b.pb.l && b.pb.r <= b.tb.r, `the order, with nothing over another: ${at} ${JSON.stringify(b)}`); assert.ok(b.sync && b.pb.r <= b.sync.l && b.sync.r <= b.tb.r, `the refresh last: ${at}`);
      assert.ok(b.gg.t >= b.tb.t && b.gg.b <= b.tb.b, `inside the bar: ${at}`); assert.ok(b.pb.w >= 120, `the project can be read: ${at} ${b.pb.w}`);
    }
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test('each tool works at once with no click on the Globe first; while a list is open it waits and says so; they stay after each', async () => {
  const { ctx, page, errors } = await T.open(); const items = () => page.evaluate(() => window.__polecam.globe.G.items.map((x) => x.type));
  await page.evaluate(() => window.__polecam.map.setView([7.1005, 125.6012], 17, { animate: false })); await page.waitForTimeout(300);
  for (const [g, tool] of [['pin', 'pin'], ['line', 'line'], ['poly', 'poly']]) {
    const b = await page.$(`#ggBar [data-g="${g}"]`); assert.ok(b, g); await b.click(); assert.equal(await page.evaluate(() => (window.__polecam.globe.D || {}).tool), tool); assert.equal(await b.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.equal((await bar(page)).names.length, 6, 'the tools stay');
  }
  const lay = () => page.evaluate(() => Math.round(document.getElementById('ggLay').getBoundingClientRect().height)); const h0 = await lay(); assert.ok(h0 <= 125, `an empty Layers leaves the room to the Projects: ${h0}`);
  await page.click('#ggBar [data-g="pin"]'); await page.mouse.click(800, 380); await page.waitForTimeout(400); assert.deepEqual(await items(), ['pin']);
  assert.ok(await lay() > h0 + 60, 'something in it: its usual height');
  await page.evaluate(() => { const e = document.getElementById('ggEdDone'); if (e && e.getClientRects().length) e.click(); });
  await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500);
  await page.evaluate(() => { window.__toasts.length = 0; document.querySelector('#ggBar [data-g="folder"]').click(); }); await page.waitForTimeout(250); assert.deepEqual(await items(), ['pin'], 'with Projects open: nothing made');
  assert.ok((await page.evaluate(() => window.__toasts)).some((t) => /^Close what is open first/.test(t)));
  assert.deepEqual(errors, []); await ctx.close();
});

test('a computer opens in the Globe view, also when it was closed in the Capture view; the Capture view has no Globe tools and the wide project button; a phone has none', async () => {
  const { ctx, page, errors } = await T.open(); const w0 = (await bar(page)).pb.w;
  assert.equal((await bar(page)).cap, false); await page.click('#captureBtn'); await page.waitForTimeout(300);
  let b = await bar(page); assert.equal(b.cap, true); assert.equal(b.gg, null, 'the Capture view: no Globe tools'); assert.ok(b.pb.w > w0, 'its project button takes the room, as before');
  await T.boot(page); b = await bar(page); assert.equal(b.cap, false, 'opened again: the Globe view'); assert.ok(b.gg);
  assert.deepEqual(errors, []); await ctx.close();
  const ph = await T.open({ phone: true }); assert.equal(await ph.page.evaluate(() => { const e = document.getElementById('ggBar'); return !!e && e.getClientRects().length > 0; }), false); assert.deepEqual(ph.errors, []); await ph.ctx.close();
});
