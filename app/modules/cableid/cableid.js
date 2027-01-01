/* (beta 7.72, ODN session 2) The cable ID: its letter from the project's network type, and a check of an ID typed by the owner's template.
   No screen and no app in here: the app, the splicing page and the tests use the same file (window.GeCableId, module.exports in Node).
   The template: capacity, letter, territory, Y + the 2-digit year, "-", the 5-digit number of the year, the leg: 72A7Y25-00001L1.
   The ID stays free text for every network type: check() only looks at an ID of the template's shape, and only suggests (never blocks). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeCableId = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LETTER = { core: 'C', access: 'A', odn: 'D' };
  /** ODN's letter is ready but not filled in yet (the owner: "ODN's D comes later"). */
  var FLAGS = { odnLetter: false };
  /** The network type's letter: { letter, fill } (fill: written in a suggestion now). No type: Access, as today's projects. */
  function letter(net) { var n = LETTER[net] ? net : 'access'; return { letter: LETTER[n], fill: n !== 'odn' || FLAGS.odnLetter }; }
  var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
  /** A suggested ID from what is known: o { size, net, terr ('T7' or 7), year, no, leg }. What is not known is left as the template's word. */
  function suggest(o) {
    o = o || {}; var L = letter(o.net), t = /(\d{1,2})/.exec(String(o.terr == null ? '' : o.terr)), y = String(o.year == null ? '' : o.year);
    return (o.size ? String(o.size) : 'NN') + (L.fill ? L.letter : '') + (t ? t[1] : 'T') + 'Y' + (y ? pad(y.slice(-2), 2) : 'YY') + '-' + (o.no ? pad(o.no, 5) : 'NNNNN') + (o.leg ? 'L' + String(o.leg).replace(/^L/i, '') : '');
  }
  /** The parts of an ID of the template's shape; null: free text (a name of the user's own, nothing to say about it). */
  function parse(id) {
    var m = /^(\d{1,3})\s*([A-Z])\s*(\d{1,2})?\s*Y\s*(\d{1,4})\s*-?\s*(\d{1,8})?\s*(?:-?\s*(L)\s*(\d*))?$/.exec(String(id || '').trim().toUpperCase());
    return m ? { cap: +m[1], letter: m[2], terr: m[3] || '', year: m[4], no: m[5] || '', leg: m[6] ? m[7] : null } : null;
  }
  /** What an ID of the template's shape has that does not fit, each { k, say }, and fix: the same ID with every part that can be told put right.
      o: { size (the cable's cores), net (the project's), appLeg (the app writes the leg after it: none is asked for, one typed is said) }.
      Free text, or nothing to say: { shape, L: [], fix: '' }. */
  function check(id, o) {
    o = o || {}; var p = parse(id), L = [], add = function (k, say) { L.push({ k: k, say: say }); }; if (!p) return { shape: false, L: L, fix: '' };
    var q = { cap: p.cap, letter: p.letter, terr: p.terr, year: p.year, no: p.no, leg: p.leg }, sure = true, W = letter(o.net);
    if (o.size && +o.size !== p.cap) { add('cap', 'It says ' + p.cap + 'C; the cable is ' + o.size + 'C'); q.cap = +o.size; }
    if (W.fill && p.letter !== W.letter) { add('letter', 'Its letter is ' + p.letter + '; ' + (o.net === 'core' ? 'a CORE' : o.net === 'odn' ? 'an ODN' : 'an ACCESS') + ' project\'s is ' + W.letter); q.letter = W.letter; }
    if (!p.terr) { add('terr', 'The territory number is missing after the letter'); sure = false; }
    if (p.year.length !== 2) { add('year', 'The year is two digits (Y25)'); if (p.year.length === 4 && /^20/.test(p.year)) q.year = p.year.slice(2); else sure = false; }
    if (!p.no) { add('no', 'The number of the year is missing (five digits: 00001)'); sure = false; }
    else if (p.no.length !== 5) { add('no', 'The number of the year is five digits (00001)'); if (p.no.length < 5) q.no = pad(p.no, 5); else if (/^0+\d{5}$/.test(p.no)) q.no = p.no.slice(-5); else sure = false; }
    if (o.appLeg) { if (p.leg != null) { add('leg', 'The app adds the leg itself (-L1, -L2…): leave it out here'); q.leg = null; } }
    else if (p.leg == null) { add('leg', 'The leg is missing at the end (L1)'); q.leg = '1'; }
    else if (!+p.leg) { add('leg', 'The leg is L and a number (L1)'); q.leg = '1'; }
    var fix = sure ? String(q.cap) + q.letter + q.terr + 'Y' + q.year + '-' + q.no + (q.leg != null ? 'L' + (+q.leg) : '') : '';
    return { shape: true, L: L, fix: L.length && fix !== String(id).trim().toUpperCase() ? fix : '' };
  }
  return { LETTER: LETTER, FLAGS: FLAGS, letter: letter, suggest: suggest, parse: parse, check: check };
});
