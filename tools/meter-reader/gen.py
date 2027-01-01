"""Made-up photos of power meter screens, for training the reader of modules/odn/meternet.js (README.md). Every number, name and layout is drawn here; no picture of a real meter goes in.
sample(rng) -> (gray image uint8 H x W, [(text, quad 4x2 float: top-left, top-right, bottom-right, bottom-left)])"""
import glob, os, sys, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
B = os.environ.get('FONTS', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')).rstrip('/') + '/'  # the npm packages unpacked there (README.md)
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '', 'L': 'def', 'o': 'cdeg', 'H': 'bcefg', 'i': 'c', 'O': 'abcdef', 'F': 'aefg', 'E': 'adefg', 'r': 'eg'}
ds7 = sorted(glob.glob(B + 'dseg*/**/DSEG7Classic*.ttf', recursive=True) + glob.glob(B + 'dseg*/**/DSEG7Modern*.ttf', recursive=True))
FONTS = [f for f in glob.glob('/usr/share/fonts/**/*.[to]tf', recursive=True) if any(k in f for k in ('DejaVuSans', 'LiberationSans', 'LiberationMono', 'Inter', 'JetBrains', 'FreeSans', 'FreeMono', 'Carlito', 'NotoSans-', 'Roboto', 'Open', 'Lato', 'Ubuntu')) and 'Emoji' not in f]
def _woff():
    from fontTools.ttLib import TTFont
    out = []; os.makedirs(B + 'ttf', exist_ok=True)
    for f in glob.glob(B + 'fontsource-*/package/files/*latin-[4-7]00-normal.woff*'):
        if 'latin-ext' in f: continue
        o = B + 'ttf/' + os.path.basename(f).rsplit('.', 1)[0] + '.ttf'
        if not os.path.exists(o):
            try: t = TTFont(f); t.flavor = None; t.save(o)
            except Exception: continue
        out.append(o)
    return sorted(set(out))
FONTS = sorted(FONTS) + _woff(); _fc = {}
def font(f, h):
    k = (f, h)
    if k not in _fc:
        if len(_fc) > 600: _fc.clear()
        _fc[k] = ImageFont.truetype(f, h)
    return _fc[k]
WAVES = [850, 980, 1270, 1300, 1310, 1383, 1410, 1450, 1490, 1510, 1550, 1577, 1610, 1625, 1650]


class Scr:
    """A screen being drawn: ink (0..1) in float32, words kept with their boxes."""
    def __init__(s, w, h, r): s.a = np.zeros((h, w), np.float32); s.gh = np.zeros((h, w), np.float32); s.w, s.h, s.r = w, h, r; s.T = []
    def poly(s, P, v=1.0, a=None): cv2.fillPoly(s.a if a is None else a, [np.round(np.array(P) * 16).astype(np.int32)], float(v), cv2.LINE_AA, 4)
    def seg(s, t, x, y, h, st):
        """t in seven-segment digits; y: the baseline (bottom). Gives the right edge."""
        w, th, gap, ln, hexa = st['w'] * h, st['t'] * h, st['g'] * h, st['lean'], st['hex']; X0, X1 = 1e9, -1e9; adv = st['adv'] * h; dot = st['dot'] * h; xi = x; pend = None
        def cell(ch, x, a, v):
            nonlocal X0, X1
            on = SEG.get(ch, ''); q = th * (0.5 if hexa else 0)
            def P(pts):
                nonlocal X0, X1
                Q = [(x + px + ln * (h - py), y - h + py) for px, py in pts]; s.poly(Q, v, a)
                if a is None: X0 = min(X0, min(p[0] for p in Q)); X1 = max(X1, max(p[0] for p in Q))
            def hz(yy): P([(q + gap, yy), (th + gap * .5, yy - th / 2), (w - th - gap * .5, yy - th / 2), (w - q - gap, yy), (w - th - gap * .5, yy + th / 2), (th + gap * .5, yy + th / 2)] if hexa else [(gap, yy - th / 2), (w - gap, yy - th / 2), (w - th, yy + th / 2), (th, yy + th / 2)] if yy < h * .3 else [(th, yy - th / 2), (w - th, yy - th / 2), (w - gap, yy + th / 2), (gap, yy + th / 2)] if yy > h * .7 else [(th * .5 + gap, yy), (th + gap, yy - th / 2), (w - th - gap, yy - th / 2), (w - th * .5 - gap, yy), (w - th - gap, yy + th / 2), (th + gap, yy + th / 2)])
            def vt(xx, a0, b0): P([(xx, a0 + q + gap), (xx + th / 2, a0 + th * .5 + gap), (xx + th / 2, b0 - th * .5 - gap), (xx, b0 - q - gap), (xx - th / 2, b0 - th * .5 - gap), (xx - th / 2, a0 + th * .5 + gap)])
            Tp, M, Bt = th / 2, h / 2, h - th / 2
            for c in on:
                if c == 'a': hz(Tp)
                elif c == 'g': hz(M)
                elif c == 'd': hz(Bt)
                elif c == 'f': vt(th / 2, Tp, M)
                elif c == 'b': vt(w - th / 2, Tp, M)
                elif c == 'e': vt(th / 2, M, Bt)
                elif c == 'c': vt(w - th / 2, M, Bt)
        for ch in t:
            if ch == '.':
                xx = x - adv + w + (adv - w) * st['dx']; r = dot / 2; cy = y - r
                if st['rd']: cv2.circle(s.a, (int(xx * 16), int(cy * 16)), int(r * 16), 1.0, -1, cv2.LINE_AA, 4)
                else: s.poly([(xx - r, cy - r), (xx + r, cy - r), (xx + r, cy + r), (xx - r, cy + r)])
                X1 = max(X1, xx + r); X0 = min(X0, xx - r); continue
            if ch == '-' and st['mn'] < 1:
                L = st['mn'] * h; s.poly([(x + ln * h / 2, y - h / 2 - th * .45), (x + L + ln * h / 2, y - h / 2 - th * .45), (x + L + ln * h / 2, y - h / 2 + th * .45), (x + ln * h / 2, y - h / 2 + th * .45)]); X0 = min(X0, x + ln * h / 2); X1 = max(X1, x + L + ln * h / 2); x += L + st['mg'] * h; continue
            if st['ghost'] > 0: cell('8', x, s.gh, st['ghost'])
            c = ch; cell(c, x, None, 1.0)
            if ch == '7' and st['seven']:
                P0 = SEG['7']; SEG['7'] = 'f'; cell('7', x, None, 1.0); SEG['7'] = P0
            x += adv
        return X0, X1, x
    def segword(s, t, x, y, h, st):
        wd = sum(0 if c == '.' else (st['mn'] + st['mg']) * h if c == '-' else st['adv'] * h for c in t) + st['lean'] * h
        if x + wd > s.w or any(x < q[3] and x + wd > q[1] and y - h < q[4] and y > q[2] for q in s.T): return x, x
        X0, X1, e = s.seg(t, x, y, h, st); lab = t.replace('O', '0')
        if X1 > X0: s.T.append((lab, X0, y - h, X1, y, h, st['lean'], 'seg'))
        return e, X1
    def text(s, t, x, y, h, f, lab=None, kind='pr', dotm=None):
        """t in a printed font; h: the height of its capitals; y: the baseline."""
        F = font(f, 100); b = F.getbbox('H'); px = max(8, int(round(h * 100 / max(1, b[3] - b[1]))))
        if dotm:
            g = max(7, dotm); F = font(f, max(8, int(round(g * 100 / max(1, b[3] - b[1]))))); bb = F.getbbox(t); W, H = bb[2] - bb[0] + 2, bb[3] - bb[1] + 2; im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).text((1 - bb[0], 1 - bb[1]), t, 255, font=F); a = (np.asarray(im) > 110).astype(np.float32); k = max(2, int(round(h / g))); a = np.kron(a, np.ones((k, k), np.float32))
            if k >= 3 and s.r.random() < .7: a[::k] *= .35; a[:, ::k] *= .35
            hb = F.getbbox('H'); top = y - (hb[3] - bb[1] + 1) * k; lh = (hb[3] - hb[1]) * k
        else:
            F = font(f, px); bb = F.getbbox(t); W, H = bb[2] - bb[0] + 4, bb[3] - bb[1] + 4; im = Image.new('L', (max(1, W), max(1, H)), 0); ImageDraw.Draw(im).text((2 - bb[0], 2 - bb[1]), t, 255, font=F); a = np.asarray(im).astype(np.float32) / 255; hb = F.getbbox('H'); top = y - (hb[3] - bb[1] + 2); lh = hb[3] - hb[1]
        X, Y = int(round(x)), int(round(top)); H, W = a.shape; x0, y0, x1, y1 = max(0, X), max(0, Y), min(s.w, X + W), min(s.h, Y + H)
        if x1 <= x0 or y1 <= y0: return x
        if X + W > s.w or X < 0 or any(X < t[3] - 1 and X + W > t[1] + 1 and Y + 2 < t[4] and Y + H - 2 > t[2] for t in s.T): return x
        s.a[y0:y1, x0:x1] = np.maximum(s.a[y0:y1, x0:x1], a[y0 - Y:y1 - Y, x0 - X:x1 - X]); lab = t if lab is None else lab
        if lab: s.T.append((lab.replace('\u03bc', 'u').replace('\u00b5', 'u').replace('\u03bb', '?'), X, Y + 1, X + W, Y + H - 1, lh, 0, kind))
        return X + W


def style(r):
    return dict(w=r.uniform(.42, .62), t=r.uniform(.07, .165), g=r.choice([0, .008, .018, .03, .045, .06]), lean=r.choice([0, 0, .05, .08, .1, .13, .17]), hex=r.random() < .55, adv=0, dot=r.uniform(.09, .16), rd=r.random() < .5, dx=r.uniform(.35, .65), mn=r.uniform(.25, .5), mg=r.uniform(.08, .3), ghost=r.choice([0, 0, 0, .04, .08, .13, .18]), seven=r.random() < .12)
def newstyle(r): s = style(r); s['adv'] = s['w'] + (r.uniform(.12, .32) if r.random() < .55 else r.uniform(.3, .66)); s['dot'] = min(s['dot'], (s['adv'] - s['w']) * .95); return s
def value(r):
    k = r.random()
    if k < .72: v = -r.uniform(0, 45) if r.random() < .8 else -r.uniform(0, 75)
    elif k < .93: v = r.uniform(0, 12)
    else: v = r.uniform(12, 40)
    d = 2 if r.random() < .84 else 1; t = f'{abs(v):.{d}f}'
    if r.random() < .18 and abs(v) < 10: t = '0' + t
    return ('-' if v < 0 else '+' if r.random() < .05 else '') + t
def low(r): return r.choice(['Lo', 'LO', 'Low', 'LOW', '----', '--.--', '---', '-.--', 'Hi', 'HI', 'OL', 'No Signal', 'LL', '<-50'])
def word(r):
    k = r.random()
    if k < .5: return r.choice(['REF', 'BURST', 'Burst', 'PASS', 'FAIL', 'WARN', 'Pass', 'Fail', 'Warn', 'CW', 'HOLD', 'AUTO', 'ONU', 'OLT', 'Video', 'Voice', 'Data', 'USB', 'SAVE', 'SET', 'MENU', 'OPM', 'VFL', 'PON', 'GPON', 'XGS', 'Bat', 'No', 'Threshold', 'Up', 'Down', 'DATA', 'Hz', '270Hz', '1kHz', '2kHz', 'Tone', 'POWER', 'METER', 'OPTICAL', 'TEST', 'LOSS', 'POWER METER', 'Upstream', 'Downstream', 'LIGHT', 'ON/OFF', 'dBm/W', 'dB/dBm', 'ESC', 'OK', 'Wavelength', 'Power', 'Status'])
    if k < .65: return f'{r.integers(0, 24):02d}:{r.integers(0, 60):02d}'
    if k < .75: return f'{r.integers(1, 100)}%'
    if k < .85: return str(r.integers(0, 1000))
    if k < .9: return f'20{r.integers(18, 40)}-{r.integers(1, 13):02d}-{r.integers(1, 29):02d}'
    A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return ''.join(A[i] for i in r.integers(0, 26, r.integers(2, 8))) if r.random() < .5 else ''.join((A.lower())[i] for i in r.integers(0, 26, r.integers(3, 9)))


def screen(r):
    """One screen: (ink, ghost, words)."""
    kind = r.choice(['opm', 'opm', 'pon', 'pon', 'pon', 'tft', 'stack', 'loose']); W = 900; H = int(W * r.uniform(.5, 1.1)) if kind != 'opm' else int(W * r.uniform(.45, .85)); s = Scr(W, H, r); f = FONTS[r.integers(len(FONTS))]; f2 = f if r.random() < .6 else FONTS[r.integers(len(FONTS))]
    how = 'seg' if kind in ('opm',) and r.random() < .85 else r.choice(['seg', 'seg', 'dseg', 'print', 'dot']) if kind != 'tft' else r.choice(['print', 'print', 'print', 'dseg']); st = newstyle(r); st2 = st if r.random() < .5 else newstyle(r); dm = int(r.integers(8, 17)) if how == 'dot' else None; dsf = ds7[r.integers(len(ds7))]
    def num(t, x, y, h, st=st):
        if how == 'seg' and all(c in SEG or c == '.' for c in t): return s.segword(t, x, y, h, st)[1]
        if how == 'dseg' and all(c in '0123456789.-' for c in t): return s.text(t, x, y, h, dsf)
        return s.text(t, x, y, h, f, dotm=dm)
    def numw(t, h, st=st):  # how wide it will be
        if how == 'seg': return sum(0 if c == '.' else (st['mn'] + st['mg']) * h if c == '-' else st['adv'] * h for c in t)
        F = font(dsf if how == 'dseg' and all(c in '0123456789.-' for c in t) else f, 100); b = F.getbbox('H'); bb = F.getbbox(t); return (bb[2] - bb[0]) * h / max(1, b[3] - b[1])
    lab = lambda t, x, y, h: s.text(t, x, y, h, f2, dotm=dm if dm and r.random() < .8 else None)
    unit = r.choice(['dBm', 'dBm', 'dBm', 'dBm', 'dB', 'dB', 'dBm', 'dbm', 'DBM'] if how != 'seg' else ['dBm', 'dBm', 'dBm', 'dB', 'dB'])
    def wave(x, y, h, w=None):
        w = w or r.choice(WAVES); t = str(w); k = r.random()
        if k < .3: return lab(t + r.choice(['nm', ' nm']), x, y, h)
        if k < .4 and how != 'seg': return lab('\u03bb ' + t, x, y, h)
        e = num(t, x, y, h, st2) if how in ('seg', 'dseg') and r.random() < .8 else lab(t, x, y, h)
        return lab('nm', e + h * r.uniform(.08, .5), y, h * r.uniform(.4, .95)) if r.random() < .9 else e
    m = r.uniform(.02, .07) * W
    if kind in ('opm', 'stack'):
        h1 = H * r.uniform(.09, .22); y = m + h1; wave(m + r.uniform(0, .25) * W, y, h1)
        if r.random() < .6: lab(word(r), W * r.uniform(.68, .8), y, h1 * r.uniform(.4, .8))
        t = value(r) if r.random() < .93 else low(r); h2 = min(H * r.uniform(.28, .52), h1 * r.uniform(1.0, 4.5)); wd = numw(t, h2); room = (W - 2 * m) * r.uniform(.66, .84)
        if wd > room: h2 *= room / wd; wd = room
        up = r.random() < .5; y2 = (H - m - H * r.uniform(0, .06)) if up else y + h2 + H * r.uniform(.04, .12); x = m + r.uniform(0, 1) * max(0, room - wd); e = num(t, x, y2, h2); hu = h2 * r.uniform(.25, .62)
        ux = max(e + h2 * r.uniform(.06, .2), W - m - hu * 3.2 if r.random() < .4 else 0); lab(unit, min(ux, W - m - hu * 2.3), y2 if r.random() < .75 else y2 - h2 + hu, hu)
        a, b = (y + H * .03, y2 - h2 - H * .02) if up else (y2 + H * .03, H - m)
        if b - a > H * .08 and r.random() < .85:
            h3 = min(b - a, H * r.uniform(.07, .24)) * r.uniform(.7, 1); k = r.random(); x = m + r.uniform(0, .35) * W; y3 = a + h3
            if k < .55: e = num(f'{r.uniform(0, 999):.{r.integers(1, 3)}f}'[:6], x, y3, h3, st2); lab(r.choice(['uW', 'nW', 'mW', 'pW', '\u00b5W']), e + h3 * .3, y3, h3 * r.uniform(.4, .8))
            elif k < .85: e = lab(r.choice(['REF', 'Ref', 'REF:', 'Ref:']), x, y3, h3 * r.uniform(.5, .9)); e = num(value(r), e + h3 * .4, y3, h3, st2); lab(r.choice(['dBm', 'dB']), e + h3 * .2, y3, h3 * r.uniform(.4, .8))
            else: lab(word(r), x, y3, h3 * .7)
        if kind == 'stack' and r.random() < .5: lab(word(r), W * .7, H - m, H * .06)
    elif kind in ('pon', 'tft'):
        n = r.choice([2, 3, 3, 3, 3, 4]); top = m
        if r.random() < (.35 if kind == 'pon' else .7):
            h0 = H * r.uniform(.05, .085); x = m
            for _ in range(r.integers(1, 5)): x = lab(word(r), x, top + h0, h0) + W * r.uniform(.03, .12)
            top += h0 * 1.7
        if kind == 'tft' and r.random() < .4:
            h0 = H * r.uniform(.045, .07)
            for t, x in zip(['Wavelength', 'Power', 'Status'], [m, W * .4, W * .78]): lab(t if r.random() < .8 else word(r), x, top + h0, h0)
            top += h0 * 1.7
        bot = H - m
        if r.random() < .35:
            h0 = H * r.uniform(.05, .08); x = m
            for _ in range(r.integers(1, 4)): x = lab(word(r), x, bot, h0) + W * r.uniform(.05, .2)
            bot -= h0 * 1.7
        q = (bot - top) / n; ws = list(r.permutation(r.choice([[1310, 1490, 1550, 1577], [1310, 1490, 1550, 1625], [1270, 1310, 1490, 1577], [850, 1300, 1310, 1550]]))[:n]); ws = sorted(ws) if r.random() < .8 else ws
        if n == 3 and r.random() < .75: ws = [1310, 1490, 1550]
        above = r.random() < .22; hn = q * r.uniform(.42, .8) * (.62 if above else 1); hw = hn * r.uniform(.35, 1.0) if not above else q * .24; T = [value(r) if r.random() < .8 else low(r) for _ in ws]; xw = m + r.uniform(0, .06) * W; big = max(numw(t, hn) for t in T); wid = 0 if above else numw('1490', hw, st2) * 1.05 + hw * 1.6; tail = hn * 1.3; k = min(1, (W - 2 * m - wid - tail) / max(1, big)); hn *= k; big *= k
        if k < .8: hw = min(hw, hn)
        xn = xw + wid + max(0, W - 2 * m - wid - tail - big) * r.uniform(0, 1); right = r.random() < .6; one = r.random() < .12; hu = hn * r.uniform(.35, .95); alls = r.random() < .85
        for i, (w, t) in enumerate(zip(ws, T)):
            y = top + q * (i + .5) + hn / 2 + (q * .12 if above else 0)
            if above: wave(xw, top + q * i + hw * 1.05, hw, w)
            else: wave(xw, y - (0 if r.random() < .8 else (hn - hw) / 2), hw, w)
            tw = numw(t, hn); x = xn + (big - tw if right else 0); e = num(t, x, y, hn)
            if alls or i == 0: lab(unit, e + hn * r.uniform(.1, .5) if not right else xn + big + hn * .2, y, hu)
            if r.random() < .25: lab(r.choice(['PASS', 'FAIL', 'WARN', 'Pass', 'BURST', 'Burst', 'B', 'OK']), W * r.uniform(.8, .88), y - hn * .7, hn * r.uniform(.22, .4))
    else:
        for _ in range(r.integers(2, 6)):
            h = H * r.uniform(.07, .28); x = r.uniform(.02, .5) * W; y = r.uniform(h + 4, H - 4)
            if any(not (y - h > t[4] + 8 or y < t[2] - 8) for t in s.T): continue
            k = r.random()
            if k < .5: e = num(value(r), x, y, h); lab(r.choice(['dBm', 'dB', 'dBm', 'uW', 'V', 'km']), e + h * .2, y, h * r.uniform(.35, 1))
            elif k < .75: wave(x, y, h)
            else: lab(word(r), x, y, h * .8)
    for _ in range(r.integers(0, 3)):  # signs, a battery, lines
        x, y, a = r.uniform(0, W), r.uniform(0, H), H * r.uniform(.03, .08)
        if any(x + a * 3 > t[1] and x < t[3] and y + a > t[2] and y < t[4] for t in s.T): continue
        cv2.rectangle(s.a, (int(x), int(y)), (int(x + a * 2.2), int(y + a)), 1.0, max(2, int(a * .12))); cv2.rectangle(s.a, (int(x), int(y)), (int(x + a * r.uniform(.3, 2)), int(y + a)), 1.0, -1)
    if r.random() < .25: cv2.rectangle(s.a, (3, 3), (W - 4, H - 4), 1.0, int(r.integers(1, 5)))
    if kind == 'tft' and r.random() < .5:
        for i in range(1, r.integers(2, 5)): cv2.line(s.a, (0, int(H * i / 4)), (W, int(H * i / 4)), float(r.uniform(.2, .6)), 2)
    return s


def sample(r, side=640, asp=None):
    s = screen(r); W, H = s.w, s.h; ink = s.a; bg = r.uniform(5, 250); dim = r.random() < .3; d = r.uniform(10, 42) if dim else r.uniform(28, 190) if r.random() < .75 else r.uniform(18, 60); bg = r.uniform(18, 95) if dim and r.random() < .7 else bg; up = bg + d <= 253; dn = bg - d >= 2
    fg = bg + d if up and (not dn or r.random() < .45) else bg - d if dn else (253 if bg < 128 else 2); G = np.full((H, W), bg, np.float32)
    if r.random() < .3:  # panels of another shade behind some rows
        for _ in range(r.integers(1, 4)): y = r.integers(0, H - 10); G[y:y + r.integers(10, H // 2), :] += r.uniform(-14, 14)
    if r.random() < .4: o = r.integers(2, 14, 2); sh = np.roll(ink, (int(o[0]), int(o[1])), (0, 1)); G += cv2.GaussianBlur(sh, (0, 0), r.uniform(1, 5)) * (fg - bg) * r.uniform(.06, .3)
    G += s.gh * (fg - bg); f0 = r.uniform(.72, 1); G = G * (1 - ink * f0) + fg * ink * f0
    if r.random() < .4:  # the room mirrored in its glass: soft shapes of another shade, and scratches
        z = np.zeros((H, W), np.float32)
        for _ in range(r.integers(1, 7)): P = np.array([[r.uniform(-.1, 1.1) * W, r.uniform(-.1, 1.1) * H] for _ in range(r.integers(3, 7))]); cv2.fillPoly(z, [cv2.convexHull(np.round(P).astype(np.int32))], float(r.uniform(.2, 1)))
        G += cv2.GaussianBlur(z, (0, 0), r.uniform(2, 30)) * r.uniform(.2, 1.1) * abs(fg - bg) * r.choice([-1, 1], p=[.25, .75])
        for _ in range(r.integers(0, 6)): cv2.line(G, (int(r.uniform(0, W)), int(r.uniform(0, H))), (int(r.uniform(0, W)), int(r.uniform(0, H))), float(np.clip(bg + r.uniform(-40, 40), 0, 255)), 1, cv2.LINE_AA)
    oh, ow = (side, int(side * r.uniform(.6, 1))) if r.random() < .6 else (int(side * r.uniform(.55, 1)), side)
    k = (r.uniform(.4, 1.12) if r.random() < .75 else r.uniform(.25, .5)) * min(ow / W, oh / H * 1.0); ang = math.radians(r.normal(0, 5) if r.random() < .85 else r.uniform(-18, 18)); cx, cy = ow / 2 + r.uniform(-.16, .16) * ow, oh / 2 + r.uniform(-.2, .2) * oh; c, sn = math.cos(ang) * k, math.sin(ang) * k
    bod = r.uniform(5, 245) if not (dim and r.random() < .6) else r.uniform(150, 250); BP = r.uniform(.04, .3) * W, r.uniform(.05, .35) * H, r.uniform(.05, .9) * H; q = np.array([[0, 0], [W, 0], [W, H], [0, H]], np.float32); pj = r.uniform(-.055, .055, (4, 2)) * [W, H]; Q = np.array([[cx + (x - W / 2) * c - (y - H / 2) * sn, cy + (x - W / 2) * sn + (y - H / 2) * c] for x, y in q + pj], np.float32); M = cv2.getPerspectiveTransform(q, Q)
    # the picture behind: patches, then the body, then the screen
    out = np.full((oh, ow), r.uniform(10, 240), np.float32)
    for _ in range(r.integers(0, 25)): x, y = r.integers(-50, ow), r.integers(-50, oh); a = r.uniform(.1, .7); w2, h2 = r.integers(10, ow // 2), r.integers(10, oh // 2); x0, y0 = max(0, x), max(0, y); out[y0:max(0, y + h2), x0:max(0, x + w2)] = out[y0:max(0, y + h2), x0:max(0, x + w2)] * (1 - a) + r.uniform(0, 255) * a
    if r.random() < .5: out = cv2.GaussianBlur(out, (0, 0), r.uniform(1, 12))
    PT = lambda P: cv2.perspectiveTransform(np.array([P], np.float32), M)[0]; b = PT([[-BP[0], -BP[1]], [W + BP[0], -BP[1]], [W + BP[0], H + BP[2]], [-BP[0], H + BP[2]]]); cv2.fillPoly(out, [np.round(b).astype(np.int32)], bod, cv2.LINE_AA)
    words = []; ss = Scr(W, int(BP[1] + 1), r) if BP[1] > 40 else None
    if ss is not None and r.random() < .6:
        ff = FONTS[r.integers(len(FONTS))]; ss.text(word(r), W * r.uniform(.05, .5), BP[1] * .75, BP[1] * r.uniform(.2, .45), ff); tf = M @ np.array([[1, 0, 0], [0, 1, -BP[1]], [0, 0, 1.]]); z = cv2.warpPerspective(ss.a, tf, (ow, oh), flags=cv2.INTER_AREA); fb = bod + (r.uniform(60, 200) if bod < 128 else -r.uniform(60, 200)); out = out * (1 - z) + np.clip(fb, 0, 255) * z; words += [(t[0], cv2.perspectiveTransform(np.array([[[t[1], t[2]], [t[3], t[2]], [t[3], t[4]], [t[1], t[4]]]], np.float32), tf)[0]) for t in ss.T]
    if BP[2] > 120 and r.random() < .6:
        s3 = Scr(W, int(BP[2]), r); ff = FONTS[r.integers(len(FONTS))]
        for i in range(r.integers(1, 7)): x, y = W * (.05 + .32 * (i % 3)), BP[2] * (.35 if i < 3 else .8); s3.text(word(r), x, y, BP[2] * r.uniform(.08, .14), ff)
        tf = M @ np.array([[1, 0, 0], [0, 1, H], [0, 0, 1.]]); z = cv2.warpPerspective(s3.a, tf, (ow, oh), flags=cv2.INTER_AREA); fb = bod + (r.uniform(60, 200) if bod < 128 else -r.uniform(60, 200)); out = out * (1 - z) + np.clip(fb, 0, 255) * z; words += [(t[0], cv2.perspectiveTransform(np.array([[[t[1], t[2]], [t[3], t[2]], [t[3], t[4]], [t[1], t[4]]]], np.float32), tf)[0]) for t in s3.T]
    if k < .8: G = cv2.GaussianBlur(G, (0, 0), .38 / k)
    z = cv2.warpPerspective(np.ones((H, W), np.float32), M, (ow, oh)); g = cv2.warpPerspective(G, M, (ow, oh), borderMode=cv2.BORDER_REPLICATE); out = out * (1 - z) + g * z
    for t in s.T:
        ln = t[6] * (t[4] - t[2]); words.append((t[0], PT([[t[1] + ln * .5, t[2]], [t[3], t[2]], [t[3] - ln * .5, t[4]], [t[1], t[4]]] if t[7] == 'seg' else [[t[1], t[2]], [t[3], t[2]], [t[3], t[4]], [t[1], t[4]]])))
    # light, shade, glare, blur, grain
    yy, xx = np.mgrid[0:oh, 0:ow].astype(np.float32); gx, gy = r.uniform(-1, 1, 2); out *= 1 + r.uniform(0, .35) * (gx * (xx / ow - .5) + gy * (yy / oh - .5)) * 2
    for _ in range(r.integers(0, 3) if r.random() < .5 else 0):
        a = np.zeros((oh, ow), np.float32); cv2.ellipse(a, (int(r.uniform(0, ow)), int(r.uniform(0, oh))), (int(r.uniform(8, ow * .35)), int(r.uniform(6, oh * .25))), float(r.uniform(0, 180)), 0, 360, 1.0, -1); out += cv2.GaussianBlur(a, (0, 0), r.uniform(4, 40)) * r.uniform(-60, 110)
    if r.random() < .12: p = r.uniform(3, 9); th = r.uniform(0, 3.14); out += np.sin((xx * math.cos(th) + yy * math.sin(th)) * 2 * math.pi / p) * r.uniform(2, 9)
    if r.random() < .6: out = cv2.GaussianBlur(out, (0, 0), r.uniform(.3, 1.6) * (.7 if dim else 1))
    if r.random() < .12: n = int(r.integers(3, 7)); K = np.zeros((n, n), np.float32); (cv2.line(K, (0, int(r.integers(0, n))), (n - 1, int(r.integers(0, n))), 1.0)); out = cv2.filter2D(out, -1, K / K.sum())
    out += r.normal(0, 1, out.shape).astype(np.float32) * r.uniform(0, 3.2 if dim else 9)
    if r.random() < .3: out = (np.clip(out, 0, 255) / 255) ** r.uniform(.6, 1.6) * 255
    out = np.clip(out, 0, 255).astype(np.uint8); out = cv2.imdecode(cv2.imencode('.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, int(r.integers(35, 96))])[1], 0); return out, words


if __name__ == '__main__':
    import json, time
    a, n, dst = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; cv2.setNumThreads(1); L = []; t0 = time.time()
    with open(f'{dst}/{a:03d}.bin', 'wb') as fo:
        r = np.random.default_rng(int(os.environ.get('SEED', 1000)) + a); p = 0
        for i in range(n):
            try: im, ws = sample(r)
            except Exception as e:
                if i < 3: print('skip', repr(e)[:200])
                continue
            b = cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 92])[1].tobytes(); fo.write(b); L.append([p, len(b), [[t, [round(float(v), 1) for v in q.reshape(-1)]] for t, q in ws]]); p += len(b)
    json.dump(L, open(f'{dst}/{a:03d}.json', 'w')); print(a, len(L), f'{time.time() - t0:.0f}s')
