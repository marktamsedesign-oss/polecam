/* (stage 35) The splicing details' pipeline, headless (vendor/splice/pipe.js), on a made-up project (tests/splice-fixture.cjs: every name, ID,
   place and number is made up). Run: node --test tests/splice-s35.test.cjs
   - Item 126: an ODF placed on the page (A.canvas) takes the size picked on its page (D.odf), with or without a cable (it stayed 48, or 12
     with no cable). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'vendor', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

/** The made-up project answered: the small cell to PINEWOOD, 2 fibers, the live ports and the buffers in use. */
function answered(P, more) {
  const A = AK.freshAnswers(P);
  Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
  return A;
}
const proj = () => AK.fromApp(F.hostData());
const at = (r, e, n) => { r.lat = +(12.4 + n / 111320).toFixed(6); r.lon = +(122.3 + e / 108730).toFixed(6); return r; };
/** A site placed on the page (Add › ODF): its Site record and its ODF record (48 ports), as the page makes them; with a cable to d7tp12 when asked. */
const canvas = (cable) => ({ recs: [at({ id: 'cs1', element: 'Site', poleId: 'SITE 1', status: 'New', siteKind: 'Tower', boq: {}, _odf: 'cs1o' }, 0, 0), at({ id: 'cs1o', element: 'ODF', poleId: 'FDU_001', status: 'New', boq: { odf: '48F' } }, 12, -18)],
  runs: cable ? [{ fid: 'cv1', n: 50, size: 12, ex: false, path: ['cs1', 'd7tp12'], len: 300 }] : [], ins: [] });

test('item 126: an ODF placed on the page takes the size picked on its page (D.odf), with or without a cable', () => {
  const P = proj();
  for (const cable of [false, true]) {
    const A = answered(P, { canvas: canvas(cable) });
    for (const [D, n] of [[{}, 48], [{ odf: { cs1o: 24 } }, 24], [{ odf: { cs1o: 144 } }, 144]]) {
      const r = PIPE.recompute(P, { v: 2, A, D, set: { tube: 'lowest' } }, { stage: 'plan' });
      assert.equal(r.ctx.B.ptBy.cs1.ports, n, `its ports (${cable ? 'a cable' : 'no cable'}, ${JSON.stringify(D)})`);
      const f = (r.ctx.plan.fdus || []).find((x) => x.id === 'cs1'); assert.ok(f, 'on the drawing');
      assert.equal(f.cap, n, `its capacity, as its page and the drawing show it (${cable ? 'a cable' : 'no cable: not 12'})`);
    }
  }
});
