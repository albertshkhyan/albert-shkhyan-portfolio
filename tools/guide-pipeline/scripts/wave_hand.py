"""Draws the waving hand: his own forearm (from forearm.png, above the wrist) ending in an open palm,
in the style of the original art (flat skin, warm shade on the left edge, dark outline).

The layer hangs like the pointing forearm (fingers down, along the bone); the RestHello clip raises
the arm and swaps the forearm_r slot to this attachment ("wave"). Thumb on the left so that, raised
(about 160 deg clockwise), it points toward his head with the palm facing the viewer.

Writes forearm_wave.png into <layers-dir> and adds it to its layers.json.

Usage: python wave_hand.py <layers-dir>
"""
import json, math, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = sys.argv[1]
MANIFEST_PATH = f'{OUT}/layers.json'
MANIFEST = json.load(open(MANIFEST_PATH))
ARM = MANIFEST['layers']['forearm']

SS = 8                      # supersampling
PAD_L, PAD_R, PAD_B = 24, 14, 4   # extra room around the forearm box for the open hand
W, H = ARM['w'] + PAD_L + PAD_R, ARM['h'] + PAD_B
WRIST_Y = 100               # forearm rows kept above this (layer space); it fades into the palm
INK = (12, 10, 12, 255)
SKIN = (255, 233, 205, 255)
SHADE = (247, 176, 137, 255)
OUTLINE = 3.6               # px, like the original line weight at master resolution

im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))


def P(x, y):
    """Layer px (forearm box coordinates) → supersampled canvas px."""
    return ((x + PAD_L) * SS, y * SS)


def spline(points, n=14):
    """Closed Catmull-Rom curve through the points (a soft, hand-drawn outline)."""
    out = []
    m = len(points)
    for i in range(m):
        p0, p1, p2, p3 = (points[(i + j - 1) % m] for j in range(4))
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2
                                    + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3) for c in (0, 1)))
    return out


def shape(d, pts, grow, fill):
    pts = [P(*p) for p in pts]
    d.polygon(pts, fill=fill)
    if grow:
        d.line(pts + pts[:1], fill=fill, width=int(2 * grow * SS), joint='curve')


def capsule(d, a, b, r, fill):
    d.line([P(*a), P(*b)], fill=fill, width=int(2 * r * SS))
    for x, y in (a, b):
        cx, cy = P(x, y)
        d.ellipse([cx - r * SS, cy - r * SS, cx + r * SS, cy + r * SS], fill=fill)


def part(draw_fn):
    """Ink silhouette (grown by the outline), then skin, then a warm shade on the left edge."""
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer), OUTLINE, INK)
    skin = Image.new('RGBA', im.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(skin), 0, SKIN)
    mask = skin.split()[3]
    shifted = Image.new('L', mask.size, 0)
    shifted.paste(mask, (int(6 * SS), int(-2 * SS)))
    crescent = Image.composite(mask, Image.new('L', mask.size, 0), shifted.point(lambda v: 255 - v))
    crescent = crescent.filter(ImageFilter.GaussianBlur(SS * 1.2))
    shade = Image.new('RGBA', im.size, SHADE)
    shade.putalpha(Image.composite(crescent, Image.new('L', mask.size, 0), mask))
    layer.alpha_composite(skin)
    layer.alpha_composite(shade)
    im.alpha_composite(layer)


# Fingers (pinky → index, slightly fanned, plump), thumb out to the left, then the palm over
# their bases, then his own forearm over the top of the palm (no seam at the wrist).
FINGERS = [  # base (x, y), tip (x, y), radius
    ((63, 140), (69, 172), 7.6),   # pinky
    ((52, 144), (55, 185), 8.2),   # ring
    ((40, 145), (39, 189), 8.4),   # middle
    ((28, 142), (22, 182), 8.0),   # index
]
for base, tip, r in FINGERS:
    part(lambda d, g, c, base=base, tip=tip, r=r: capsule(d, base, tip, r + g, c))
part(lambda d, g, c: capsule(d, (18, 116), (-6, 140), 8.2 + g, c))         # thumb
PALM = spline([(14, 88), (9, 112), (13, 136), (26, 152), (44, 156), (62, 151), (74, 136), (77, 112), (70, 88)])
part(lambda d, g, c: shape(d, PALM, g, c))
d = ImageDraw.Draw(im)
for a, b in [((26, 118), (40, 128)), ((34, 139), (56, 138))]:          # palm lines
    d.line([P(*a), P(*b)], fill=(206, 132, 100, 190), width=int(1.5 * SS))

# His forearm (original art) over the palm's top edge, faded out just above the wrist line.
arm = Image.open(f'{OUT}/{ARM["file"]}').convert('RGBA')
fade = Image.new('L', arm.size, 0)
fd = ImageDraw.Draw(fade)
for y in range(arm.height):
    v = 255 if y < WRIST_Y - 6 else max(0, int(255 * (1 - (y - (WRIST_Y - 6)) / 10)))
    fd.line([(0, y), (arm.width, y)], fill=v)
arm.putalpha(ImageChops.multiply(arm.split()[3], fade))
im.alpha_composite(arm.resize((arm.width * SS, arm.height * SS), Image.LANCZOS), (PAD_L * SS, 0))

out = im.resize((W, H), Image.LANCZOS)
out.save(f'{OUT}/forearm_wave.png', optimize=True)
MANIFEST['layers']['forearm_wave'] = {
    'file': 'forearm_wave.png',
    'x': ARM['x'] - PAD_L,
    'y': ARM['y'],
    'w': W,
    'h': H,
}
json.dump(MANIFEST, open(MANIFEST_PATH, 'w'), indent=1)
print(f'forearm_wave.png {W}x{H} at ({ARM["x"] - PAD_L}, {ARM["y"]})')
