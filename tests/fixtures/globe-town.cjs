// A made-up town's roads, in metres east and north of its plaza, for tests/globe.test.cjs (the Globe's route along the roads).
// The same town as the Globe's demo: a western grid with gaps, a river with one road bridge, an eastern barangay, a highway,
// two long country roads, a scrap of road joined to nothing, and a footbridge (a footpath: not followed). No real place.
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PACK_EDGE = -2050; // west of this line the demo has no road pack
const inPack = (p) => p[0] >= PACK_EDGE;
function makeTown() {
  const R = rng(20261209), roads = [];
  const yh = (x) => 25 * Math.sin(x / 420);             // the highway's line
  const xr = (n) => 930 + 60 * Math.sin(n / 520);        // the river's centre line
  const WX = Array.from({ length: 12 }, (_, i) => -900 + 150 * i), WY = Array.from({ length: 11 }, (_, j) => -750 + 150 * j);
  const EX = Array.from({ length: 7 }, (_, i) => 1100 + 160 * i), EY = Array.from({ length: 9 }, (_, j) => -640 + 160 * j);
  const jit = () => (R() - 0.5) * 22;
  const wn = WX.map((x, i) => WY.map((y, j) => (j === 5 ? [x, yh(x)] : i === 6 ? [x, y] : [x + jit(), y + jit()])));
  const en = EX.map((x, i) => EY.map((y, j) => (j === 4 ? [x, yh(x)] : [x + jit() * 0.8, y + jit() * 0.8])));
  const runs = (nodes, keep) => { const out = []; let cur = [nodes[0]]; for (let k = 1; k < nodes.length; k++) { if (!keep && R() < 0.13) { if (cur.length > 1) out.push(cur); cur = [nodes[k]]; } else cur.push(nodes[k]); } if (cur.length > 1) out.push(cur); return out; };
  const ROWS = ['Mabini St', 'Bonifacio St', 'Luna St', 'Del Pilar St', 'Quezon St', '', 'Aguinaldo St', 'Burgos St', 'Jacinto St', 'Osmeña St', 'Roxas St'];
  for (let j = 0; j < 11; j++) if (j !== 5) for (const r of runs(WX.map((_, i) => wn[i][j]), false)) roads.push({ pts: r, cls: 'street', name: ROWS[j] });
  for (let i = 0; i < 12; i++) for (const r of runs(WY.map((_, j) => wn[i][j]), i === 6 || i === 11)) roads.push({ pts: r, cls: i === 6 ? 'secondary' : 'street', name: i === 6 ? 'Rizal Avenue' : `${i + 1}${['st', 'nd', 'rd'][i] || 'th'} St` });
  for (let j = 0; j < 9; j++) if (j !== 4) for (const r of runs(EX.map((_, i) => en[i][j]), false)) roads.push({ pts: r, cls: 'street', name: `East ${j + 1} St` });
  for (let i = 0; i < 7; i++) for (const r of runs(EY.map((_, j) => en[i][j]), i === 0 || i === 3)) roads.push({ pts: r, cls: 'street', name: `Purok ${i + 1} Rd` });
  const hx = [...new Set([...WX, ...EX, -2700, -2500, -2300, PACK_EDGE, -1900, -1700, -1500, -1300, -1100, 850, 1010, 2250, 2500, 2800, 3200])].sort((a, b) => a - b);
  roads.push({ pts: hx.filter((x) => x >= PACK_EDGE).map((x) => [x, yh(x)]), cls: 'primary', name: 'National Highway' });
  roads.push({ pts: [wn[6][10], [20, 1000], [60, 1250], [200, 1420], [500, 1480], [860, 1490], [1030, 1490], [1300, 1420], [1500, 1200], [1570, 900], en[3][8]], cls: 'secondary', name: 'Provincial Road' });
  roads.push({ pts: [[-1500, yh(-1500)], [-1480, 400], [-1350, 800], [-1000, 1150], [-500, 1350], [60, 1250]], cls: 'street', name: 'Farm Road' });
  roads.push({ pts: [wn[0][0], [-1200, -1000], [-1600, -1300], [-1900, -1500]], cls: 'street', name: 'Sitio Road' });
  roads.push({ pts: [[-1900, yh(-1900)], [-1920, -700], [-1900, -1500]], cls: 'street', name: 'Sitio Road' });
  roads.push({ pts: [[-1340, 150], [-1260, 160], [-1180, 150]], cls: 'street', name: 'Private road', scrap: true }); // (joined to nothing)
  roads.push({ pts: [wn[11][1], [820, -606], [1040, -620], en[0][0]], cls: 'path', name: 'Footbridge' });               // (a footpath: not followed)
  return { roads };
}
module.exports = { makeTown, inPack, PACK_EDGE };
