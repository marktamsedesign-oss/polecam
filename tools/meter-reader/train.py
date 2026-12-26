"""python train.py det|rec MINUTES THREADS [START.pt]: trains one of the two networks on data/ (gen.py); det.pt / rec.pt is written every 500 steps."""
import sys, json, glob, time, os, math, numpy as np, cv2, torch, torch.nn.functional as F
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from net import *
what, mins, thr = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); init = sys.argv[4] if len(sys.argv) > 4 else None; cv2.setNumThreads(1)
D = os.path.dirname(os.path.abspath(__file__)) + '/data/'
class Set(torch.utils.data.IterableDataset):
    def __init__(s, files, what, seed): s.f, s.w, s.s = files, what, seed
    def __iter__(s):
        wi = torch.utils.data.get_worker_info(); r = np.random.default_rng(s.s + (wi.id if wi else 0) * 77 + int(time.time()) % 9999); pool = []
        while True:
            f = s.f[r.integers(len(s.f))]; b = open(f[:-5] + '.bin', 'rb').read(); J = json.load(open(f))
            for i in r.permutation(len(J)):
                p, n, ws = J[i]; im = cv2.imdecode(np.frombuffer(b[p:p + n], np.uint8), 0)
                if s.w == 'det': yield s.det(im, ws, r)
                else:
                    pool += s.rec(im, ws, r)
                    if len(pool) >= 1024: pool.sort(key=lambda x: x[0].shape[2]); B = [pool[k:k + 64] for k in range(0, 1024, 64)]; pool = pool[1024:]; yield from (s.pack(B[k]) for k in r.permutation(len(B)))
    @staticmethod
    def pack(L):
        W = max(x.shape[2] for x, _ in L); X = np.zeros((len(L), 2, 32, W), np.float32)
        for i, (x, _) in enumerate(L): X[i, :, :, :x.shape[2]] = x
        return torch.from_numpy(X), torch.tensor([x.shape[2] // 2 for x, _ in L]), torch.tensor([CH.index(c) + 1 for _, t in L for c in t]), torch.tensor([len(t) for _, t in L])
    def rec(s, im, ws, r):
        H, W = im.shape; out = []; Q = [(t.replace(' ', ''), np.array(q, np.float32).reshape(4, 2)) for t, q in ws]; Q = [(t, q) for t, q in Q if t and all(c in CH for c in t)]
        if r.random() < .3:
            for (t1, a), (t2, b) in zip(Q[:-1], Q[1:]):
                h = np.linalg.norm(a[3] - a[0]); g = np.linalg.norm(b[0] - a[1]); gb = np.linalg.norm(b[3] - a[2])
                if gb < .6 * h and h > 8 and r.random() < .5: u = (a[1] - a[0]) / max(1, np.linalg.norm(a[1] - a[0])); e = np.dot(b[2] - a[0], u); q = np.array([a[0], a[0] + u * e, a[3] + u * np.dot(b[2] - a[3], u), a[3]], np.float32); Q.append((t1 + t2, q))
        for t, q in Q:
            h = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2; w = np.linalg.norm(q[1] - q[0])
            if h < 8 or w < 3 or q[:, 0].min() < -.05 * h or q[:, 1].min() < -.05 * h or q[:, 0].max() > W + .05 * h or q[:, 1].max() > H + .05 * h: continue
            if len(t) > 14 or (t in ('-', '.')) or (h < 10.5 and r.random() < .7): continue
            if set(t) <= set('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz/%') and not any(k in t for k in ('nm', 'dB', 'W', 'Lo', 'LO', 'Ref', 'REF')) and r.random() < .55: continue
            u = (q[1] - q[0] + q[2] - q[3]); u = u / max(1e-3, np.linalg.norm(u)); v = np.array([-u[1], u[0]]); py = r.uniform(.02, .24, 2) * h; px = r.uniform(.02, .32, 2) * h; an = r.normal(0, .025); q = q + r.normal(0, .02 * h, (4, 2)); q = np.array([q[0] - u * px[0] - v * py[0], q[1] + u * px[1] - v * py[0], q[2] + u * px[1] + v * py[1], q[3] - u * px[0] + v * py[1]]); m = q.mean(0); c, sn = math.cos(an), math.sin(an); q = (q - m) @ np.array([[c, sn], [-sn, c]]) + m
            # as the app cuts it: a straight box at the angle of the word
            hh = max(4, (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2); w2 = max(4, (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2); Wd = int(np.clip(round(32 * w2 / hh * r.uniform(.88, 1.14) / 4) * 4, 16, 288)); M = cv2.getPerspectiveTransform(q.astype(np.float32), np.array([[0, 0], [Wd, 0], [Wd, 32], [0, 32]], np.float32))
            src = im
            if hh > 64: k = 32 / hh; src = cv2.GaussianBlur(im, (0, 0), .42 / k)
            x = cv2.warpPerspective(src, M, (Wd, 32), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); x = along(x)
            if r.random() < .25: x = x + r.normal(0, r.uniform(0, .25), x.shape)
            if r.random() < .5: x = -x
            out.append((x.astype(np.float32), t))
        return out
    def det(s, im, ws, r):
        N = 448; H, W = im.shape; k = r.uniform(.55, 1.25); M = np.array([[k, 0, 0], [0, k, 0]], np.float64)
        ang = r.normal(0, 3) if r.random() < .5 else 0; M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, k); c = np.array([W / 2, H / 2]); big = [q for t, q in ws]
        if big and r.random() < .8: c = np.array(big[r.integers(len(big))], np.float32).reshape(4, 2).mean(0)
        c = M @ [c[0], c[1], 1]; M[:, 2] += [N * r.uniform(.25, .75) - c[0], N * r.uniform(.25, .75) - c[1]]; x = cv2.warpAffine(im, M, (N, N), flags=cv2.INTER_AREA if k < .8 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE if r.random() < .5 else cv2.BORDER_CONSTANT, borderValue=int(r.integers(256))).astype(np.float32); x = two(x)
        if r.random() < .5: x = -x
        y = np.zeros((N // 4, N // 4), np.float32); w = np.ones_like(y)
        for t, q in ws:
            q = np.array(q, np.float32).reshape(4, 2) @ M[:, :2].T.astype(np.float32) + M[:, 2].astype(np.float32); h = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2; L = np.linalg.norm(q[1] - q[0]); u = (q[1] - q[0]) / max(L, 1e-3); v = (q[3] - q[0]) / max(h, 1e-3); hs = .2 * h; ws2 = min(.2 * h, .3 * L); P = np.array([q[0] + u * ws2 + v * hs, q[1] - u * ws2 + v * hs, q[2] - u * ws2 - v * hs, q[3] + u * ws2 - v * hs]) / 4 - .375
            cv2.fillPoly(w, [np.round((q + np.array([-u - v, u - v, u + v, -u + v]) * 2) / 4 * 16).astype(np.int32)], 0.0 if h < 7.5 else 3.0, cv2.LINE_8, 4)
            if h >= 7.5: cv2.fillPoly(y, [np.round(P * 16).astype(np.int32)], 1.0, cv2.LINE_8, 4)
        return torch.from_numpy(x), torch.from_numpy(y)[None], torch.from_numpy(w)[None]
def dec(y, n):
    y = y.argmax(1); out = []
    for a, m in zip(y.tolist(), n.tolist()):
        t, l = '', 0
        for c in a[:m]:
            if c and c != l: t += CH[c - 1]
            l = c
        out.append(t)
    return out
if __name__ == '__main__':
    torch.set_num_threads(thr); torch.manual_seed(1); F_ = sorted(glob.glob(D + '*.json')); va, tr = F_[-2:], F_[:-2]; net = Det() if what == 'det' else Rec()
    if init:
        q = torch.load(init); k = 's0.0.weight' if what == 'det' else 'a.0.0.weight'
        if q[k].shape[1] == 1: q[k] = torch.cat([q[k] * .5, q[k] * .5], 1)  # (one that knew the first view only)
        net.load_state_dict(q)
    bs = 8 if what == 'det' else None; dl = iter(torch.utils.data.DataLoader(Set(tr, what, 5), batch_size=bs, num_workers=1, prefetch_factor=8)); vl = iter(torch.utils.data.DataLoader(Set(va, what, 9), batch_size=bs, num_workers=1, prefetch_factor=2)); V = [next(vl) for _ in range(12)]; del vl
    lr = 3e-3 if what == 'det' else 2.5e-3; lr = lr * .5 if init else lr; op = torch.optim.AdamW(net.parameters(), lr, weight_decay=1e-4); t0 = time.time(); i = 0; av = None; T = mins * 60
    while True:
        k = (time.time() - t0) / T
        if k >= 1: break
        for g in op.param_groups: g['lr'] = lr * min(1, (i + 1) / 200) * (.5 + .5 * math.cos(math.pi * k)) + 1e-5
        net.train(); b = next(dl)
        if what == 'det':
            x, y, w = b; p = net(x); l = F.binary_cross_entropy_with_logits(p, y, w, reduction='sum') / (w.sum() + 1); s = torch.sigmoid(p); m = (w > 0).float(); dice = 1 - (2 * (s * y * m).sum((1, 2, 3)) + 1) / ((s * m).sum((1, 2, 3)) + (y * m).sum((1, 2, 3)) + 1); l = l * 2 + dice.mean()
        else: x, n, t, tn = b; y = net(x); q = F.ctc_loss(F.log_softmax(y, 1).permute(2, 0, 1), t, n, tn, reduction='none', zero_infinity=True) / tn; keep = q.detach() < (1.1 if init or i > 3000 else 9.9); l = (q * keep).sum() / keep.sum().clamp(min=1)  # (a word nobody could read teaches nothing: left out)
        op.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 5); op.step(); av = l.item() if av is None else av * .98 + .02 * l.item(); i += 1
        if i % 500 == 0:
            net.eval()
            with torch.no_grad():
                if what == 'det':
                    a = c = 0
                    for x, y, w in V: p = net(x) > 0; m = w > 0; a += (p & (y > 0) & m).sum().item(); c += ((p | (y > 0)) & m).sum().item()
                    q = f'overlap {a / c:.3f}'
                else:
                    ok = tot = dg = dt = 0
                    for x, n, t, tn in V:
                        o = 0
                        for g, k2 in zip(dec(net(x), n), tn.tolist()):
                            z = ''.join(CH[c - 1] for c in t[o:o + k2].tolist()); o += k2; tot += 1; ok += g == z
                            if any(c.isdigit() for c in z): dt += 1; dg += g == z
                    q = f'words {ok / tot:.3f} numbers {dg / dt:.3f}'
            print(f'{i} {(time.time() - t0) / 60:.1f} min loss {av:.4f} {q}', flush=True); torch.save(net.state_dict(), f'{what}.pt')
    torch.save(net.state_dict(), f'{what}.pt'); print('DONE', i, flush=True)
