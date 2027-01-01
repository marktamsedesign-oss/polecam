"""PaddleOCR's English letter reader (en_PP-OCRv4_rec.onnx, Apache 2.0) as a list of steps and its numbers in 8 bits, for modules/odn/meternet.js: python ppexport.py MODEL.onnx OUT"""
import sys, json, numpy as np, onnx
from onnx import numpy_helper as nh
m = onnx.load(sys.argv[1]); out = sys.argv[2]; C = {t.name: nh.to_array(t) for t in m.graph.initializer}; N = []
for n in m.graph.node:
    a = {x.name: (nh.to_array(x.t) if x.type == onnx.AttributeProto.TENSOR else x.i if x.type == 2 else x.f if x.type == 1 else list(x.ints) if x.type == 7 else x.s.decode() if x.type == 3 else None) for x in n.attribute}
    if n.op_type == 'Constant': C[n.output[0]] = a['value']; continue
    N.append([n.op_type, list(n.input), list(n.output), a])
# BatchNorm into the convolution before it
use = {}
for n in N:
    for i in n[1]: use[i] = use.get(i, 0) + 1
by = {n[2][0]: n for n in N}; drop = set()
for n in N:
    if n[0] == 'BatchNormalization' and n[1][0] in by and by[n[1][0]][0] == 'Conv' and use[n[1][0]] == 1:
        c = by[n[1][0]]; w = C[c[1][1]].astype(np.float64); s, b, mu, v = (C[k].astype(np.float64) for k in n[1][1:5]); g = s / np.sqrt(v + n[3].get('epsilon', 1e-5)); b0 = C[c[1][2]].astype(np.float64) if len(c[1]) > 2 else np.zeros(w.shape[0]); kw, kb = c[2][0] + '.w', c[2][0] + '.b'; C[kw] = (w * g[:, None, None, None]).astype(np.float32); C[kb] = ((b0 - mu) * g + b).astype(np.float32); c[1] = [c[1][0], kw, kb]; c[2] = [n[2][0]]; drop.add(id(n))
N = [n for n in N if id(n) not in drop]; ids = {}; idof = lambda k: ids.setdefault(k, len(ids)); idof(m.graph.input[0].name)
I8, F4, K, seen = [], [], {}, 0; ni = nf = 0
for n in N:
    for j, k in enumerate(n[1]):
        if k not in C or idof(k) in K: continue
        t = C[k]; t = np.asarray(t)
        if t.dtype.kind in 'iub': K[idof(k)] = [list(t.shape), 'i', t.reshape(-1).tolist()]; continue
        t = t.astype(np.float32)
        if t.size <= 16: K[idof(k)] = [list(t.shape), 'v', [float(f'{x:.7g}') for x in t.reshape(-1)]]; continue
        if n[0] in ('Conv', 'MatMul') and t.ndim > 1:  # 8 bits: a scale for each output channel (Conv) or column (MatMul)
            q = t.reshape(t.shape[0], -1) if n[0] == 'Conv' else t.reshape(-1, t.shape[-1]).T; s = np.maximum(np.abs(q).max(1), 1e-9) / 127; z = np.clip(np.round(q / s[:, None]), -127, 127).astype(np.int8); z = z if n[0] == 'Conv' else z.T; I8.append(z.reshape(-1)); F4.append(s.astype(np.float32)); K[idof(k)] = [list(t.shape), 'c' if n[0] == 'Conv' else 'm', ni, nf]; ni += z.size; nf += s.size
        else: F4.append(t.reshape(-1)); K[idof(k)] = [list(t.shape), 'f', nf]; nf += t.size
G = []
for op, i, o, a in N:
    b = {k: (v if not isinstance(v, np.ndarray) else v.tolist()) for k, v in a.items() if v is not None and k not in ('data_layout',)}
    G.append([op, [idof(k) if k else -1 for k in i], [idof(k) for k in o], b])
i8 = np.concatenate(I8).tobytes(); f4 = np.concatenate(F4).astype('<f4').tobytes(); pad = (-len(i8)) % 4; open(out + '.bin', 'wb').write(i8 + b'\0' * pad + f4)
json.dump({'n': G, 'k': K, 'out': idof(m.graph.output[0].name), 'i8': len(i8), 'f': len(i8) + pad, 'ch': "0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~!\"#$%&'()*+,-./ "}, open(out + '.json', 'w'), separators=(',', ':'))
import os; print(len(G), 'steps', os.path.getsize(out + '.bin') // 1024, 'KB', os.path.getsize(out + '.json') // 1024, 'KB')
