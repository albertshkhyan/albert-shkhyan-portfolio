#!/usr/bin/env python3
"""Restyle the cut layers from the airbrushed source look to a flat, hand-inked one.

    restyle.py <layers_dir>            rewrites every layer PNG listed in layers.json, in place

Per layer, deterministic (fixed seeds, no time or randomness):
1. Hard edges: the soft grey haze around the source art becomes either opaque or gone
   (alpha smoothstep 0.35..0.65, so a 1 px anti-aliased edge survives).
2. Flat colour: edge-preserving smoothing, then k-means in Lab over the opaque pixels, so each
   material keeps a base tone and one or two shadow tones instead of airbrushed gradients.
   Small speckles in the label map are removed with a mode filter.
3. Ink: the darkest cluster is the line art. It is recoloured to one ink colour (dark slate, as
   the page's headings) and thickened by 0-1 px where a low-frequency noise field says so, which
   gives the line the uneven weight of a brush pen. No new outlines are drawn, so cut edges that
   are hidden under other layers stay without lines.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

INK = np.array([0x1E, 0x24, 0x33], np.float32)  # RGB, close to the page's heading colour
# Colour clusters per layer (line art included). Small parts keep more of their detail.
K = {
    'torso': 3, 'sleeve': 3, 'forearm': 2, 'forearm_wave': 2,
    'head': 6, 'hair': 4,
    'eye_r': 5, 'eye_l': 5, 'pupil_r': 5, 'pupil_l': 5,
    'brow_r': 2, 'brow_l': 2,
}
K_MOUTH = 5
SCALE = 2
INK_L = 24  # OpenCV Lab L* (0-255): the source line art sits at 0-12, hair shadow at 17+, the shirt at 24+
DETAIL_CONTRAST = 28  # black-hat L* difference that marks a thin detail stroke
MIN_PATCH = 30  # px at layer size: smaller tone patches (airbrush blotches, blush dots) are merged
DETAIL_INK = 0.6  # detail strokes: this much ink over the flat colour
# Layers too small to thicken lines on without closing up details.
NO_THICKEN = {'eye_r', 'eye_l', 'pupil_r', 'pupil_l', 'brow_r', 'brow_l'}


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def noise_field(h, w, seed, cell=18):
    """Smooth value noise in [0, 1], deterministic per layer."""
    rng = np.random.default_rng(seed)
    gh, gw = h // cell + 2, w // cell + 2
    grid = rng.random((gh, gw), dtype=np.float32)
    return cv2.resize(grid, (gw * cell, gh * cell), interpolation=cv2.INTER_CUBIC)[:h, :w].clip(0, 1)


def drop_small_patches(labels, fill, k, min_area):
    """Merge flat-colour patches smaller than min_area into the patch around them."""
    keep = fill.copy()
    for i in range(k):
        n, cc, stats, _ = cv2.connectedComponentsWithStats(((labels == i) & fill).astype(np.uint8), connectivity=8)
        small = np.nonzero(stats[1:, cv2.CC_STAT_AREA] < min_area)[0] + 1
        if len(small):
            keep &= ~np.isin(cc, small)
    if keep.all() or not keep.any():
        return labels
    out = nearest_fill(labels, keep)
    return np.where(fill, out, labels)


def nearest_fill(labels, fill):
    """Give every non-fill pixel the label of the nearest fill pixel."""
    _, idx = cv2.distanceTransformWithLabels((~fill).astype(np.uint8), cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(fill)
    lut = np.zeros(idx.max() + 1, np.int32)
    lut[idx[ys, xs]] = labels[ys, xs]
    return lut[idx]


def mode_filter(labels, mask, k, size=5):
    """Replace each label with the most common label in a round window (removes speckles and
    rounds the borders between flat colours)."""
    votes = np.zeros((k,) + labels.shape, np.float32)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size)).astype(np.float32)
    for i in range(k):
        votes[i] = cv2.filter2D(((labels == i) & mask).astype(np.float32), -1, kernel)
    out = votes.argmax(0)
    return np.where(mask, out, labels)


def restyle(path: Path, name: str, seed: int):
    bgra = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if bgra is None or bgra.shape[2] != 4:
        raise SystemExit(f'{path}: expected an RGBA PNG')
    h0, w0 = bgra.shape[:2]
    # Work at 2x and scale back with area averaging: flat regions keep anti-aliased borders.
    big = cv2.resize(bgra, (w0 * SCALE, h0 * SCALE), interpolation=cv2.INTER_CUBIC)
    bgr = big[:, :, :3]
    a = cv2.GaussianBlur(big[:, :, 3].astype(np.float32) / 255, (0, 0), 1.2)
    h, w = a.shape

    # 1. hard edges (the blur above rounds the contour before it is cut)
    a2 = smoothstep(0.42, 0.58, a)
    solid = a2 > 0.5

    small = name.startswith('mouth_') or name in NO_THICKEN
    smooth = cv2.bilateralFilter(bgr, 9, 30, 7)
    lab = cv2.cvtColor(smooth, cv2.COLOR_BGR2LAB).astype(np.float32)

    # 3a. ink first: very dark pixels are line art, kept apart from the colour clustering so
    #     dark shading (the grey shirt) is not mistaken for lines.
    ink = solid & (lab[:, :, 0] < INK_L)
    ink = cv2.morphologyEx(ink.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)

    # 3a'. detail lines: thin strokes clearly darker than their surroundings (finger creases,
    #      nose, hair strands). Black-hat = closing - image: high on thin dark lines only.
    L = lab[:, :, 0]
    blackhat = cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    detail = solid & ~ink & (blackhat > DETAIL_CONTRAST)
    detail = cv2.morphologyEx(detail.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)

    # 2. flat colour on the rest
    k = K_MOUTH if name.startswith('mouth_') else K.get(name, 4)
    fill = solid & ~ink & ~detail
    px = lab[fill]
    rgb = cv2.cvtColor(smooth, cv2.COLOR_BGR2RGB).astype(np.float32)
    if len(px) >= k * 8:
        cv2.setRNGSeed(seed)
        crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.2)
        _, ids, centers = cv2.kmeans(px, k, None, crit, 4, cv2.KMEANS_PP_CENTERS)
        labels = np.full((h, w), -1, np.int32)
        labels[fill] = ids.ravel()
        labels = mode_filter(labels, fill, k, 5 if small else 11)
        if not small:
            labels = drop_small_patches(labels, fill, k, MIN_PATCH * SCALE * SCALE)
        pal = cv2.cvtColor(centers.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_LAB2RGB).reshape(-1, 3)
        rgb[fill] = pal[labels[fill]].astype(np.float32)
        # line pixels take the flat colour of the nearest fill (what shows where ink is thin)
        labels = nearest_fill(labels, fill)
        rgb[solid & ~fill] = pal[labels[solid & ~fill]].astype(np.float32)
    # detail lines: ink blended over the flat colour, so they read lighter than the outline
    rgb[detail] = rgb[detail] * (1 - DETAIL_INK) + INK * DETAIL_INK
    # 3b. ink weight: grow the line by up to 2 px (at 2x) where a smooth noise field says so
    if not small:
        grown = cv2.dilate(ink.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))).astype(bool)
        n = noise_field(h, w, seed + 7, cell=40)
        ink = ink | (grown & solid & (n > 0.5))
    ink = cv2.medianBlur(ink.astype(np.uint8) * 255, 5) > 127
    rgb[ink & solid] = INK

    out = np.dstack([rgb[:, :, ::-1], a2 * 255]).clip(0, 255).astype(np.float32)
    out[:, :, :3] *= a2[:, :, None]  # premultiply so the downscale does not bleed dark fringes
    out = cv2.resize(out, (w0, h0), interpolation=cv2.INTER_AREA)
    alpha = out[:, :, 3:4] / 255
    out[:, :, :3] = np.where(alpha > 0, out[:, :, :3] / np.maximum(alpha, 1e-6), 0)
    out = out.round().clip(0, 255).astype(np.uint8)
    out[out[:, :, 3] == 0] = 0
    cv2.imwrite(str(path), out)


def main():
    layers_dir = Path(sys.argv[1])
    manifest = json.loads((layers_dir / 'layers.json').read_text())['layers']
    for i, (name, info) in enumerate(sorted(manifest.items())):
        restyle(layers_dir / info['file'], name, 1000 + i)


if __name__ == '__main__':
    main()
