/* Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   The owner, for ODN "also same with the access network": "can you show the whole ODF ports here? including the spare ... allow the ODF and closures sizes,
   names/id, existing or new be edited", and "can you add link highlighter (same on the access) showing where it passess thru if i clicked a fiber or NAP
   ports or ODF ports or Splitter (show NAPS it splitted into if a 1:4 splitter is selected or a ODF ports)". On ACCESS a tap stopped at the splitter.
   Here, in the app on a made-up project (an LCP 1x4 feeding two NAPs), with real taps on the drawings:
   - an ODF port that feeds the LCP, the LCP's splitter and the LCP's box (single line and detailed) each light their way and ring both NAPs;
   - one output of the splitter, or a NAP's own port, lights that NAP only; a port that feeds no splitter lights as before, with no NAP;
   - every port of an ODF larger than its cable is drawn; the ODF's size, ID and New / Existing are changed in its Details, one Undo back. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_splice-app.cjs');
const H = P.H;

const box = (b, id, napId, type) => { const r = b.recs.find((x) => x.id === id); Object.assign(r, { nap: true, napId }); Object.assign(r.boq, { napType: type, napSt: 'New' }); };
const edit = (b) => { box(b, 'd7tn05', 'LCP-0001', 'LCP 1x4'); box(b, 'd7tn10', 'NAP-0010', 'NAP 1x8'); box(b, 'd7tn20', 'NAP-0020', 'NAP 1x8'); b.meta.net = 'ACCESS'; };

test('ACCESS: a tap shows the NAPs behind a splitter; the ODF shows all its ports and is edited in its Details', { timeout: 100000 }, async (t) => {
  const env = await P.start(); t.after(() => env.stop());
  const b0 = H.F.build(); edit(b0); const pr = H.AK.fromApp(H.F.hostData(b0));
  const A = Object.assign(H.AK.freshAnswers(pr), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 3, countDone: true });
  const { page, errors } = await P.openApp(env, { edit, splice2: P.kept({ A, set: { stage: 'plan', tube: 'lowest', rows: 3, sldRows: 2, ports: 1 } }) });
  const f = await P.openSplicing(page); assert.ok(f, 'the splicing page open');
  const S = (fn, a) => f.evaluate(fn, a), fb = await (await f.frameElement()).boundingBox();
  const view = async (v) => { await S((x) => window.UI.setView(x), v); await page.waitForTimeout(300); };
  /* a real tap on a part of the drawing (the middle of its largest shape), and what it lit: the words said, the points ringed on the screen */
  const tap = async (key) => {
    await S((k) => { const s = window.AskPage.state; s.sel = []; s.path = null; window.UIstage.showPart(k, 260); }, key); await page.waitForTimeout(250);
    const at = await S((k) => { const e = [...document.querySelectorAll('#stage [data-part]')].filter((x) => x.getAttribute('data-part') === k).flatMap((x) => [x, ...x.querySelectorAll('polygon, path, text')]).filter((x) => x.tagName !== 'g').map((x) => x.getBoundingClientRect()).sort((a, c) => c.width * c.height - a.width * a.height)[0]; return e ? [e.x + e.width / 2, e.y + e.height / 2] : null; }, key);
    assert.ok(at, key + ' is on the drawing'); await page.mouse.click(fb.x + at[0], fb.y + at[1]); await page.waitForTimeout(350);
    return S(() => { const p = window.AskPage.state.path; return { say: p && p.say, rings: [...document.querySelectorAll('.trend')].map((e) => e.getAttribute('data-end')).sort(), n: p ? p.parts.length : 0 }; });
  };
  const N1 = 'sym:d7tn10~nap', N2 = 'sym:d7tn20~nap', L = 'sym:d7tn05~nap';
  await view('det');
  const fedBy = await S(() => { const c = window.UIcore.ST.connBy, k = Object.keys(c).map((i) => c[i]).find((x) => [x.start, x.end].includes('d7tn05~nap') && [x.start, x.end].some((q) => /site/.test(q))); return k.end === 'd7tn05~nap' ? 'port:' + k.start + ':' + k.leg.portsA[0] : 'port:' + k.end + ':' + k.leg.portsB[0]; });
  for (const key of [fedBy, 'port:d7tn05~nap:1']) { const r = await tap(key); assert.match(String(r.say), /split to NAP-0010, NAP-0020$|split to NAP-0020, NAP-0010$/, key + ': ' + r.say); assert.deepEqual(r.rings, [N1, N2], key); }
  const one = await S(() => window.UIenc.pathOf('port:d7tn10~nap:1', 'det')); assert.ok(!/split to/.test(one.say) && one.conns.length === 1, 'a NAP\'s own port: its one way: ' + one.say);
  const out1 = await S(() => window.UIenc.pathOf('port:d7tn05~nap:2', 'det')); assert.ok(!/split to/.test(out1.say) && /NAP-00(10|20)/.test(out1.say) && out1.conns.length === 1, 'one output of the splitter: that NAP: ' + out1.say);
  const plain = await S(() => window.UIenc.pathOf('port:d7site01:1', 'det')); assert.ok(plain && !/split to/.test(plain.say) && !plain.ends, 'a port that feeds no splitter: as before: ' + plain.say);
  for (const v of ['det', 'sld']) { await view(v); const r = await S((k) => window.UIenc.pathOf(k, window.AskPage.state.view), L);
    assert.match(r.say, /^LCP-0001: fed from .*split to NAP-00(10|20), NAP-00(10|20)$/, v + ': ' + r.say); assert.deepEqual(r.ends.slice().sort(), [L, N1, N2].sort(), v); }
  const box1 = await tap(L); assert.match(String(box1.say), /split to/, 'a tap on the LCP on the single line: ' + box1.say); assert.deepEqual(box1.rings, [L, N1, N2].sort());
  await S(() => window.UI.setMode('edit')); const ed = await tap(L); assert.deepEqual([ed.say, ed.rings.length], [null, 0], 'Edit: a box picked to be moved lights nothing'); await S(() => window.UI.setMode('view'));

  /* the ODF: larger than its cable, every port in its box (those past the cable said NO CABLE there); its Details */
  await view('det'); const ports = () => S(() => { const n = new Set(), O = window.UIcore.out('det'), b = O.boxes.get('sym:d7site02').box; O.prims.forEach((q) => { if (q.k !== 'tx') return; const own = /^port:d7site02:/.test(q.part || ''), said = /NO CABLE$/.test(q.s || '') && q.p[0] > b[0] - 60 && q.p[0] < b[2] + 60 && q.p[1] > b[1] - 5 && q.p[1] < b[3] + 5; if (!own && !said) return; const m = /^P(\d+)(?:-(\d+))?/.exec(q.s || ''); if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) n.add(i); }); return n.size; });
  assert.equal(await ports(), 72, 'all 72 ports of the 72F ODF');
  const id0 = await S(() => ({ st: window.UIcore.ptSt('d7site02'), n: window.AskPage.state.undo.length }));
  await S(() => window.UIedit.detForm('d7site02')); await page.waitForTimeout(200);
  const opts = await S(() => [...document.getElementById('dfSize').options].map((o) => +o.value)); assert.ok(opts.includes(96) || opts.includes(144), 'ODF sizes to choose: ' + opts);
  const big = opts.includes(144) ? 144 : 96; await f.fill('#dfId', 'DEMO_FDU_009'); await f.selectOption('#dfSize', String(big)); await f.selectOption('#dfSt', id0.st === 'existing' ? 'New' : 'Existing'); await f.click('[data-df="save"]'); await page.waitForTimeout(1200);
  assert.equal(await ports(), big, 'every port of the larger ODF, the spare ones too');
  const w = await S(() => window.UIcore.out('det').prims.filter((q) => q.k === 'tx').map((q) => q.s).join(' | ')); assert.match(w, /FDU_009/, 'its new ID'); assert.ok(w.includes(String(big)), 'its new size');
  assert.notEqual(await S(() => window.UIcore.ptSt('d7site02')), id0.st, 'New / Existing changed');
  assert.equal(await S(() => window.AskPage.state.undo.length), id0.n + 1, 'one step'); await S(() => window.UIcore.undo()); await page.waitForTimeout(1000);
  assert.deepEqual([await ports(), await S(() => window.UIcore.ptSt('d7site02'))], [72, id0.st], 'Undo: as it was');
  assert.deepEqual(errors, []);
});
