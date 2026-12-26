"""The two networks: Det finds the words of a picture, Rec reads the letters of one."""
import torch, torch.nn as nn, torch.nn.functional as F
CH = "0123456789-.+:%<ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz/?"   # class 0 is CTC's blank; the space is not read
def cb(i, o, k=3, s=1, g=1, d=1, act=True):
    p = [((a - 1) * d) // 2 for a in ((k, k) if isinstance(k, int) else k)]; L = [nn.Conv2d(i, o, k, s, p, d if isinstance(k, int) else (1, d), g, bias=False), nn.BatchNorm2d(o)]; return nn.Sequential(*L, *([nn.ReLU()] if act else []))
class DS(nn.Module):  # depthwise, then pointwise; added to what came in where the sizes agree
    def __init__(s, i, o, st=1, d=1, k=3): super().__init__(); s.a = cb(i, i, k, st, i, d); s.b = cb(i, o, 1, act=False); s.r = i == o and st == 1
    def forward(s, x): y = s.b(s.a(x)); return F.relu(x + y if s.r else y)
class Det(nn.Module):
    """2 x H x W (multiples of 32; the picture evened as a whole, and evened place by place) -> H/4 x W/4: is it the middle of a word"""
    def __init__(s, c=(12, 24, 48, 72, 96), f=32):
        super().__init__(); s.s0 = cb(2, c[0], 3, 2); s.s1 = nn.Sequential(DS(c[0], c[1], 2), DS(c[1], c[1]), DS(c[1], c[1])); s.s2 = nn.Sequential(DS(c[1], c[2], 2), DS(c[2], c[2]), DS(c[2], c[2])); s.s3 = nn.Sequential(DS(c[2], c[3], 2), DS(c[3], c[3]), DS(c[3], c[3]), DS(c[3], c[3])); s.s4 = nn.Sequential(DS(c[3], c[4], 2), DS(c[4], c[4]), DS(c[4], c[4], 1, 2), DS(c[4], c[4]))
        s.l = nn.ModuleList([cb(k, f, 1) for k in c[1:]]); s.h = nn.Sequential(DS(f, f), DS(f, f), nn.Conv2d(f, 1, 1))
    def forward(s, x):
        a = s.s1(s.s0(x)); b = s.s2(a); c = s.s3(b); d = s.s4(c); y = s.l[3](d)
        for l, z in ((s.l[2], c), (s.l[1], b), (s.l[0], a)): y = F.interpolate(y, scale_factor=2, mode='nearest') + l(z)
        return s.h(y)
class Rec(nn.Module):
    """2 x 32 x W (the cut evened as a whole, and evened along it) -> W/2 columns of letters (CTC)"""
    def __init__(s, n=len(CH) + 1, c=(24, 48, 64, 96, 128)):
        super().__init__(); s.a = nn.Sequential(cb(2, c[0], 3, 2), cb(c[0], c[1], 3), DS(c[1], c[1]), DS(c[1], c[2], (2, 1)), DS(c[2], c[2]), DS(c[2], c[2]), DS(c[2], c[3], (2, 1)), DS(c[3], c[3]), DS(c[3], c[3]))
        s.b = nn.Sequential(nn.Conv2d(c[3], c[3], (4, 1), 1, 0, 1, c[3], bias=False), nn.BatchNorm2d(c[3]), nn.ReLU(), cb(c[3], c[4], 1), *[DS(c[4], c[4], 1, d, (1, 5)) for d in (1, 2, 4, 1, 2)]); s.h = nn.Conv2d(c[4], n, 1)
    def forward(s, x): return s.h(s.b(s.a(x))).squeeze(2)
def two(g):
    """A gray picture (float) as Det sees it: evened as a whole, and place by place (the mean and the spread of the 49 x 49 round each point)."""
    import numpy as np, cv2
    a = (g - g.mean()) / (g.std() + 4); m = cv2.blur(g, (49, 49), borderType=cv2.BORDER_REPLICATE); q = cv2.blur(g * g, (49, 49), borderType=cv2.BORDER_REPLICATE); b = (g - m) / (np.sqrt(np.maximum(q - m * m, 0)) + 4); return np.stack([a, b]).astype(np.float32)
def along(g):
    """A cut of 32 rows (gray, float) as Rec sees it: evened as a whole, and by the mean and the spread of the columns 16 to each side of each (so a corner of a bright frame does not flatten the digits beside it)."""
    import numpy as np
    a = (g - g.mean()) / (g.std() + 4); n = g.shape[1]; c = np.concatenate([[0], np.cumsum(g.sum(0, dtype=np.float64))]); q = np.concatenate([[0], np.cumsum((g.astype(np.float64) ** 2).sum(0))]); i = np.arange(n); l, r = np.maximum(0, i - 16), np.minimum(n, i + 17); k = (r - l) * g.shape[0]; m = (c[r] - c[l]) / k; v = np.maximum(0, (q[r] - q[l]) / k - m * m)
    return np.stack([a, np.clip((g - m) / (np.sqrt(v) + 4), -4, 4)]).astype(np.float32)
if __name__ == '__main__':
    for m, x in ((Det(), torch.zeros(1, 2, 640, 480)), (Rec(), torch.zeros(1, 2, 32, 160))):
        mac = [0]; hs = [l.register_forward_hook(lambda l, i, o: mac.__setitem__(0, mac[0] + o.shape[1] * o.shape[2] * o.shape[3] * l.weight[0].numel())) for l in m.modules() if isinstance(l, nn.Conv2d)]; m.eval(); y = m(x); print(type(m).__name__, tuple(y.shape), sum(p.numel() for p in m.parameters()), 'numbers', round(mac[0] / 1e6, 1), 'M steps')
