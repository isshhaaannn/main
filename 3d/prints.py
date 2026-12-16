"""Draws the printed seed packets and the bottle label used by build_specimens.py.  python 3d/prints.py"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'textures')
os.makedirs(OUT, exist_ok=True)


def font(size, italic=False):
    d = os.environ.get('CASLON', os.path.expanduser('~/BKClaude/Asset Library/Fonts/librecaslontext'))
    return ImageFont.truetype(os.path.join(d, 'LibreCaslonText-Italic[wght].ttf' if italic else 'LibreCaslonText[wght].ttf'), size)


def label_px():
    W, H = 1024, 640
    im = Image.new('RGB', (W, H), '#ece4d0')
    d = ImageDraw.Draw(im)
    d.rectangle((26, 26, W - 26, H - 26), outline='#1f3f2a', width=4)
    d.text((W / 2, 250), 'Neem oil', font=font(176), fill='#1f3f2a', anchor='mm')
    d.line((330, 372, W - 330, 372), fill='#1f3f2a', width=3)
    d.text((W / 2, 462), 'cold pressed, for leaves', font=font(64, True), fill='#1f3f2a', anchor='mm')
    return im


def packet_px(title, latin, ground, ink, seed=1):
    """A printed seed packet: a drawn sprig and real type."""
    W, H = 1024, 1456
    im = Image.new('RGB', (W, H), '#efe6d2')
    d = ImageDraw.Draw(im)
    d.rectangle((58, 210, W - 58, 1010), fill=ground)
    # a spray of leaves, drawn
    rg = np.random.default_rng(seed)

    def leaf(cx, cy, L, wd, a, col, rib):
        pts = []
        for side in (1, -1):
            for t in np.linspace(0, 1, 26)[::side]:
                w = wd * math.sin(math.pi * t ** .75) ** .9 * side
                pts.append((cx + math.cos(a) * L * t - math.sin(a) * w, cy + math.sin(a) * L * t + math.cos(a) * w))
        d.polygon(pts, fill=col)
        tip = (cx + math.cos(a) * L * .96, cy + math.sin(a) * L * .96)
        d.line((cx, cy, *tip), fill=rib, width=5)
        for t in np.linspace(.16, .82, 7):
            w = wd * math.sin(math.pi * t ** .75) ** .9 * .82
            bx, by = cx + math.cos(a) * L * t, cy + math.sin(a) * L * t
            for s in (1, -1):
                q = min(.95, t + .16)
                w = wd * math.sin(math.pi * q ** .75) ** .9 * .86
                d.line((bx, by, cx + math.cos(a) * L * q - math.sin(a) * w * s, cy + math.sin(a) * L * q + math.cos(a) * w * s), fill=rib, width=3)
    d.line((512, 980, 506, 420), fill='#9fb873', width=12)
    for i, (y, k) in enumerate(((880, 1.0), (760, 1.08), (640, 1.0), (530, .8))):
        for s in (-1, 1):
            a = -math.pi / 2 + s * (1.12 - .08 * i) + rg.uniform(-.06, .06)
            leaf(510, y + (s > 0) * 34, 285 * k, 78 * k, a, ('#6f9a4e', '#85ad5c', '#5d8a47')[(i + (s > 0)) % 3], '#c9dba0')
    if title == 'Marigold':
        for ring in range(7):                                       # ruffled rings, darker at the heart
            r, n = 190 - ring * 26, 22 - ring * 2
            for k in range(n):
                a = k * 2 * math.pi / n + ring * .4
                x, y, q = 507 + math.cos(a) * r * .72, 440 + math.sin(a) * r * .72, r * .30 + 8
                d.ellipse((x - q, y - q, x + q, y + q), fill=('#f6b63c', '#f3a42c')[k % 2] if ring < 5 else '#e0841c', outline='#d9861f', width=3)
    else:
        leaf(507, 440, 180, 46, -math.pi / 2, '#9dc06c', '#d9e8b4')
    d.text((W / 2, 1110), title, font=font(150 if len(title) < 8 else 124), fill=ink, anchor='mm')
    d.text((W / 2, 1222), latin, font=font(58, True), fill=ink, anchor='mm')
    d.line((58, 1286, W - 58, 1286), fill=ink, width=3)
    d.text((58, 1342), 'Sow 1 cm deep', font=font(44, True), fill=ink, anchor='lm')
    d.text((W - 58, 1342), 'Dungra, Ranchi', font=font(44, True), fill=ink, anchor='rm')
    d.text((W / 2, 132), 'vriksh valley', font=font(62, True), fill=ink, anchor='mm')
    return im.filter(ImageFilter.GaussianBlur(.8))


packet_px('Basil', 'Ocimum basilicum', '#1f4a2c', '#1c3a26', 1).save(f'{OUT}/packet1.png')
packet_px('Marigold', 'Tagetes erecta', '#b9502e', '#1c3a26', 2).save(f'{OUT}/packet2.png')
label_px().save(f'{OUT}/label.png')
