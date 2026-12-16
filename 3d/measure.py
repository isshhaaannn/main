"""Measures the finished models for the category titles: public/3d/*.glb -> lib/specimens.json.  python 3d/measure.py

Widths are shares of the height, seen from the front and while the model rocks a little:
'low' is beside the letters (the bottom 45%), 'full' is overall."""
import glob, json, math, os, struct
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def points(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    g, data = json.loads(b[20:20 + n]), b[28 + n:]
    out = []
    for node in g['nodes']:
        if 'mesh' not in node:
            continue
        for p in g['meshes'][node['mesh']]['primitives']:
            a = g['accessors'][p['attributes']['POSITION']]
            v = g['bufferViews'][a['bufferView']]
            P = np.frombuffer(data, np.float32, a['count'] * 3, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 3) * node.get('scale', [1, 1, 1])
            q = np.array(node.get('rotation', [0, 0, 0, 1]))
            P = P + 2 * np.cross(q[:3], np.cross(q[:3], P) + q[3] * P) + node.get('translation', [0, 0, 0])
            out.append(P)
    return np.concatenate(out)


sizes = {}
for f in sorted(glob.glob(f'{ROOT}/public/3d/*.glb')):
    P = points(f)
    lo, hi = P.min(0), P.max(0)
    c, h = (lo + hi) / 2, hi[1] - lo[1]
    X, Z, low = P[:, 0] - c[0], P[:, 2] - c[2], P[:, 1] < lo[1] + h * .45
    wide = lambda m: round(float(max(2 * np.percentile(np.abs(X[m] * math.cos(a) + Z[m] * math.sin(a)), 99.6) for a in (-.3, -.15, 0, .15, .3)) / h), 3)
    sizes[os.path.basename(f)[:-4]] = {'low': wide(low), 'full': wide(P[:, 1] > -9)}
json.dump(sizes, open(f'{ROOT}/lib/specimens.json', 'w', newline='\n'), indent=1)
print(len(sizes), 'models', {k: (v['low'], v['full']) for k, v in sizes.items()})
