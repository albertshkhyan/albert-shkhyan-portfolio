"""Draws closed-mouth shapes in the style of the guide's open grin, in the same box as mouth_smile.

Writes mouth_smile_closed.png (resting smile), mouth_rest.png and mouth_MBP.png into <layers-dir>
and adds them to its layers.json.

Usage: python closed_mouth.py <layers-dir>
"""
import json, sys, math
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]
MANIFEST = json.load(open(f'{OUT}/layers.json'))
BOX = MANIFEST['layers']['mouth_smile']
SS = 8
W, H = BOX['w'], BOX['h']
INK = (58, 20, 16, 255)
LIP = (214, 120, 110)

def bez(p0, p1, p2, n=60):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in (i/n for i in range(n+1))]

def stroke(d, pts, w0, w1, color):
    """Tapered stroke: width w0 at the ends, w1 in the middle."""
    n = len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i-1)]; b = pts[min(n-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy/L, dx/L
        t = i/(n-1); w = (w0 + (w1-w0)*math.sin(math.pi*t)) / 2
        left.append(((x+nx*w)*SS, (y+ny*w)*SS)); right.append(((x-nx*w)*SS, (y-ny*w)*SS))
    d.polygon(left + right[::-1], fill=color)

def mouth(name, a, c, b, sag_w, lip=True, ticks=True):
    im = Image.new('RGBA', (W*SS, H*SS), (0, 0, 0, 0))
    if lip:  # soft lower-lip shade under the line
        shade = Image.new('RGBA', im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(shade)
        lp = bez((a[0]+10, a[1]+7), (c[0], c[1]+9), (b[0]-12, b[1]+5))
        stroke(sd, lp, 2, 6, LIP + (90,))
        im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(SS*1.6)))
    d = ImageDraw.Draw(im)
    stroke(d, bez(a, c, b), 1.6, sag_w, INK)
    if ticks:  # little upturned corners (dimples)
        stroke(d, bez((a[0]+1, a[1]+1), (a[0]-2, a[1]-1), (a[0]-3, a[1]-5), 12), 1.2, 3.2, INK)
        stroke(d, bez((b[0]-1, b[1]+1), (b[0]+2, b[1]), (b[0]+4, b[1]-4), 12), 1.2, 3.2, INK)
    file = f'mouth_{name}.png'
    im.resize((W, H), Image.LANCZOS).save(f'{OUT}/{file}', optimize=True)
    MANIFEST['layers'][file[:-4]] = {'file': file, 'x': BOX['x'], 'y': BOX['y'], 'w': W, 'h': H}

mouth('smile_closed', (8, 10), (36, 38), (80, 31), 5.6)          # closed happy smile
mouth('rest', (14, 14), (40, 32), (74, 31), 5.0, ticks=False)  # relaxed, slightly smaller
mouth('MBP', (14, 18), (42, 28), (74, 31), 5.4, lip=False, ticks=False)  # lips pressed

json.dump(MANIFEST, open(f'{OUT}/layers.json', 'w'), indent=1)
print(f'closed_mouth: 3 shapes -> {OUT}')
