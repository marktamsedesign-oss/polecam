/* What the owner asked for (24 Dec 2026, after testing beta 7.75): "can you add link highlighter (same on the access) showing where it passess thru if i clicked a fiber or NAP ports or ODF ports or
   Splitter (show NAPS it splitted into if a 1:4 splitter is selected or a ODF ports)", "can you use some links labels or something where this fibers or subfeeder?" and "can you show the whole ODF
   ports here? including the spare, since if the engg wants, spare can be use as needed".
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rules it guards (modules/odn/trace.js, spl.js spare / portChoices / setPort, spldraw.js):
   - what is tapped lies on its own way; a 1:4 and the ODF port that feeds it light the same way, to each of its NAPs and to no other; a NAP lights its own way back to the ODF port alone;
   - each label a cable goes on at has its other end;
   - each port of the ODF is on the drawing once, the feeder's spare fibers on theirs; an LCP can be put on a spare port, or change places with another, and back.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-link-highlighter-labels-and-spare-ports.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const H2 = require('./_odnspl.cjs'), H1 = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs'), T = require(path.join(__dirname, '../../app/modules/odn/trace.js'));
const NETS = [['Version 2', (m, A) => H2.draw(null, ['sld', 'detailed'], m || null, A)], ['Version 2, a larger one', (m, A) => H2.draw({ G: require('./_odnbig.cjs').net() }, ['sld', 'detailed'], m || null, A)], ['Version 1', (m, A) => H1.draw(null, ['sld', 'detailed'], m || null, A)]];
const memo = {}, net = ([n, f]) => memo[n] || (memo[n] = f()), tags = (D) => D.sheets.flatMap((s) => s.prims.filter((p) => p.tr).map((p) => p.tr));

for (const N of NETS) test(`${N[0]}: every part that can be tapped lies on its own way, and the way has a name`, () => {
  const D = net(N), seen = new Set(); let n = 0; tags(D).forEach((t) => { const k = JSON.stringify(t); if (seen.has(k)) return; seen.add(k); const q = T.ask(D.B, t); assert.ok(q, k); const w = T.of(D.B, q); assert.ok(w && T.on(w, t), `${k} asks ${JSON.stringify(q)}`); const say = T.say(D.B, q, w); assert.ok(say.name && say.sub, k); n++; });
  assert.ok(n > 60, `${n} parts`);
});
for (const N of NETS) test(`${N[0]}: a 1:4 and its ODF port light its NAPs, each of them and no other; an output its own; a NAP itself`, () => {
  const { B } = net(N), of = (q) => Object.keys(T.of(B, q).naps).sort(); let k = 0;
  B.lcps.forEach((l) => { const mine = [...new Set([1, 2, 3, 4].map((n) => l.outs[n].to).filter(Boolean))].sort(); assert.deepEqual(of({ lcp: l.key }), mine, l.id); if (l.feed.ok) { assert.deepEqual(of({ port: l.feed.port }), mine, `port ${l.feed.port}`); k++; } [1, 2, 3, 4].forEach((n) => { if (l.outs[n].to) assert.deepEqual(of({ lcp: l.key, out: n }), [l.outs[n].to]); }); });
  assert.ok(k >= 3); B.naps.forEach((z) => { assert.deepEqual(of({ nap: z.key }), [z.key], z.id); const l = B.lcp[z.lcp]; if (l && l.feed.ok) assert.match(T.say(B, { nap: z.key }, T.of(B, { nap: z.key })).sub, new RegExp(`ODF port ${l.feed.port} .*${l.id} output.*${z.id}`)); });
});
for (const N of NETS) test(`${N[0]}: each label a cable goes on at is at both its ends`, () => {
  const D = net(N); let n = 0; ['sld', 'det'].forEach((v) => { const at = {}; D.sheets.filter((s) => s.vw === v).forEach((s, i) => s.prims.forEach((p) => { if (p.lk) { const q = at[p.lk[0]] = at[p.lk[0]] || {}; (q[p.lk[1]] = q[p.lk[1]] || new Set()).add(i); } })); Object.entries(at).forEach(([k, q]) => { n++; assert.ok(q[1] && q[-1], `${v} ${k}: ${Object.keys(q)}`); }); }); assert.ok(n >= 2, `${n} labels`);
  D.B.legs.filter((g) => g.f0 != null && D.B.joint[g.fid]).forEach((g) => assert.ok(D.sheets.some((s) => s.prims.some((p) => p.lk && p.lk[0] === 'leg' + g.no)), `leg ${g.no}`));
});
/** The ODF's ports as drawn: the numbers in its boxes. */
const ports = (D) => D.sheets.filter((s) => s.vw === 'det').flatMap((s) => s.prims.filter((p) => p.k === 'tx' && /^\d+$/.test(p.s) && !p.lk && /^pt:/.test(p.ref || '')).map((p) => +p.s));
for (const N of NETS) test(`${N[0]}: each port of the ODF is drawn once; no words over words`, () => { const D = net(N); assert.deepEqual(ports(D).sort((a, b) => a - b), Array.from({ length: D.B.odf.ports }, (_, i) => i + 1)); assert.deepEqual(C.problems(D), []); });

for (const N of [NETS[0], NETS[2]]) test(`${N[0]}: an LCP put on a spare port, on another LCP's, and back`, () => {
  const D = net(N), B = D.B, X = H2.X, [a, b] = B.lcps, was = a.feed.port, ch = X.portChoices(B, a.key), sp = ch.filter((q) => q.spare && !q.by); assert.ok(sp.length >= 12, 'the spares are offered'); assert.equal(ch.filter((q) => q.now).length, 1); const to = sp[4].port;
  const E = N[1](null, X.setPort(B, a.key, to)), l = E.B.lcp[a.key]; assert.equal(l.feed.ok, true); assert.equal(l.feed.port, to); assert.deepEqual(E.B.issues.map((i) => i.k), B.issues.map((i) => i.k), 'nothing new to look at'); assert.deepEqual(C.problems(E), []); assert.deepEqual(ports(E).sort((x, y) => x - y), Array.from({ length: B.odf.ports }, (_, i) => i + 1));
  assert.match(T.say(E.B, { port: to }, T.of(E.B, { port: to })).sub, new RegExp(l.id)); assert.ok(E.sheets.some((s) => s.prims.some((p) => p.k === 'tx' && p.s === 'SPARE, IN USE'))); assert.match(T.say(E.B, { port: was }, T.of(E.B, { port: was })).sub, /no light/i);
  const F = N[1](null, X.setPort(E.B, a.key, was)); assert.equal(F.B.lcp[a.key].feed.port, was, 'and back');
  if (X.portChoices(B, a.key).some((q) => q.port === b.feed.port)) { const S = N[1](null, X.setPort(B, a.key, b.feed.port)); assert.equal(S.B.lcp[a.key].feed.port, b.feed.port); assert.equal(S.B.lcp[b.key].feed.port, was, 'they change places'); assert.deepEqual(S.B.issues.map((i) => i.k), B.issues.map((i) => i.k)); }
  if (B.odf.free) assert.equal(X.setPort(B, a.key, B.odf.free[1]), null, 'a port with no cable: not possible');
});
