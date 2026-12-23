/* Regression test. What the user saw (Found: 2026-12-19, on Beta 7.64 / 2.45.65, the detailed drawing of the splicing page): ports picked, the
   connection's fibers lit with the moving dash up to an existing closure (EXISTING CLOSURE, NO SPLICES · PASS-THROUGH) and on past it, but
   inside the closure the same fibers stayed dark: thin lines, no dash. The owner: "shows clicked ports but inside the closure the highlighter is
   not shown. fix and add a regression test so that this issue will not return again."
   Cause: a connection lit as a whole (a tap on its own words at a port, or its light button on a closure's or a site's page: ST.focusConn) took
   its parts from connParts, which held each cable's fiber lines, the splices and the ports, but not what the drawing draws where the connection
   passes a point between two of its pieces uncut: the straight lines through a closure with no splices (spl:<closure>|<cable>|<fiber>). One
   fiber's path (fiberParts, a tap on one port) had them.
   Fixed in: Beta 7.65 / 2.45.66: connParts adds them, by the same keys as one fiber's path, so the dash runs on through the closure.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/splice-lit-connection-through-pass-through-closure.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

/* the made-up project: the small cell (a dummy NAP, d7pp20) to PINEWOOD EXCHANGE, 2 fibers, on the existing 72C through CL-0712 on TP-0712
   (d7tp12), where nothing is spliced: NO SPLICES · PASS-THROUGH */
const CL = 'd7tp12';

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/* in the splicing page: the connections that pass CL-0712, each with what the drawing draws inside it for that connection's fibers (the
   straight lines, as one fiber's path keys them), what lighting the whole connection takes, and the lit dash's lines once it is lit */
const look = (fr, cl) => fr.evaluate((cl) => {
  const C = window.UIcore, ST = window.AskPage.state, O = C.out('det'), E = window.UIenc, H = C.H, f2 = (v) => Math.round(v * 100) / 100;
  const words = O.prims.filter((q) => q.k === 'tx').map((q) => String(q.s));
  const thru = O.prims.filter((q) => q.k === 'pl' && q.part && q.part.indexOf('spl:' + cl + '|') === 0);
  const out = [];
  (ST.ctx.J.conns || []).filter((cn) => cn.via.indexOf(cl) >= 0).forEach((cn) => {
    const one = {}; cn.pieces[0].list.forEach((f, i) => E.fiberParts(cn, i, 'det').forEach((k) => { one[k] = 1; }));
    const mine = thru.filter((q) => one[q.part]), all = E.connParts(cn.id, 'det');
    ST.path = null; ST.focusConn = cn.id; window.UIstage.drawSel();
    const lit = [...document.querySelectorAll('#selL g.flow[data-conn] polyline')].map((pl) => pl.getAttribute('points').trim().split(/\s+/).map((s) => s.split(',').map(Number)));
    const onLit = (p) => lit.some((L) => L.some((q) => Math.abs(q[0] - f2(p[0])) < 0.02 && Math.abs(q[1] - f2(H - p[1])) < 0.02));
    out.push({ id: cn.id, label: cn.label, fibers: cn.pieces[0].list.slice(), inside: mine.length, parts: mine.map((q) => q.part),
      missing: mine.filter((q) => all.indexOf(q.part) < 0).map((q) => q.part), dark: mine.filter((q) => !q.pts.every(onLit)).map((q) => q.part), lines: lit.length });
    ST.focusConn = null; window.UIstage.drawSel();
  });
  return { pass: words.indexOf('NO SPLICES · PASS-THROUGH') >= 0, thru: thru.length, conns: out };
}, cl);

test('a connection lit as a whole: its fibers lit inside a closure it passes uncut (NO SPLICES · PASS-THROUGH), as on the cables either side', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: X.kept({}) });
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setView('det'); window.UI.render(); }); await page.waitForTimeout(500);
  const r = await look(fr, CL);
  assert.ok(r.pass, 'CL-0712 says NO SPLICES · PASS-THROUGH (the case the owner saw)');
  assert.ok(r.thru > 0, 'the drawing draws fibers straight through CL-0712');
  assert.ok(r.conns.length >= 1, 'a connection passes CL-0712');
  r.conns.forEach((c) => {
    assert.ok(c.inside >= c.fibers.length, c.label + ': each of its fibers (' + c.fibers.join(', ') + ') drawn through CL-0712 (' + c.parts.join(' ') + ')');
    assert.deepEqual(c.missing, [], c.label + ': lighting the whole connection takes its lines inside CL-0712, as one fiber\'s path does');
    assert.deepEqual(c.dark, [], c.label + ': the moving dash runs on inside CL-0712 (no fiber dark there)');
    assert.ok(c.lines >= 1, c.label + ': lit');
  });
  /* the same by a tap on one of its ports (one fiber's path), as before */
  const one = await fr.evaluate((cl) => {
    const cn = window.AskPage.state.ctx.J.conns.filter((c) => c.via.indexOf(cl) >= 0)[0], l = cn.leg || {}, key = l.portsB && l.portsB[0] != null ? 'port:' + cn.end + ':' + l.portsB[0] : 'port:' + cn.start + ':' + l.portsA[0];
    const P = window.UIenc.pathOf(key, 'det'); return { key, n: P ? P.parts.filter((k) => k.indexOf('spl:' + cl + '|') === 0).length : -1 }; }, CL);
  assert.ok(one.n > 0, 'one port picked (' + one.key + '): its fiber lit inside CL-0712 too');
  assert.deepEqual(errors, []);
  await ctx.close();
});
