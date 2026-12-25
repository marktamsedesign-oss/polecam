/* (stage 38, item 144) What the plan's tests share for the made-up templates: copies of one of a template's blocks under the names the plan builder looks for
   (a NAP's block copied as a 1:16 NAP's, a dummy NAP's, an LCP's, …), so that every kind of box can be drawn from the one made-up symbol. Not a test file:
   tests/drawing-snap.test.cjs and tests/closure-snap.spec.cjs require it. Every name in it is the plan builder's own block name; nothing is anyone's drawing. */
'use strict';

/** The template text (a DXF) with its block `from` copied under each of `names`: its block record and its block (their own handles; the plan builder sets
 *  $HANDSEED above them, and each table's count, when it cleans the template). */
function withBlocks(seed, from, names) {
  const nl = /\r\n/.test(seed) ? '\r\n' : '\n', R = seed.split(/\r?\n/), P = []; for (let i = 0; i + 1 < R.length; i += 2) P.push([R[i], R[i + 1]]);
  const c = (p) => p[0].trim(), v = (p) => p[1].trim(), ends = (i) => { let j = i + 1; while (j < P.length && c(P[j]) !== '0') j++; return j; };
  const nameAt = (i, j) => { for (let k = i + 1; k < j; k++) if (c(P[k]) === '2') return v(P[k]); return null; };
  let h = Math.max(0xA000, ...P.filter((p) => c(p) === '5' && /^A[0-9A-F]{3}$/i.test(v(p))).map((p) => parseInt(v(p), 16) + 1)); /* (beta 7.72) called again: above the last call's */ const H = () => (h++).toString(16).toUpperCase(), BR = new Map(names.map((n) => [n, H()])), out = [];
  for (let i = 0; i < P.length;) {
    const j = ends(i), t = c(P[i]) === '0' ? v(P[i]) : '';
    if (t === 'BLOCK_RECORD' && nameAt(i, j) === from) { out.push(...P.slice(i, j)); for (const n of names) out.push(...P.slice(i, j).map((p) => (c(p) === '5' ? [p[0], BR.get(n)] : c(p) === '2' ? [p[0], n] : p))); i = j; continue; }
    if (t === 'BLOCK' && nameAt(i, j) === from) {
      let k = i; while (k < P.length && !(c(P[k]) === '0' && v(P[k]) === 'ENDBLK')) k++; k = ends(k); const B = P.slice(i, k), br = v(B.find((p) => c(p) === '330')); out.push(...B);
      for (const n of names) out.push(...B.map((p) => (c(p) === '5' ? [p[0], H()] : c(p) === '330' && v(p) === br ? [p[0], BR.get(n)] : (c(p) === '2' || c(p) === '3') && v(p) === from ? [p[0], n] : p)));
      i = k; continue;
    }
    out.push(...P.slice(i, j)); i = j;
  }
  if (out.length === P.length) throw new Error(`no block ${from} in the template`);
  return out.flat().join(nl) + (R.length % 2 ? nl + R[R.length - 1] : '');
}
/** (stage 39, item 148) The template text with the text from (a TEXT's, MTEXT's or ATTDEF's value) written to in the block named block (an LCP's model
 *  made from the made-up NAP's: its NAP written L4, as the company's LCP writes its 1:4 splitter). Throws when the block has no such text. */
function withText(seed, block, from, to) {
  const nl = /\r\n/.test(seed) ? '\r\n' : '\n', R = seed.split(/\r?\n/); let inB = false, isT = false, n = 0;
  for (let i = 0; i + 1 < R.length; i += 2) {
    const c = R[i].trim(), v = R[i + 1].trim();
    if (c === '0') { isT = /^(TEXT|MTEXT|ATTDEF)$/.test(v); if (v === 'BLOCK') inB = null; else if (v === 'ENDBLK') inB = false; continue; }
    if (inB === null && c === '2') inB = v === block;
    if (inB && isT && c === '1' && v === from) { R[i + 1] = R[i + 1].replace(from, to); n++; }
  }
  if (!n) throw new Error(`no text ${from} in the block ${block}`);
  return R.join(nl);
}
/** The block names the plan builder gives each kind of NAP box (dxftpl.js, NAPK: new; the existing ones of a 1x8 NAP are the template's own). */
const NAP_BLOCKS = ['1_16NAP', 'dummy nap', 'AUGMENT NAP 1X16', 'proposed Double NAP', 'proposed LCP', 'LCP 2'];

module.exports = { withBlocks, withText, NAP_BLOCKS };
