/* Regression test (data links 27 and 28; the owner, 25 Dec 2026, asked what an LCP on a port picked by hand does when its fiber is changed: "It keeps that port (as set)"). What the user saw: L902 put on
   the ODF's spare port 50 on the splicing drawing; the ODN network page still said ODF F3. Changed to F5 there, the page said ODF F5 while the splicing said "L904 has no feed"; and with L901 put on
   F3, the wrong LCP had port 50.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule: with splicing kept, each LCP's ODF port is the splicing's own on every page ("set on the splicing" when it is not the one the rules give), and one with no feed says so, with why and Show.
   When LCP fibers change (Change on the ODN network page, or the splicing page), the splices made by hand go along: an LCP on the rules' port follows the rules, one on a port picked by hand keeps it,
   those that move along with it too, a taken port: the two change places, spare splices stay. Automatic: the rules' fiber and the rules' port. The question says what the port does.
   (Beta 7.80, the owner: "LCP ID … must be based on the odf ports it leads to": an LCP put on port 50 by hand is L921, that port's number, and keeps it with the port.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, _odnbig.cjs, _odnv1.cjs).
   Run: node --test tests/regression/link-odn-spare-port-same-on-every-page.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), H2 = require('./_odnspl.cjs'), H1 = require('./_odnv1.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

/** On the ODN network page: { 'DP-A5': [its name, its fiber, its ODF port (0: no feed), 'by hand' or ''] }, and each LCP's words; the page stays open. */
async function network(page) {
  await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnlcp', { timeout: 15000 }); await page.waitForTimeout(500);
  const L = await page.evaluate(() => [...document.querySelectorAll('#odnNetB .odnlcp')].map((e) => ({ n: e.querySelector('b').textContent, w: e.querySelector('.odnrow .grow').textContent, all: e.innerText, no: (e.querySelector('.odnofeed span') || {}).textContent || '' }))), at = {}, words = {};
  L.forEach((x) => { const m = /^F(\d+) · (?:ODF (?:F|port )(\d+)(?: \(F\d+\))? · )?(?:no feed · )?at (DP-[A-Z0-9]+)/.exec(x.w); assert.ok(m, x.w); at[m[3]] = [x.n, +m[1], +m[2] || 0, /set on the splicing/.test(x.w) ? 'by hand' : '']; words[m[3]] = x; }); return { at, words };
}
/** On the splicing page: the ports in its model and in its fiber table, and what is to fix about a feed. */
async function splicing(page) {
  await R.closeAll(page); const fr = await Q.openSplicing(page), s = await K.onSplicing(fr), at = await fr.evaluate(() => Object.fromEntries(window.AskPage.state.B.lcps.map((l) => [l.at, [l.name, l.f, l.feed.port]]))); await fr.click('#doneBtn'); await page.waitForTimeout(400);
  return { at, ports: s.ports, feeds: s.fix.filter((t) => /feed/.test(t)) };
}
/** The same on every page: want { 'DP-A5': [name, fiber, port, 'by hand'?] }. */
async function same(page, want, why) {
  const n = await network(page), s = await splicing(page), sorted = K.sorted, short = (o) => sorted(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.slice(0, 3)]))); assert.deepEqual(sorted(n.at), sorted(Object.fromEntries(Object.entries(want).map(([k, v]) => [k, [v[0], v[1], v[2], v[3] || '']]))), `${why}: the ODN network page`);
  assert.deepEqual(sorted(s.at), short(want), `${why}: the splicing`); assert.deepEqual(sorted(s.ports), sorted(Object.fromEntries(Object.entries(want).filter(([, v]) => v[2]).map(([k, v]) => [k, v[2]]))), `${why}: the fiber table`); if (Object.values(want).every((v) => v[2])) assert.deepEqual(s.feeds, [], `${why}: nothing about a feed to fix`); return n;
}
/** An LCP put on an ODF port, on the splicing drawing, and named by it. (changed on purpose in Beta 8.1, the owner, 31 Dec 2026: "the same with the Access/Core"; "transfer the LCP ID on which port it is being use": from the port it is on, Move … to: another port with its own fiber; its ID is the port's when
    asked) same: with the fiber it has, from the port it goes to; its ID as it was. */
async function onPort(page, L, name, port, same) {
  await R.closeAll(page); const fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${L.id('odf')}`); await fr.waitForSelector('#tmType'); const at = await fr.evaluate((n) => window.AskPage.state.B.lcps.find((l) => l.name === n).feed.port, name);
  await fr.evaluate((f) => { document.querySelector(`#elp [data-act="efb"][data-f="${f}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, same ? port : at); await fr.waitForSelector('[data-lcpmv]'); const v = await fr.evaluate(([n, s, to]) => [...document.querySelectorAll('[data-lcpmv] option')].filter((o) => (s ? o.textContent.startsWith(`${n} `) : o.value.startsWith('s|') && o.value.endsWith(`|${to}`))).map((o) => o.value)[0], [name, !!same, port]); assert.ok(v, `${name} is offered on port ${port}`);
  await fr.selectOption('[data-lcpmv]', v); await page.waitForTimeout(250); if (!same) { await fr.click('.tmnote [data-act="elno"]'); await page.waitForTimeout(250); } await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400);
}
/** Change on the ODN network page: the question, answered with the button that starts so (none: Cancel). */
async function change(page, pole, button) {
  const n = await network(page), name = n.at[pole][0]; await page.evaluate((k) => { [...document.querySelectorAll('#odnNetB .odnlcp')].find((e) => e.querySelector('b').textContent === k).querySelector('button').click(); }, name); const q = await R.asked(page), b = q.b.find((t) => t.startsWith(button)); assert.ok(b, `${button}: ${q.b}`); await R.press(page, b); await R.settled(page); return q;
}
const START = { 'DP-A2': ['L901', 2, 2], 'DP-A5': ['L902', 3, 3], 'DP-B2': ['L906', 14 - 12, 14] }, ON50 = { ...START, 'DP-A5': ['L921', 3, 50, 'by hand'] }, F5 = { ...START, 'DP-A5': ['L921', 5, 50, 'by hand'] };

test('computer: L902 on spare port 50: the same port on every page and in the As-Built; to F5: it keeps port 50, fed; Automatic; L901 to F3; taken apart: said', { timeout: 420000 }, async () => {
  const P = 'DEMO LINK SPARE PORT', L = W.toApp(P), { page, ctx, errors } = await env.open({ user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await onPort(page, L, 'L902', 50); await same(page, ON50, 'on port 50');
    // the As-Built started from it
    await N.newProject(page, { name: `${P} BUILT`, purpose: 'As-built', from: P }); await N.synced(page); await same(page, ON50, 'the As-Built'); await R.openProject(page, P); await N.synced(page);
    // another fiber on the ODN network page: the port stays; an approval is ended by it, as before
    await page.evaluate((n) => { const V = window.__polecam; V.S.meta[n] = { ...V.S.meta[n], approval: { name: 'DEMO INSPECTOR', at: '2026-12-20T01:00:00.000Z' } }; }, P);
    let q = await change(page, 'DP-A5', 'Cancel'); assert.match(q.x, /ODF port 50.*(stays|keeps)/, 'the question says what the port does'); assert.ok(q.b.includes('Automatic'), 'only the port picked by hand: Automatic is offered'); await same(page, ON50, 'Cancel'); assert.ok(await page.evaluate((n) => window.__polecam.S.meta[n].approval, P));
    await change(page, 'DP-A5', 'F5 '); await same(page, F5, 'to F5 on the ODN network page'); assert.equal(await page.evaluate((n) => window.__polecam.S.meta[n].approval || null, P), null, 'the approval is ended');
    await change(page, 'DP-A5', 'Automatic'); await same(page, START, 'Automatic'); assert.equal((await Q.kept(page, P)).A.joins, undefined, 'nothing spliced by hand is left'); q = await change(page, 'DP-A5', 'Cancel'); assert.ok(!q.b.includes('Automatic')); assert.doesNotMatch(q.x, /port \d+/, 'on the rules\' port: the question as before');
    // the same change on the splicing page: the same result; one Undo; Back to the rules
    await onPort(page, L, 'L902', 50); let fr = await Q.openSplicing(page); const k = `${L.id('a5')}:1`, tap = async (s) => { await fr.click(s); await page.waitForTimeout(150); }; await tap(`[data-act="feed"][data-lcp="${k}"]`); assert.ok(await fr.$('#ovl [data-act="feedauto"]'), 'Back to the rules, offered for the port alone'); await tap('#ovl [data-act="setfeed"][data-f="5"]'); await Q.saved(page, fr);
    const now = () => fr.evaluate((x) => { const l = window.AskPage.state.B.lcp[x]; return [l.name, l.f, l.feed.port]; }, k); assert.deepEqual(await now(), ['L921', 5, 50]); await tap('#ovl .btnrow [data-act="close"]'); await fr.click('#doneBtn'); await page.waitForTimeout(400); await same(page, F5, 'to F5 on the splicing page');
    fr = await Q.openSplicing(page); await tap(`[data-act="feed"][data-lcp="${k}"]`); await tap('#ovl [data-act="feedauto"]'); assert.deepEqual(await now(), ['L902', 3, 3]); await tap('#ovl .btnrow [data-act="close"]'); await tap('#undoBtn'); assert.deepEqual(await now(), ['L921', 5, 50], 'one Undo: the fiber and the port'); await tap('#redoBtn'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400); await same(page, START, 'Back to the rules');
    // L901 to F3 on the ODN network page: the LCP after it follows with its own port 50, L901's own does not get it; and on the splicing page the two change places
    await onPort(page, L, 'L902', 50); await change(page, 'DP-A2', 'F3 '); await same(page, { ...START, 'DP-A2': ['L902', 3, 3], 'DP-A5': ['L921', 4, 50, 'by hand'] }, 'L901 to F3'); await change(page, 'DP-A2', 'Automatic'); await same(page, ON50, 'and back');
    fr = await Q.openSplicing(page); await tap(`[data-act="feed"][data-lcp="${L.id('a2')}:1"]`); await tap('#ovl [data-act="setfeed"][data-f="3"]'); await tap('#ovl .btnrow [data-act="close"]'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400); await same(page, { ...START, 'DP-A2': ['L902', 3, 3], 'DP-A5': ['L921', 2, 50, 'by hand'] }, 'the two change places');
    // its splice taken apart in the closure: its row says so, with why, and Show
    fr = await Q.openSplicing(page); await tap(`[data-act="clo"][data-fid="${L.id('r2')}"]`); await tap('#ovl .ofb.b[data-f="3"]'); await tap('#ovl .ofb.a[data-f="3"]'); await Q.saved(page, fr); await tap('#ovl .btnrow [data-act="close"]'); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const n = await same(page, { ...START, 'DP-A2': ['L902', 3, 0], 'DP-A5': ['L921', 2, 50, 'by hand'] }, 'taken apart'); assert.match(n.words['DP-A2'].no, /no feed.*F3 of SUB-FEEDER 1 is not spliced at CL-01/i); assert.equal(n.words['DP-A5'].no, '');
    await network(page); await page.evaluate(() => document.querySelector('#odnNetB .odnofeed button').click()); await page.waitForTimeout(900); assert.equal(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length), 0, 'Show: the map'); await change(page, 'DP-A2', 'Automatic'); /* (F2 was given to the other one by hand: the next free fiber, F3, and its port) */ await same(page, { ...START, 'DP-A2': ['L902', 3, 3], 'DP-A5': ['L921', 2, 50, 'by hand'] }, 'Automatic splices it again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a port set at the ODF itself (beta 8.1): the same on every page, its ID too; another fiber keeps the port; Automatic gives back both; taken off its port: said, and Automatic puts it back', { timeout: 300000 }, async () => {
  const P = 'DEMO LINK ODF PORT', L = W.toApp(P), { page, ctx, errors } = await env.open({ user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try {
    await N.synced(page); await onPort(page, L, 'L902', 50, true); assert.equal((await Q.kept(page, P)).A.joins, undefined, 'no splice changed'); const n = await same(page, { ...START, 'DP-A5': ['L902', 3, 50, 'by hand'] }, 'at the ODF'); assert.match(n.words['DP-A5'].w, /^F3 · ODF port 50 \(F3\) · at DP-A5 · port set on the splicing/);
    let q = await change(page, 'DP-A5', 'Cancel'); assert.match(q.x, /It is on ODF port 50, set on the splicing: it keeps that port\. Automatic gives it back the fiber and the port of the rules\./); assert.ok(q.b.includes('Automatic')); await change(page, 'DP-A5', 'F5 '); await same(page, { ...START, 'DP-A5': ['L904', 5, 50, 'by hand'] }, 'to F5: the same port, the number of its fiber');
    await change(page, 'DP-A5', 'Automatic'); await same(page, START, 'Automatic'); assert.equal((await Q.kept(page, P)).A.ports, undefined, 'the ODF by the rules');
    const fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${L.id('odf')}`); await fr.fill('#tmType', 'off P3'); await fr.click('#tmTypeGo'); await page.waitForTimeout(300); await fr.click('[data-askyes]'); await page.waitForTimeout(300); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const at = (await network(page)); assert.deepEqual(at.at['DP-A5'].slice(0, 3), ['L902', 3, 0]); assert.match(at.words['DP-A5'].no, /F3 of FEEDER 1 is on no port of the ODF/); q = await change(page, 'DP-A5', 'Cancel'); assert.match(q.x, /Its fiber is on no port of the ODF/); await change(page, 'DP-A5', 'Automatic'); await same(page, START, 'Automatic: on its port again'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('phone: the row, the row with no feed and Change fit the screen; the question before a version change says the port it is on now', { timeout: 300000 }, async () => {
  const P = 'DEMO LINK SPARE PHONE', L = W.toApp(P), { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await onPort(page, L, 'L906', 51); await onPort(page, L, 'L902', 50); await same(page, { ...ON50, 'DP-B2': ['L922', 2, 51, 'by hand'] }, 'two on spare ports'); await change(page, 'DP-A5', 'F5 '); await same(page, { ...F5, 'DP-B2': ['L922', 2, 51, 'by hand'] }, 'to F5');
    let fr = await Q.openSplicing(page); const tap = async (s) => { await fr.click(s); await page.waitForTimeout(150); }; await tap(`[data-act="clo"][data-fid="${L.id('r2')}"]`); await tap('#ovl .ofb.a[data-f="2"]'); await tap('#ovl .ofb.b[data-f="2"]'); await Q.saved(page, fr); await tap('#ovl .btnrow [data-act="close"]'); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    await network(page); const G = await page.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll('#odnNetB .odnlcp')].map((e) => ({ over: [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > w + 0.5).length, low: [...e.querySelectorAll('.odnofeed button')].map((b) => Math.round(b.getBoundingClientRect().height)).filter((h) => h < 44), words: Math.min(...[...e.querySelectorAll('.odnofeed span, .odnrow .grow')].map((s) => s.getBoundingClientRect().width)) })); });
    assert.ok(G.length === 3 && G.every((g) => !g.over && !g.low.length && g.words > 120), JSON.stringify(G)); await R.closeAll(page);
    await N.openDetails(page); await page.click('#curOdnVer .chip[data-v="1"]'); const q = await R.asked(page); assert.match(q.x, /L922/); assert.match(q.x, /ODF port 8, now 51/, q.x); await R.press(page, 'Cancel'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/* The rule by itself, over many changes one after the other, on three networks (one with 60 LCPs, one with a leg's LCPs on its branch: two closures on their way): every LCP fed, one LCP on a port, a port
   picked by hand kept, the others on the rules' ports, the spare splices as many as before. */
const BIG = require('./_odnbig.cjs').net(), NETS = [['Version 2', (m, A) => H2.plan(null, m, A), 2], ['Version 2, a larger one', (m, A) => H2.plan({ G: BIG }, m, A), 2], ['Version 1', (m, A) => H1.plan(null, m, A), 1]];
for (const [name, plan] of NETS) for (const all of [false, true]) test(`${name}${all ? ', the spares spliced too' : ''}: fibers changed again and again`, () => {
  const X = H2.X; let s = 7; const rnd = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; }, rule = (B, l) => B.legs.find((g) => g.keys.includes(l.key)).f0 + l.f, spares = (B) => B.joints.map((j) => j.pairs.length);
  let lcp = {}, A = {}, B = plan({ lcp }, A), hand = {}, kept = 0, moved = 0; if (all) { for (const j of B.joints) { A = X.joinAll(plan({ lcp }, A), j.fid, true); } B = plan({ lcp }, A); }
  for (let i = 0; i < 40; i++) {
    const l = B.lcps[rnd(B.lcps.length)], step = i % 4;
    if (step === 0) { const C = X.portChoices(B, l.key).filter((q) => !q.now), q = C[rnd(C.length)]; if (!q) continue; const o = B.lcps.find((x) => x.feed.port === q.port), was = l.feed.port, A2 = X.setPort(B, l.key, q.port); if (!A2) continue; A = A2; B = plan({ lcp }, A); for (const x of o ? [l, o] : [l]) { const y = B.lcp[x.key]; if (y.feed.port === rule(B, y)) delete hand[x.key]; else hand[x.key] = y.feed.port; } assert.equal(B.lcp[l.key].feed.port, q.port); if (o) assert.equal(B.lcp[o.key].feed.port, was); }
    else { const n0 = spares(B), F = X.feedFibers(B, l.key), auto = step === 3 && lcp[l.key], H = auto ? Object.fromEntries(Object.entries(lcp).filter(([k]) => k !== l.key)) : X.setFeed(B, { lcp }, l.key, F[rnd(F.length)].f); if (plan({ lcp: H }, {}).lcps.some((x) => !x.feed.ok)) continue; /* (more LCPs than the leg has fibers: the rules feed no such one) */ const before = Object.fromEntries(B.lcps.map((x) => [x.key, [x.f, x.feed.port]])), A2 = X.refeed(B, H, auto ? l.key : ''); A = A2; lcp = H; B = plan({ lcp }, A);
      assert.deepEqual(spares(B), n0, `${i}: as many splices in each closure`); if (auto) delete hand[l.key]; const taken = new Set(B.lcps.filter((x) => !hand[x.key]).map((x) => rule(B, x)));
      B.lcps.forEach((x) => { assert.ok(x.feed.ok, `${i}: ${x.name}: ${x.feed.why}`); const p = hand[x.key]; if (before[x.key][0] !== x.f) moved++; if (!p) { assert.equal(x.feed.port, rule(B, x), `${i}: ${x.name} on the rules' port`); return; } if (!taken.has(p)) { assert.equal(x.feed.port, p, `${i}: ${x.name} keeps its port`); kept++; } if (x.feed.port === rule(B, x)) delete hand[x.key]; else hand[x.key] = x.feed.port; }); }
    const on = B.lcps.map((x) => x.feed.port); assert.equal(new Set(on).size, on.length, `${i}: one LCP on a port`);
  }
  assert.ok(kept > 5 && moved > 10, `${kept} kept, ${moved} moved`);
});
test('nothing spliced by hand: the answers stay as they are; one taken apart stays apart, and Automatic splices it', () => {
  const X = H2.X, B = H2.plan(), k = 'a5:1', A0 = { started: true }, B0 = H2.plan(null, {}, A0); assert.deepEqual(X.refeed(B0, X.setFeed(B0, {}, k, 5)), A0); const A1 = X.setJoin(B, 'r2', 3, 3), B1 = H2.plan(null, {}, A1); assert.equal(B1.lcp[k].feed.ok, false); assert.equal(X.ownPort(B1, k), true); assert.equal(X.ownPort(B1, 'a2:1'), false);
  /* two LCPs given one fiber by hand (said, as before): the one on port 50 keeps its splice, and the other one's change back leaves it alone */ const h5 = { [k]: { f: 5 } }, A5 = X.refeed(H2.plan(null, {}, X.setPort(B, k, 50)), h5), B5 = H2.plan(null, { lcp: h5 }, A5), two = { ...h5, 'a2:1': { f: 5 } }, A6 = X.refeed(B5, two), B6 = H2.plan(null, { lcp: two }, A6), B7 = H2.plan(null, { lcp: h5 }, X.refeed(B6, h5, 'a2:1'));
  assert.deepEqual(A6.joins, { r2: [[50, 5]] }); assert.deepEqual([B7.lcp[k].feed.port, B7.lcp['a2:1'].feed.port, B7.lcp['a2:1'].f], [50, 2, 2]);
  const H = X.setFeed(B1, {}, k, 5), B2 = H2.plan(null, { lcp: H }, X.refeed(B1, H)); assert.equal(B2.lcp[k].feed.ok, false, 'apart by hand: not spliced by a change of its fiber'); assert.equal(B2.lcp['a2:1'].feed.port, 2); const A3 = X.refeed(B2, {}, k), B3 = H2.plan(null, {}, A3); assert.deepEqual([B3.lcp[k].f, B3.lcp[k].feed.port, A3.joins], [3, 3, undefined]);
});
