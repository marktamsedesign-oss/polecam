#!/usr/bin/env python3
"""G-eSAA's bundled fonts (plan PDF and Drawing): makes modules/fonts/f1/*.ttf and modules/fonts/fontdata.js.

  python3 tools/fonts/build.py [--src /usr/share/fonts/truetype]

Needs fontTools (pip install fonttools). The open fonts are read from the machine (Debian / Ubuntu packages fonts-liberation,
fonts-crosextra-carlito, fonts-crosextra-caladea, fonts-dejavu-core), cut to the Western (Windows-1252) characters the plan PDF can
print, without hinting, kerning or ligatures, and renamed (their licences do not allow a changed font under its first name:
see modules/fonts/README.md). The Hershey stroke fonts are read from tools/fonts/hershey/*.jhf (James Hurt's format).
When a font changes, give the folder a new name (f1 -> f2: DIR here, and FONTS in sw.js), so no device keeps the old file.
"""
import json, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
DIR = 'f1'
SRC = sys.argv[sys.argv.index('--src') + 1] if '--src' in sys.argv else '/usr/share/fonts/truetype'
STY = ['Regular', 'Bold', 'Italic', 'BoldItalic']
# family: its name in the app, the open font it is cut from, the fonts it prints, its files (Regular, Bold, Italic, BoldItalic),
# cap: the capitals' height the text height is taken as (the font it stands for; None: this font's own)
FAMS = [
    dict(id='sans', css='GeSAA Sans', name='Liberation Sans', back='Arial, Helvetica, sans-serif', cap=0.718, dir='liberation',
         files=['LiberationSans-Regular', 'LiberationSans-Bold', 'LiberationSans-Italic', 'LiberationSans-BoldItalic']),
    dict(id='serif', css='GeSAA Serif', name='Liberation Serif', back='"Times New Roman", Times, serif', cap=0.662, dir='liberation',
         files=['LiberationSerif-Regular', 'LiberationSerif-Bold', 'LiberationSerif-Italic', 'LiberationSerif-BoldItalic']),
    dict(id='mono', css='GeSAA Mono', name='Liberation Mono', back='"Courier New", Courier, monospace', cap=0.571, dir='liberation',
         files=['LiberationMono-Regular', 'LiberationMono-Bold', 'LiberationMono-Italic', 'LiberationMono-BoldItalic']),
    dict(id='sansc', css='GeSAA Sans C', name='Carlito', back='Calibri, Arial, sans-serif', cap=None, dir='crosextra',
         files=['Carlito-Regular', 'Carlito-Bold', 'Carlito-Italic', 'Carlito-BoldItalic']),
    dict(id='serifc', css='GeSAA Serif C', name='Caladea', back='Cambria, "Times New Roman", serif', cap=None, dir='crosextra',
         files=['Caladea-Regular', 'Caladea-Bold', 'Caladea-Italic', 'Caladea-BoldItalic']),
    # DejaVu Sans' slanted faces are not on this machine: the upright ones, slanted by the app (sh: the slant, tan 11 degrees)
    dict(id='sansv', css='GeSAA Sans V', name='DejaVu Sans', back='Verdana, Tahoma, sans-serif', cap=None, dir='dejavu',
         files=['DejaVuSans', 'DejaVuSans-Bold', None, None]),
]
HERSHEY = [('simplex', 'futural'), ('duplex', 'futuram'), ('complex', 'timesr'), ('triplex', 'timesrb'), ('italic', 'timesi'),
           ('italict', 'timesib'), ('script', 'scripts'), ('scriptc', 'scriptc'), ('gothic', 'gothiceng')]

def win_uni(c):
    try:
        return ord(bytes([c]).decode('cp1252'))
    except UnicodeDecodeError:
        return None

UNI = [u for u in (win_uni(c) for c in range(32, 256)) if u]

def cut(src, dst, fam, sty):
    f = TTFont(src)
    old = {r.nameID: r.toUnicode() for r in f['name'].names if r.platformID == 3}
    o = subset.Options()
    o.hinting = False; o.layout_features = []; o.notdef_outline = True; o.glyph_names = False; o.name_IDs = []; o.legacy_kern = False
    o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'kern', 'DSIG', 'FFTM', 'hdmx', 'VDMX', 'LTSH', 'gasp', 'meta', 'PCLT']
    s = subset.Subsetter(o); s.populate(unicodes=UNI); s.subset(f)
    ps = fam['css'].replace(' ', '') + '-' + sty
    sub = {'Regular': 'Regular', 'Bold': 'Bold', 'Italic': 'Italic', 'BoldItalic': 'Bold Italic'}[sty]
    names = {0: (old.get(0, '') + ' Cut to the Western characters and renamed for G-eSAA.').strip(), 1: fam['css'], 2: sub,
             3: f'{fam["css"]} {sub} {DIR}', 4: f'{fam["css"]} {sub}'.replace(' Regular', ''),
             5: f'Version 1.0; from {old.get(4, fam["name"])}, {old.get(5, "")}', 6: ps,
             13: old.get(13, ''), 14: old.get(14, '')}
    f['name'].names = []
    for k, v in names.items():
        if v:
            f['name'].setName(v, k, 3, 1, 0x409); f['name'].setName(v, k, 1, 0, 0)
    f.save(dst)
    return ps, old

def face(path, ps, fam, sty, sh=0):
    f = TTFont(path); upm = f['head'].unitsPerEm; cm = f.getBestCmap(); hm = f['hmtx'].metrics; k = 1000.0 / upm
    w = []
    for c in range(32, 256):
        u = win_uni(c); g = cm.get(u) if u else None
        if g is None and u == 0xA0: g = cm.get(0x20)
        if g is None and u == 0xAD: g = cm.get(0x2D)
        w.append(round(hm[g][0] * k) if g else 0)
    os2 = f['OS/2']; cap = getattr(os2, 'sCapHeight', 0) or 0
    if not cap: cap = f['glyf'][cm[ord('H')]].yMax
    h = f['head']; bold = 'Bold' in sty; ital = 'Italic' in sty
    fl = 32 | (1 if f['post'].isFixedPitch else 0) | (2 if fam['id'].startswith('serif') else 0) | (64 if ital else 0)
    return dict(file=os.path.basename(path), ps=ps, w=w, cap=round(cap / upm, 4), asc=round(f['hhea'].ascent * k), desc=round(f['hhea'].descent * k),
                bb=[round(h.xMin * k), round(h.yMin * k), round(h.xMax * k), round(h.yMax * k)], ia=round(f['post'].italicAngle if not sh else -11, 2),
                sv=140 if bold else 80, fl=fl | (64 if sh else 0), **({'sh': sh} if sh else {}))

def jhf(path):
    t = open(path, encoding='latin-1').read().replace('\r', '').replace('\n', '')
    out = []; i = 0
    while i + 8 <= len(t):
        n = int(t[i + 5:i + 8]); out.append(t[i + 8:i + 8 + 2 * n]); i += 8 + 2 * n
    return out

def main():
    out = os.path.join(ROOT, 'app', 'modules', 'fonts', DIR); os.makedirs(out, exist_ok=True)
    fams = []; faces = []; srcs = []
    for fam in FAMS:
        own = None
        for j, sty in enumerate(STY):
            base = fam['files'][j]
            if base is None:  # the upright file, slanted by the app
                up = faces[len(faces) - 2]; faces.append({**up, 'sh': 0.1944, 'ia': -11, 'fl': up['fl'] | 64}); continue
            dst = os.path.join(out, f'{fam["css"].replace("GeSAA ", "Ge").replace(" ", "")}-{sty}.ttf')
            ps, old = cut(os.path.join(SRC, fam['dir'], base + '.ttf'), dst, fam, sty)
            fc = face(dst, ps, fam, sty); faces.append(fc); srcs.append((os.path.basename(dst), old.get(4, base), old.get(5, ''), os.path.getsize(dst)))
            if own is None: own = fc['cap']
        fams.append(dict(id=fam['id'], css=fam['css'], name=fam['name'], back=fam['back'], cap=fam['cap'] or own))
    hs = []
    for hid, src in HERSHEY:
        g = jhf(os.path.join(HERE, 'hershey', src + '.jhf')); assert len(g) == 96, (src, len(g)); hs.append(dict(id=hid, src=src, g=g[:95]))
    data = dict(dir=DIR, fams=fams, faces=faces, hershey=hs)
    js = ('/* G-eSAA: the bundled fonts\' measures and the Hershey stroke fonts. Made by tools/fonts/build.py: do not edit by hand.\n'
          '   faces: 4 each family (regular, bold, italic, bold italic): its file, its widths (Windows-1252 codes 32-255, 1000ths of an em) and what a PDF says of it.\n'
          '   hershey: the Hershey fonts\' strokes, ASCII 32-126, as in James Hurt\'s format (each letter a pair of coordinates from \'R\'; the first pair: its left and\n'
          '   right edges; " R": pen up). The Hershey Fonts were originally created by Dr. A. V. Hershey while working at the U. S. National Bureau of Standards.\n'
          '   The format of the Font data in this distribution was originally created by James Hurt, Cognition, Inc., 900 Technology Park Drive, Billerica, MA 01821\n'
          '   (mit-eddie!ci-dandelion!hurt). See modules/fonts/README.md and the licences beside it. */\n'
          "(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GeFontData = factory(); })(typeof self !== 'undefined' ? self : this, function () {\n"
          "  'use strict';\n  return " + json.dumps(data, separators=(',', ':'), ensure_ascii=True) + ';\n});\n')
    open(os.path.join(ROOT, 'app', 'modules', 'fonts', 'fontdata.js'), 'w', encoding='ascii').write(js)
    tot = 0
    for n, full, ver, size in srcs:
        tot += size; print(f'{n:28s} {size:7d}  from {full} ({ver})')
    print('fonts:', len(srcs), 'bytes:', tot, 'fontdata.js:', len(js))

main()
