"""Dark-theme cleanup of the cut layers.

Fades the source art's grey 'wall' shading (drawn for a white page) out of the torso, head and
hair layers: low-saturation light-grey pixels become transparent; the dark shirt, outlines, skin
and hair stay. Then drops small detached specks from the torso.

Usage: python cleanup_layers.py <raw-dir> <out-dir>   (reads <raw>/<name>.png, writes <out>/<name>.png)
"""
import json
import sys
import cv2
import numpy as np
from PIL import Image

RAW, D = sys.argv[1], sys.argv[2]
POS = json.load(open(f'{RAW}/layers.json'))['layers']


def offset(name):
    return POS[name]['x'], POS[name]['y']

def fade(name, offset, region=None, lo=88, hi=118):
    im = np.asarray(Image.open(f'{RAW}/{name}.png').convert('RGBA')).astype(np.float32)
    r, g, b, a = im[..., 0], im[..., 1], im[..., 2], im[..., 3]
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    sat = np.max(im[..., :3], -1) - np.min(im[..., :3], -1)
    warm = (r - b) > 28                      # skin, hair, lips: keep
    keep = np.clip((hi - lum) / (hi - lo), 0, 1)
    k = np.where(warm | (sat > 60), 1.0, keep)
    if region is not None:                   # only touch pixels inside region (window coords)
        H, W = a.shape
        yy, xx = np.mgrid[0:H, 0:W]
        k = np.where(region(xx + offset[0], yy + offset[1]), k, 1.0)
    im[..., 3] = a * k
    Image.fromarray(im.clip(0, 255).astype(np.uint8)).save(f'{D}/{name}.png')

# Torso: everything grey goes (the shirt itself is darker than lo).
fade('torso', offset('torso'))


def drop_specks(name, max_area=400):
    """Remove small pieces detached from the main shape (cut-out leftovers)."""
    im = np.asarray(Image.open(f'{D}/{name}.png').convert('RGBA')).copy()
    solid = (im[..., 3] > 20).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    small = np.isin(lab, [i for i in range(1, n) if stats[i, 4] < max_area]).astype(np.uint8)
    small = cv2.dilate(small, np.ones((5, 5), np.uint8)) & ~cv2.dilate((lab > 0).astype(np.uint8) - small, np.ones((3, 3), np.uint8)) | small
    im[..., 3][small.astype(bool)] = 0
    Image.fromarray(im).save(f'{D}/{name}.png')


drop_specks('torso')
# Head: only the frame bar / wall strip right of the face (glasses glare must stay).
fade('head', offset('head'), region=lambda x, y: (x >= 318) & ~((y > 150) & (y < 300) & (x < 330)))
# Hair: the frame bar poking out top-right.
fade('hair', offset('hair'), region=lambda x, y: (x >= 330) & (y < 90))
