"""Cut the portfolio guide character PNG into rig layers for animatic.

Source: public/images/ui-guide-character-click-here.png (1036x647, bubble baked in).
Output: <out>/*.png in CHARACTER space (origin OX,OY of the source), plus layers.json with
positions, so animatic's import_character_layers can place them.

Usage: python cut.py <source.png> <out-dir>
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

OX, OY, W, H = 636, 90, 400, 560  # character space window in source pixels

src = np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)
SH, SW = src.shape[:2]

# --- keep only the character component (drops the bubble and a stray streak) -----------------
al = (src[..., 3] > 8).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(al, 8)
char_id = max(range(1, n), key=lambda i: stats[i][4] if stats[i][0] > 600 else -1)
keep = cv2.dilate((lab == char_id).astype(np.uint8), np.ones((5, 5), np.uint8))
img = src.copy()
img[..., 3] *= keep

rgb = img[..., :3]
alpha = img[..., 3]
mx, mn = rgb.max(-1), rgb.min(-1)
val = rgb.mean(-1)
sat = mx - mn
YY, XX = np.mgrid[0:SH, 0:SW]


def poly(points):
    m = np.zeros((SH, SW), np.uint8)
    cv2.fillPoly(m, [np.array(points, np.int32)], 1)
    return m.astype(bool)


def ellipse(cx, cy, rx, ry):
    return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1


def feather(mask, r=1.0):
    """Soft 0..1 edge so layer seams are antialiased."""
    f = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), r)
    return np.clip(f, 0, 1)


def inpaint(rgba, region, radius=6):
    """Fill `region` (bool) from its surroundings, colour and alpha."""
    m = region.astype(np.uint8) * 255
    out = rgba.copy()
    # premultiply so transparent neighbours do not bleed odd colours
    a = rgba[..., 3:4] / 255.0
    pm = np.clip(rgba[..., :3] * a, 0, 255).astype(np.uint8)
    pm_f = cv2.inpaint(pm, m, radius, cv2.INPAINT_TELEA).astype(np.float32)
    a_f = cv2.inpaint(rgba[..., 3].astype(np.uint8), m, radius, cv2.INPAINT_TELEA).astype(np.float32)
    an = np.maximum(a_f[..., None] / 255.0, 1e-3)
    col = np.clip(pm_f / an, 0, 255)
    out[..., :3][region] = col[region]
    out[..., 3][region] = a_f[region]
    return out


def fill_flat(rgba, region, color):
    out = rgba.copy()
    out[..., :3][region] = color
    return out


def layer_from(rgba, mask_soft, name):
    """Crop rgba * mask to its bbox (in character space) and save."""
    a = rgba[..., 3] * mask_soft
    ys, xs = np.where(a > 1)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    x0, y0 = max(x0 - 1, 0), max(y0 - 1, 0)
    x1, y1 = min(x1 + 1, SW), min(y1 + 1, SH)
    out = np.dstack([rgba[y0:y1, x0:x1, :3], a[y0:y1, x0:x1]]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(os.path.join(OUT, f'{name}.png'), optimize=True)
    return {'file': f'{name}.png', 'x': int(x0 - OX), 'y': int(y0 - OY), 'w': int(x1 - x0), 'h': int(y1 - y0)}


inside = alpha > 8
shirt_gray = (sat < 28) & (val > 30) & (val < 175)
outline = val < 45
skin = (rgb[..., 0] > 200) & (rgb[..., 1] > 150) & (rgb[..., 2] > 110) & (sat > 25)

# --- regions -------------------------------------------------------------------------------
# Head: everything above the jaw line (hair, ears, face, glasses).
HEAD_POLY = [(700, 88), (1036, 88), (1036, 283), (1006, 291), (992, 297), (982, 304), (978, 320), (974, 334),
             (970, 348), (963, 357), (952, 365), (938, 371), (922, 375), (908, 382), (894, 389), (880, 394),
             (864, 399), (846, 400), (828, 394), (816, 386), (806, 378), (796, 369), (788, 356), (783, 340),
             (775, 330), (752, 322), (735, 300), (718, 250), (700, 200)]
head_m = poly(HEAD_POLY) & inside

# Forearm + hand: polygon, then drop shirt-gray pixels so the cut follows the arm outline.
ARM_POLY = [(703, 428), (771, 428), (776, 512), (792, 540), (792, 604), (772, 606), (770, 637),
            (733, 637), (732, 606), (686, 604), (686, 540), (702, 512)]
body_side = (XX >= 758) & (YY < 548)  # only there does the arm border the shirt
arm_m = poly(ARM_POLY) & inside & ~(shirt_gray & body_side)
arm_m = cv2.morphologyEx(arm_m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
n, lab, stats, _ = cv2.connectedComponentsWithStats(arm_m.astype(np.uint8), 8)
arm_m = lab == lab[490, 740]
arm_m = cv2.morphologyEx(arm_m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool)
arm_m &= ~((YY >= 633) & (alpha < 200))  # floor glow under the fingertip

# Sleeve (drawn over the forearm's top end so the joint is hidden).
SLEEVE_POLY = [(686, 372), (724, 352), (752, 362), (772, 392), (782, 428), (776, 446), (760, 440),
               (738, 434), (712, 436), (700, 448), (686, 446)]
sleeve_m = poly(SLEEVE_POLY) & inside & ~head_m

# Facial features (all in source pixels).
EYE_R = (833, 281, 31, 20)   # character's right eye = viewer's left
EYE_L = (916, 305, 25, 18)   # character's left eye = viewer's right
IRIS_R = (829, 283, 15.5, 16.5)
IRIS_L = (911.5, 306, 15, 15.5)
EYE_R_POLY = [(798, 276), (806, 264), (822, 257), (843, 256), (858, 262), (865, 274), (865, 290), (858, 300),
              (840, 304), (818, 303), (804, 296), (798, 286)]
EYE_L_POLY = [(893, 300), (900, 292), (915, 289), (930, 290), (940, 296), (943, 306), (940, 316), (930, 322),
              (912, 324), (898, 320), (893, 310)]
eye_r_m = poly(EYE_R_POLY) & head_m
eye_l_m = poly(EYE_L_POLY) & head_m
iris_r_m = ellipse(*IRIS_R) & eye_r_m
iris_l_m = ellipse(*IRIS_L) & eye_l_m

def brow_mask(box, seed):
    x0, y0, x1, y1 = box
    m = np.zeros((SH, SW), bool)
    m[y0:y1, x0:x1] = True
    m &= val < 90
    n, lab, *_ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    return cv2.dilate((lab == lab[seed[1], seed[0]]).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)

brow_r_m = brow_mask((810, 226, 866, 249), (838, 233))
brow_l_m = brow_mask((906, 258, 946, 273), (925, 265))

MOUTH_POLY = [(816, 321), (834, 328), (868, 338), (893, 348), (884, 362), (862, 375), (840, 379),
              (824, 372), (816, 356), (813, 334)]
mouth_m = poly(MOUTH_POLY)

# Hair: brown / dark pixels in the upper head, above the brows and outside the face.
hair_zone = poly([(700, 88), (1036, 88), (1036, 282), (990, 296), (968, 322), (955, 300), (945, 270),
                  (905, 248), (868, 222), (835, 212), (800, 222), (780, 250), (760, 262), (735, 300),
                  (718, 250), (700, 200)])
hair_m = hair_zone & head_m & ~skin
hair_m = cv2.morphologyEx(hair_m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool)
hair_m &= ~cv2.dilate((brow_r_m | brow_l_m).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)

# --- build layers --------------------------------------------------------------------------
layers = {}
SKIN = np.array([252, 229, 204], np.float32)
WHITE = np.array([250, 250, 250], np.float32)

# Torso: original minus head/arm/sleeve, with a filled band under them so motion shows no holes.
removed = head_m | arm_m | sleeve_m
torso = img.copy()
torso[..., 3][removed] = 0
# forearm outline fragments: clear around the arm wherever it is not shirt
arm_halo = cv2.dilate(arm_m.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~shirt_gray
torso[..., 3][arm_halo] = 0
sleeve_halo = cv2.dilate(sleeve_m.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~shirt_gray & (XX < 745)
torso[..., 3][sleeve_halo] = 0
band_head = head_m & ~cv2.erode(head_m.astype(np.uint8), np.ones((29, 29), np.uint8)).astype(bool) & (YY > 300)
band_arm = (arm_m | sleeve_m) & ~cv2.erode((arm_m | sleeve_m).astype(np.uint8), np.ones((17, 17), np.uint8)).astype(bool)
torso = inpaint(torso, band_head | band_arm, 7)
# no floor shadow under the finger (it would stay behind when the arm moves)
torso[..., 3][(YY > 618) & (XX < 800)] = 0
# outer-left part under the sleeve: transparent, not smeared outline
torso[..., 3][sleeve_m & (XX < 712)] = 0
torso_soft = np.ones((SH, SW), np.float32)
layers['torso'] = layer_from(torso, torso_soft, 'torso')

layers['sleeve'] = layer_from(img, feather(sleeve_m, 0.6), 'sleeve')
layers['forearm'] = layer_from(img, feather(arm_m, 0.6), 'forearm')

# Head base: features removed and filled, hair area filled with hair colour.
head = img.copy()
for m, r in ((mouth_m, 5), (brow_r_m, 4), (brow_l_m, 4)):
    head = inpaint(head, cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & head_m, r)
for em in (eye_r_m, eye_l_m):
    # Closed-eye skin under the eye layer (shown while blinking); soft edge into the original.
    fill = cv2.dilate(em.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    head = fill_flat(head, fill, SKIN)
    head[..., :3] = np.where(fill[..., None], cv2.GaussianBlur(head[..., :3], (0, 0), 1.2), head[..., :3])
layers['head'] = layer_from(head, feather(head_m, 0.6), 'head')

layers['hair'] = layer_from(img, feather(hair_m, 0.7), 'hair')

# Eyes: sclera layer (iris filled white) + iris layer on top.
for side, em, im_ in (('r', eye_r_m, iris_r_m), ('l', eye_l_m, iris_l_m)):
    eye = inpaint(img, cv2.dilate(im_.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & em, 4)
    layers[f'eye_{side}'] = layer_from(eye, feather(em, 0.7), f'eye_{side}')
    layers[f'pupil_{side}'] = layer_from(img, feather(im_, 0.6), f'pupil_{side}')

layers['brow_r'] = layer_from(img, feather(brow_r_m, 0.5), 'brow_r')
layers['brow_l'] = layer_from(img, feather(brow_l_m, 0.5), 'brow_l')

# Mouth: the original open smile, plus derived shapes for talking / expressions.
mouth_soft = feather(mouth_m, 0.8)
base = layer_from(img, mouth_soft, 'mouth_smile')
layers['mouth_smile'] = base
mouth_png = Image.open(os.path.join(OUT, 'mouth_smile.png'))
cx = base['x'] + base['w'] / 2
cy = base['y'] + base['h'] * 0.35  # scale around the upper lip so the mouth opens downward

def variant(name, sx, sy):
    w, h = max(2, round(base['w'] * sx)), max(2, round(base['h'] * sy))
    mouth_png.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, f'{name}.png'), optimize=True)
    layers[name] = {'file': f'{name}.png', 'x': round(cx - w / 2), 'y': round(cy - base['h'] * 0.35 * sy), 'w': w, 'h': h}

variant('mouth_open', 1.06, 1.28)   # excited laugh
variant('mouth_AI', 1.0, 0.82)
variant('mouth_E', 1.04, 0.55)
variant('mouth_O', 0.58, 0.95)
variant('mouth_U', 0.5, 0.62)

json.dump({'origin': [OX, OY], 'size': [W, H], 'layers': layers}, open(os.path.join(OUT, 'layers.json'), 'w'), indent=1)
print(f'cut: {len(layers)} layers -> {OUT}')
