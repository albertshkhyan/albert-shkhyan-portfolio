"""Pixel-compare images in two folders; prints one line per difference (nothing when they match).

Usage: python compare_images.py <dir-a> <dir-b> [--tolerance N] [relative/file ...]
Without file names, compares every .png/.webp/.json in <dir-a> (and reports files missing in <dir-b>).
JSON files are compared as data. Needs Pillow + numpy (the pipeline .venv).
"""
import json
import os
import sys

import numpy as np
from PIL import Image

args = sys.argv[1:]
tol = 0
if '--tolerance' in args:
    i = args.index('--tolerance')
    tol = int(args[i + 1])
    del args[i:i + 2]
a_dir, b_dir, *files = args
if not files:
    files = sorted(f for f in os.listdir(a_dir) if f.endswith(('.png', '.webp', '.json')))

for f in files:
    a, b = os.path.join(a_dir, f), os.path.join(b_dir, f)
    if not os.path.exists(b):
        print(f'missing: {f}')
        continue
    if f.endswith('.json'):
        if json.load(open(a)) != json.load(open(b)):
            print(f'differs: {f}')
        continue
    x = np.asarray(Image.open(a).convert('RGBA')).astype(int)
    y = np.asarray(Image.open(b).convert('RGBA')).astype(int)
    if x.shape != y.shape:
        print(f'size differs: {f} {x.shape[1]}x{x.shape[0]} vs {y.shape[1]}x{y.shape[0]}')
        continue
    d = np.abs(x - y)
    if d.max() > tol:
        print(f'pixels differ: {f} (max {d.max()}, {(d.max(-1) > tol).sum()} px)')
