/* Shared by the splicing regression tests (Beta 7.57, part E): the made-up project of tests/splice-fixture.cjs answered, its saved work
   recomputed as the app does for the One PDF (SplicePipe.recompute), and its two drawings as the page, the page export and the One PDF
   draw them (Splice.build). Every name, ID, place and number is made up. A helper, not a test (the tests beside it require it). */
'use strict';
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..', 'app');
const F = require(path.join(ROOT, '..', 'tests', 'splice-fixture.cjs'));
const V = path.join(ROOT, 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const AK = globalThis.Ask, SP = globalThis.Splice;
const clone = (o) => JSON.parse(JSON.stringify(o));

const proj = () => AK.fromApp(F.hostData());
/** The made-up project answered: the small cell (a dummy NAP) to PINEWOOD EXCHANGE, 2 fibers, the live ports and the buffers in use. */
function answered(more) {
  const A = AK.freshAnswers(proj());
  return Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
}
/** Saved work as the app keeps it (meta.splice2): o.A more answers, o.E the drawings' edits, o.set the settings, o.title */
const saved = (o) => { o = o || {}; return { v: 2, A: answered(o.A), D: {}, E: clone(o.E || { sld: {}, det: {} }), title: o.title || {}, set: Object.assign({ tube: 'lowest' }, o.set) }; };
/** Recomputed as the app does before the One PDF (o.stage 'built': As-Built) */
const open = (sv, o) => PIPE.recompute(proj(), sv, Object.assign({ stage: 'plan' }, o));
/** What a recompute leaves to save again: the same work with its edits and settings as they are now */
const again = (sv, r) => Object.assign({}, sv, { A: r.A, D: r.D, E: clone(r.E), title: r.title, set: clone(r.set) });
/** A drawing's parts in model space ('sld' the single line, 'det' the detailed), the edits applied */
const prims = (r, view) => SP.build(Object.assign({}, r.model, { modelSpace: true }), [view === 'det' ? 'detailed' : 'sld']).sheets[0].prims;

/** An edit that is easy to find on a drawing: a colour of its own */
const MARK = { col: { rgb: '#ff00ff', aci: 6 } };
const isMarked = (q) => !!(q.col && q.col.rgb === MARK.col.rgb);
const marked = (P) => P.filter(isMarked);
const words = (P) => P.filter((q) => q.k === 'tx').map((q) => String(q.s));
const ptsOf = (q) => q.pts || (q.c ? [[q.c[0] - q.r, q.c[1] - q.r], [q.c[0] + q.r, q.c[1] + q.r]] : q.p ? [q.p] : []);
const boxOf = (P) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach((q) => ptsOf(q).forEach((p) => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); })); return b; };
/** A point's symbol on a drawing: its box (its key, sym:<id>, never changed) */
const symBox = (P, id) => boxOf(P.filter((q) => q.part === 'sym:' + id));
const dist = (b, p) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));
const inside = (b, p, pad) => dist(b, p) <= (pad || 0);

/* (beta 7.59, the Company logo on the splicing details) a made-up logo: a small PNG (RGB, w x h pixels, colour(x, y) → [r, g, b]) made here */
const CRC = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function pngOf(w, h, colour) {
  const zlib = require('node:zlib'), chunk = (t, d) => { const L = Buffer.alloc(4), C = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t, 'latin1'), d]); L.writeUInt32BE(d.length); C.writeUInt32BE(crc32(td)); return Buffer.concat([L, td, C]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = colour(x, y), o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** The made-up logo: 60 x 24 pixels, a blue and an orange block on white (no real company's) */
const LOGO_PNG = pngOf(60, 24, (x, y) => (y >= 4 && y < 20 && x >= 4 && x < 28 ? [20, 90, 200] : y >= 4 && y < 20 && x >= 32 && x < 56 ? [240, 140, 20] : [255, 255, 255]));
/** ezdxf's reading and audit of a DXF, with a Python that has ezdxf (GESAA_PY, else python3; none: null): "<audit errors> <fixes> <version> <each IMAGE's file>" */
function dxfAudit(text) {
  const { spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os');
  for (const py of [process.env.GESAA_PY, 'python3'].filter(Boolean)) {
    if (spawnSync(py, ['-c', 'import ezdxf'], { encoding: 'utf8' }).status !== 0) continue;
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-spldxf-')), f = path.join(d, 'splicing.dxf'); fs.writeFileSync(f, text);
    const r = spawnSync(py, ['-I', '-c', 'import sys, ezdxf\ndoc = ezdxf.readfile(sys.argv[1])\nb = doc.audit()\nims = [(e.image_def.dxf.filename if e.image_def else "-") for e in doc.modelspace().query("IMAGE")]\nprint(len(b.errors), len(b.fixes), doc.dxfversion, "|".join(ims))\nfor e in b.errors[:5]: print(e.message)', f], { encoding: 'utf8' });
    fs.rmSync(d, { recursive: true, force: true }); return ((r.stdout || '') + (r.stderr || '')).trim();
  }
  return null;
}

module.exports = { ROOT, F, V, PIPE, AK, SP, clone, proj, answered, saved, open, again, prims, MARK, isMarked, marked, words, ptsOf, boxOf, symBox, dist, inside, pngOf, LOGO_PNG, dxfAudit };
