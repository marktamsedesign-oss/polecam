/* (beta 7.72, ODN) An ODN (FTTH) project: its network type and settings, and the network's own rules. No screen and no app in here: the app,
   the splicing page and the tests use the same file (window.GeOdn, module.exports in Node). Every rule here is the owner's (README "ODN").
   This part (session 2): the network type of a project and an ODN project's settings, kept with the project (meta.net, meta.odn). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeOdn = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NETS = [['core', 'CORE'], ['access', 'ACCESS'], ['odn', 'ODN']], NET_LABEL = { core: 'CORE', access: 'ACCESS', odn: 'ODN' };
  /** The network type of a project (its meta); none kept: ACCESS, as every project made before 7.72. An acceptance project keeps the same word. */
  function netOf(m) { var n = m && m.net; return NET_LABEL[n] ? n : 'access'; }
  /** The company's rules of Version 2, each changeable in the project (meta.odn.rules). */
  var RULES = {
    perLeg: 5,        // LCPs on a leg (sub-feeder)
    feed: 2,          // the first LCP's fiber on its leg (F2), the next ones on F3, F4 …
    legFibers: 12,    // ODF fibers of a leg (leg 1 F1-12, leg 2 F13-24 …)
    no0: 901,         // the first LCP's number (L901)
    noMax: 960,       // the last one
    outs: [1, 2, 3],  // the leg's fibers the 1:4's outputs 1, 2, 3 ride to N02, N03, N04; output 4 feeds the N01's own splitter
    second: 12,       // the second cable of a leg's first LCP: its cores
    napsPerLcp: 4,    // N01 to N04
    span: 500, spanMore: 100 }; // NAP to NAP of one LCP along the cable, and the extra allowed (m)
  var ver = function (v) { return +v === 1 ? 1 : 2; }, size = function (v) { return +v === 8 ? 8 : 16; };
  /** An ODN project's settings, every one with its default: Version 2, NAP 1:16, automatic closures off, the loops at boxes counted and not drawn. */
  function setOf(m) { var o = (m && m.odn) || {}, r = {}; for (var k in RULES) r[k] = o.rules && o.rules[k] != null ? o.rules[k] : RULES[k];
    return { ver: ver(o.ver), nap: size(o.nap), aclo: o.aclo === true, loops: o.loops === true, rules: r }; }
  /** The NAP type an ODN project starts a NAP with. */
  function napType(m) { return setOf(m).nap === 8 ? 'NAP 1x8' : 'NAP 1x16'; }

  /* ---- a made-up sample picture of each version, drawn for the app (nothing from a reference file): how an LCP and its NAPs look on the plan ---- */
  function sample(v) {
    var T = function (x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.h || 8) + '" fill="' + (o.c || '#1d2733') + '" text-anchor="' + (o.a || 'middle') + '" font-family="sans-serif"' + (o.b ? ' font-weight="700"' : '') + '>' + s + '</text>'; };
    var pole = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#fff" stroke="#1d2733" stroke-width="1.2"/>'; };
    var dbox = function (x, y, id, l2) { return '<path d="M' + (x - 19) + ' ' + (y - 9) + 'h26a9 9 0 0 1 0 18h-26z" fill="#fff" stroke="#d62828" stroke-width="2"/>' + T(x - 4, y - 0.6, id, { h: 6.2, b: 1, c: '#d62828' }) + T(x - 4, y + 6, l2, { h: 5, c: '#d62828' }); };
    var h = '<svg viewBox="0 0 320 128" role="img" aria-label="A made-up sample of ODN Version ' + v + '" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="128" fill="#fff"/><path d="M0 92h320M0 108h320" stroke="#c9d2dc" stroke-width="1"/>' + T(286, 103, 'MADE-UP ST', { h: 6, c: '#8a97a6' });
    h += '<path d="M14 74H306" stroke="' + (v === 2 ? '#d62828' : '#7b2cbf') + '" stroke-width="1.8" fill="none"/>';
    var X = [40, 116, 192, 268]; X.forEach(function (x) { h += pole(x, 74); });
    if (v === 2) { h += dbox(40, 46, 'L901_N01', '1:4 + 1:16') + dbox(116, 46, 'L901_N02', '1:16') + dbox(192, 46, 'L901_N03', '1:16') + dbox(268, 46, 'L901_N04', '1:16'); X.forEach(function (x) { h += '<path d="M' + x + ' 71V56" stroke="#d62828" stroke-width="1"/>'; }); h += T(154, 86, 'PROPOSED 12C AE SUB-FEEDER 1', { h: 6.4, c: '#d62828' }); }
    else { h += '<rect x="28" y="34" width="24" height="16" fill="#fff" stroke="#7b2cbf" stroke-width="2"/>' + T(40, 45, 'L4', { h: 8, b: 1, c: '#7b2cbf' }) + '<path d="M40 71V50" stroke="#7b2cbf"/>' + T(40, 28, 'LCP 1', { h: 6.4 }); X.slice(1).forEach(function (x, i) { h += '<path d="M' + x + ' 34l12 18h-24z" fill="#fff" stroke="#7b2cbf" stroke-width="2"/>' + T(x, 49, 'N16', { h: 6, b: 1, c: '#7b2cbf' }) + '<path d="M' + x + ' 71V52" stroke="#7b2cbf"/>' + T(x, 28, 'NAP ' + (i + 1), { h: 6.4 }); }); h += T(154, 86, '12C TO THE NAPS', { h: 6.4, c: '#7b2cbf' }); }
    return h + '</svg>';
  }
  var SAY = { 2: 'Version 2 (used now). The LCP (a 1:4) stands in its first NAP, N01; the NAPs are named after it: L901_N01 to L901_N04.', 1: 'Version 1 (later). An LCP box of its own, and the NAPs after it, each with its own number.' };

  return { NETS: NETS, NET_LABEL: NET_LABEL, RULES: RULES, netOf: netOf, setOf: setOf, napType: napType, sample: sample, SAY: SAY };
});
