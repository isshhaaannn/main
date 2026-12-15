"""Rendered PNGs -> the files the site serves.  python 3d/encode_valley.py <renders dir>"""
import glob, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, root = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public')

def enc(job):
    f, out, w, q = job
    i = Image.open(f).convert('RGBA'); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    i.save(out, 'AVIF', quality=q, speed=4) if out.endswith('avif') else i.save(out, 'WEBP', quality=q, method=6)

jobs = []
for kind, w, q in (('wide', 1440, 40), ('tall', 720, 40)):
    for f in sorted(glob.glob(f'{src}/{kind}/*.png')):
        n = os.path.basename(f)[:3]
        if kind == 'wide': n = f'{int(n) * 2:03d}'   # the halves sit between, from <src>/mids
        jobs.append((f, f'{root}/valley/{kind}/{n}.avif', w, 58 if n == '000' else q))
for f in sorted(glob.glob(f'{src}/mids/*.png')):
    jobs.append((f, f'{root}/valley/wide/{os.path.basename(f)[:3]}.avif', 1440, 40))
first = f'{src}/wide/000.png'
if os.path.exists(first): jobs.append((first, f'{root}/valley/first.webp', 1440, 62))
for f in glob.glob(f'{src}/stf/*.png'):
    if 'branch' in f: continue  # not used on the site
    jobs.append((f, f'{root}/stills/{os.path.basename(f)[:-4]}.webp', 1500 if 'branch' in f else 1100, 76))
with ThreadPoolExecutor(8) as ex: list(ex.map(enc, jobs))
for d in ('valley/wide', 'valley/tall', 'stills'):
    fs = glob.glob(f'{root}/{d}/*'); print(d, len(fs), round(sum(map(os.path.getsize, fs)) / 1e6, 2), 'MB')
