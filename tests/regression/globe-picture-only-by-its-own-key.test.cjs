/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in the Globe, a pin of a KMZ whose description holds photos showed "[picture] [picture] Existing…": every picture of a
   description was turned into a word, the ones the KMZ itself carries too. A picture the Globe keeps is now let through, and only that one:
   its src must be the Globe's own key ("gimg:" and 32 hex digits). An address (http, https) is still a link; data:, javascript:, blob:,
   file:, a path and everything else is still the word [picture]: a file can write nothing there that makes the page load anything.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 2).
   Run: node --test tests/regression/globe-picture-only-by-its-own-key.test.cjs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require(path.join(__dirname, '..', '..', 'app', 'modules', 'globe', 'globecore.js'));

// (nodes as a parser gives them: nodeType, localName, childNodes, nodeValue, getAttribute)
const el = (t, a, ...k) => ({ nodeType: 1, localName: t, namespaceURI: 'http://www.w3.org/1999/xhtml', childNodes: k.map((x) => (typeof x === 'string' ? { nodeType: 3, nodeValue: x } : x)), getAttribute: (n) => (a && n in a ? a[n] : null) });
const H = 'a3f1c2d4e5b60718293a4b5c6d7e8f90', KEY = `gimg:${H}`;
const one = (a, o) => P.safeTree(el('body', null, el('img', a)), o).tree;

test('the Globe\'s own key is a picture: its hash, a width no wider than the balloon, the words for it; nothing else of the tag', () => {
  assert.equal(P.picKey(H), KEY); assert.equal(P.picOf(KEY), H); assert.equal(P.picOf(`  ${KEY}\n`), H);
  assert.deepEqual(one({ src: KEY }), [{ t: 'img', a: { pic: H } }]);
  assert.deepEqual(one({ src: KEY, width: '320', alt: ' Pole photo ' }), [{ t: 'img', a: { pic: H, w: 320, alt: 'Pole photo' } }]);
  assert.deepEqual(one({ src: KEY, width: '4000' }), [{ t: 'img', a: { pic: H, w: 440 } }], 'no wider than the balloon');
  assert.deepEqual(one({ src: KEY, width: '4000' }, { maxW: 300 }), [{ t: 'img', a: { pic: H, w: 300 } }]);
  assert.deepEqual(one({ src: KEY, width: '2' }), [{ t: 'img', a: { pic: H, w: 16 } }]);
  for (const w of ['100%', '-5', '0', 'calc(100vw)', '1e9', '320;position:fixed', 'javascript:1']) assert.deepEqual(one({ src: KEY, width: w }), [{ t: 'img', a: { pic: H } }], `a width that is not a plain number is left out: ${w}`);
  const all = one({ src: KEY, width: '320', height: '9999', style: 'position:fixed;inset:0', class: 'x', id: 'y', onerror: 'x()', onload: 'x()', onclick: 'x()', srcset: 'https://p.example/a.jpg 2x', usemap: '#m', loading: 'eager', longdesc: 'https://p.example/' });
  assert.deepEqual(all, [{ t: 'img', a: { pic: H, w: 320 } }], 'no style, class, srcset or on… of the file');
});

test('an address is a link, as before; everything else is the word [picture]: nothing a file writes as src is loaded', () => {
  assert.deepEqual(one({ src: 'https://p.example/a.jpg', alt: 'Site photo' }), [{ t: 'a', a: { href: 'https://p.example/a.jpg' }, k: ['Site photo'] }]);
  assert.deepEqual(one({ src: 'http://p.example/a.jpg' }), [{ t: 'a', a: { href: 'http://p.example/a.jpg' }, k: ['Picture'] }]);
  const NOT = ['', 'files/a.jpg', './files/a.jpg', '/a.jpg', '//p.example/a.jpg', 'data:image/png;base64,AAAA', 'data:image/svg+xml,<svg onload=alert(1)>', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'blob:https://a.example/1-2-3', 'file:///C:/a.jpg', 'ftp://a.example/a.jpg', 'about:blank', 'vbscript:x', 'cid:1',
    'gimg:', 'gimg:abc', `gimg:${H}0`, `gimg:${H.slice(1)}`, `GIMG:${H}`, `gimg:${H.toUpperCase()}`, `gimg:${H}?x=1`, `gimg:${H}#a`, `gimg:${H} https://p.example/a.jpg`, `gimg://${H}`, `x-gimg:${H}`, `https://p.example/gimg:${H}`.replace('https', 'htps'), `gimg:${'g'.repeat(32)}`, `gimg:${H.slice(0, 16)}\n${H.slice(16)}`];
  for (const src of NOT) { assert.deepEqual(one({ src }), ['[picture]'], `not a picture: ${JSON.stringify(src)}`); assert.equal(P.picOf(src), '', JSON.stringify(src)); }
  assert.deepEqual(one({ src: 'data:image/png;base64,AAAA', alt: 'inline' }), ['[inline]']);
  assert.deepEqual(one({}), ['[picture]']); assert.equal(P.picOf(null), ''); assert.equal(P.picOf(undefined), '');
  // an address that only begins like the key, or holds it, is an address or nothing: never the key
  assert.deepEqual(one({ src: `https://p.example/${KEY}` }), [{ t: 'a', a: { href: `https://p.example/${KEY}` }, k: ['Picture'] }]);
});

test('a picture is never passed on with what it holds, and never out of a drawing, a script or a frame', () => {
  const body = el('body', null, el('img', { src: KEY }, el('script', null, 'x()'), 'words'), el('script', null, el('img', { src: KEY })), el('iframe', null, el('img', { src: KEY })),
    { nodeType: 1, localName: 'image', namespaceURI: 'http://www.w3.org/2000/svg', childNodes: [], getAttribute: (n) => (n === 'src' || n === 'href' ? KEY : null) },
    { nodeType: 1, localName: 'img', namespaceURI: 'http://www.w3.org/2000/svg', childNodes: [], getAttribute: (n) => (n === 'src' ? KEY : null) },
    el('picture', null, el('source', { srcset: 'https://p.example/a.jpg' }), el('img', { src: 'https://p.example/a.jpg' })), el('input', { type: 'image', src: KEY }), el('object', { data: KEY }), el('embed', { src: KEY }), el('video', { poster: KEY }));
  assert.deepEqual(P.safeTree(body).tree, [{ t: 'img', a: { pic: H } }, { t: 'a', a: { href: 'https://p.example/a.jpg' }, k: ['Picture'] }]);
  const keys = new Set(); (function walk(k) { for (const n of k) if (typeof n !== 'string') { for (const a of Object.keys(n.a || {})) keys.add(a); if (n.k) walk(n.k); } })(P.safeTree(el('body', null, el('img', { src: KEY, width: '10', alt: 'a', title: 't', name: 'n' }), el('a', { href: 'https://a.example/', title: 't' }, 'x'), el('td', { colspan: '2', rowspan: '3', width: '5' }, 'y'))).tree);
  assert.deepEqual([...keys].sort(), ['alt', 'colspan', 'href', 'pic', 'rowspan', 'w']);
});
