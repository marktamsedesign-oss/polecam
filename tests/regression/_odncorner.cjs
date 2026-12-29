/* Shared by the tests of a street corner (beta 7.83, the owner's photo 4). Not a test itself (its name starts with "_"). Every street, pole and place is made up.
     DEMO EAST ST runs north to south (poles a1, a2, a3 and, past the corner, a4 on its east side); DEMO CORNER ST west to east meets it at (200, 0); DEMO WEST ST runs south from that street at x = cx - 5, with
     poles c1 (at its corner), c2, c3. A NAP on a2 and on c3: the cable goes round the corner, from a3 to c1. o: { cx: how far off the west street is (140: 69 m from a3 to c1; 160: 51 m), no: without a4,
     four: a pole b9 on the corner street's east end, up: a4 out of line, so that no pull-off fits } */
'use strict';
const W = require('./_odntown.cjs');
function corner(o) {
  o = { cx: 160, ...(o || {}) }; const R = [W.olt(170, 155), W.rec('a1', 204, 110), W.rec('a2', 204, 65), W.rec('a3', 204, 20), ...(o.no ? [] : [W.rec('a4', o.up ? 196 : 204, -20)]), W.rec('c1', o.cx, -6), W.rec('c2', o.cx + 1, -46), W.rec('c3', o.cx + 1, -86), ...(o.four ? [W.rec('b9', 228, -6)] : [])];
  return W.nap({ records: R, runs: [], spans: [], lines: [], areas: [], roads: [W.road([[200, 150], [200, 0], [200, -120]], 'Demo East St'), W.road([[60, 0], [o.cx - 5, 0], [200, 0], [240, 0]], 'Demo Corner St'), W.road([[o.cx - 5, 30], [o.cx - 5, 0], [o.cx - 5, -120]], 'Demo West St'), W.road([[150, 150], [200, 150]], 'Demo Top St')] }, ['c3', 'a2']);
}
module.exports = { W, corner };
