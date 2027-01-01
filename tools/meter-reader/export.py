"""det.pt, rec.pt -> the numbers of the two networks for modules/odn/meternet.js: BatchNorm folded into each convolution, 8 bits a weight (a scale for each output channel)."""
import sys, os, json, base64, numpy as np, torch, torch.nn as nn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from net import *
D = os.path.dirname(os.path.abspath(__file__)) + '/'
I8, F4, C = [], [], []
def conv(c, bn, relu):
    w = c.weight.detach().numpy().astype(np.float64); o = w.shape[0]; b = c.bias.detach().numpy().astype(np.float64) if c.bias is not None else np.zeros(o)
    if bn is not None: s = np.sqrt(bn.running_var.numpy().astype(np.float64) + bn.eps); g = bn.weight.detach().numpy() / s; w = w * g[:, None, None, None]; b = b * g + bn.bias.detach().numpy() - bn.running_mean.numpy() * g
    sc = np.maximum(np.abs(w).reshape(o, -1).max(1), 1e-9) / 127; q = np.clip(np.round(w / sc[:, None, None, None]), -127, 127).astype(np.int8); I8.append(q.reshape(-1)); F4.append(np.concatenate([sc, b]).astype(np.float32))
    C.append([w.shape[1] * c.groups, o, *c.kernel_size, *c.stride, *c.padding, *c.dilation, c.groups, 1 if relu else 0]); return len(C) - 1
def cb_(m): return conv(m[0], m[1], len(m) > 2)
def ds(m): a = cb_(m.a); b = cb_(m.b); return [1 if m.r else 0, a, b]
def seq(m):
    out = []; L = list(m.children()) if not isinstance(m, DS) else [m]; i = 0
    while i < len(L):
        x = L[i]
        if isinstance(x, DS): out.append(ds(x))
        elif isinstance(x, nn.Sequential): out.append([2, cb_(x)])
        elif isinstance(x, nn.Conv2d): bn = L[i + 1] if i + 1 < len(L) and isinstance(L[i + 1], nn.BatchNorm2d) else None; out.append([2, conv(x, bn, bn is not None and i + 2 < len(L) and isinstance(L[i + 2], nn.ReLU))]); i += 2 if bn is not None else 0
        i += 1
    return out
d, r = Det(), Rec(); d.load_state_dict(torch.load(D + 'det.pt')); r.load_state_dict(torch.load(D + 'rec.pt')); d.eval(); r.eval()
P = {'det': {'s': [[[2, cb_(d.s0)]] + seq(d.s1), seq(d.s2), seq(d.s3), seq(d.s4)], 'l': [cb_(l) for l in d.l], 'h': seq(d.h)}, 'rec': seq(r.a) + seq(r.b) + [[2, conv(r.h, None, False)]], 'c': C, 'ch': CH}
w = np.concatenate(I8).tobytes(); f = np.concatenate(F4).tobytes(); P['w'] = base64.b64encode(w).decode(); P['f'] = base64.b64encode(f).decode(); json.dump(P, open(D + 'net.json', 'w'), separators=(',', ':')); print(len(C), 'convolutions', len(w), 'weights', os.path.getsize(D + 'net.json') // 1024, 'KB')
# a check for the JavaScript: the same picture in, the same numbers out
np.random.seed(1); x = np.random.randn(1, 2, 64, 96).astype(np.float32); y = np.random.randn(1, 2, 32, 80).astype(np.float32)
with torch.no_grad(): json.dump({'x': x.reshape(-1).tolist(), 'dx': d(torch.from_numpy(x)).numpy().reshape(-1).round(4).tolist(), 'y': y.reshape(-1).tolist(), 'ry': r(torch.from_numpy(y)).numpy().reshape(-1).round(4).tolist()}, open(D + 'check.json', 'w'))
