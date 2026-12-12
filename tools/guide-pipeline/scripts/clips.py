"""Authoring for the guide character's custom clips (sent to animatic create_animation_clip).

Conventions: rotation in degrees (+ = clockwise on screen), x/y in parent units (character space,
400x560). Gestures are additive (offsets on top of Idle/Breathing) so the character never freezes.
Expressions only key mouth + brows; eye squash is reserved for Blink / wink.
"""
import json, sys


def k(*pairs, ease='sineInOut'):
    out = []
    for p in pairs:
        t, v = p[0], p[1]
        e = p[2] if len(p) > 2 else ease
        out.append({'t': t, 'v': v, 'ease': e})
    return out


def att(*pairs):
    return {'attachment': [{'t': t, 'attachment': a} for t, a in pairs]}


clips = []

# --- expressions (state-level, mouth + brows only) ------------------------------------------
def expr(name, mouth, brow_r, brow_l):
    clips.append({'name': f'Expr_{name}', 'duration': 0, 'loop': True, 'additive': False,
                  'bones': {'brow_r': {'y': k((0, brow_r))}, 'brow_l': {'y': k((0, brow_l))}},
                  'slots': {'mouth': att((0, mouth))}})

expr('happy', 'smile', 0, 0)       # closed smile (resting face)
expr('curious', 'smile', -3, 1)
expr('excited', 'open', -6, -6)
expr('surprised', 'O', -8, -8)
expr('joy', 'open', -7, -7)
expr('calm', 'rest', 0, 0)
expr('beaming', 'grin', -2, -2)   # the original open grin, for greetings / goodbyes

# --- AimFab: additive overlay, arm + gaze toward the nav button ------------------------------
# Template angle; the web runtime rescales the arm keys to the measured button direction.
clips.append({'name': 'AimFab', 'duration': 1, 'loop': True, 'additive': True, 'bones': {
    'upper_arm_r': {'rotation': k((0, -10), (1, -10))},
    'forearm_r': {'rotation': k((0, -4), (1, -4))},
    'head': {'rotation': k((0, 4), (1, 4))},
    'pupil_r': {'x': k((0, 3), (1, 3)), 'y': k((0, 2.5), (1, 2.5))},
    'pupil_l': {'x': k((0, 3), (1, 3)), 'y': k((0, 2.5), (1, 2.5))},
}})

# --- Emerge: rises out of the broken screen with overshoot and overlapping action ----------
clips.append({'name': 'Emerge', 'duration': 1.5, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 430), (0.8, -16), (1.05, 5), (1.3, -2), (1.5, 0))},
    'torso': {'rotation': k((0, -5), (0.7, 2.5), (1.1, -0.8), (1.5, 0)),
              'scaleY': k((0, 1.04), (0.72, 1.03), (0.95, 0.97), (1.2, 1.0))},
    'head': {'rotation': k((0, -10), (0.55, 6), (0.95, -3), (1.3, 1), (1.5, 0))},
    'upper_arm_r': {'rotation': k((0, 14), (0.7, -7), (1.1, 2.5), (1.5, 0))},
    'forearm_r': {'rotation': k((0, 10), (0.78, -9), (1.18, 2.5), (1.5, 0))},
    'pupil_r': {'y': k((0, -3), (0.8, -2), (1.3, 0))},
    'pupil_l': {'y': k((0, -3), (0.8, -2), (1.3, 0))},
}, 'events': [{'t': 0.72, 'name': 'emerged'}]})

# --- Tap: double jab toward the button --------------------------------------------------------
clips.append({'name': 'Tap', 'duration': 1.25, 'loop': False, 'additive': True, 'bones': {
    'upper_arm_r': {'rotation': k((0, 0, 'easeOut'), (0.16, -3), (0.34, 0, 'easeOut'), (0.52, -3), (0.72, 0), (1.25, 0))},
    'forearm_r': {'y': k((0, 0, 'easeOut'), (0.16, 6), (0.34, 0, 'easeOut'), (0.52, 6), (0.72, 0), (1.25, 0)),
                  'rotation': k((0, 0), (0.18, -3), (0.36, 0.5), (0.54, -3), (0.76, 0), (1.25, 0))},
    'head': {'rotation': k((0, 0), (0.2, 3), (0.48, -1), (0.74, 2.5), (1.1, 0))},
    'root': {'y': k((0, 0), (0.18, 2), (0.36, 0), (0.54, 2), (0.76, 0))},
}})

# --- Playful: head bob + wink, used when the visitor ignores him for a while -------------------
clips.append({'name': 'Playful', 'duration': 1.7, 'loop': False, 'additive': True, 'bones': {
    'head': {'rotation': k((0, 0), (0.3, -7), (0.65, 6), (1.0, -3), (1.35, 1), (1.7, 0))},
    'root': {'y': k((0, 0, 'easeOut'), (0.25, -6, 'easeIn'), (0.5, 0, 'easeOut'), (0.75, -4, 'easeIn'), (1.0, 0))},
    'torso': {'rotation': k((0, 0), (0.3, -1.5), (0.65, 1.5), (1.0, 0))},
    'eye_r': {'scaleY': k((0, 1), (0.88, 1, 'easeIn'), (0.98, 0.12), (1.22, 0.12, 'easeOut'), (1.34, 1))},
    'pupil_r': {'x': k((0, 0), (0.3, -2), (0.65, 2), (1.0, 0))},
    'pupil_l': {'x': k((0, 0), (0.3, -2), (0.65, 2), (1.0, 0))},
}})

# --- Excited (hover): bouncy loop ---------------------------------------------------------------
clips.append({'name': 'Hyped', 'duration': 0.9, 'loop': True, 'additive': True, 'bones': {
    'root': {'y': k((0, 0, 'easeOut'), (0.18, -11, 'easeIn'), (0.42, 0, 'easeOut'), (0.6, -6, 'easeIn'), (0.78, 0), (0.9, 0))},
    'torso': {'scaleY': k((0, 0.97), (0.12, 1.03), (0.42, 0.97), (0.55, 1.02), (0.78, 0.98), (0.9, 0.97)),
              'rotation': k((0, 0), (0.22, -1.5), (0.6, 1.5), (0.9, 0))},
    'head': {'rotation': k((0, 0), (0.22, 4), (0.45, -3), (0.68, 3), (0.9, 0))},
    'upper_arm_r': {'rotation': k((0, 0), (0.22, -3), (0.45, 1), (0.68, -3), (0.9, 0))},
}})

# --- Celebrate (click): anticipation, big hop, arm pump ------------------------------------------
clips.append({'name': 'Celebrate', 'duration': 1.45, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 0), (0.15, 9, 'easeOut'), (0.4, -28, 'easeIn'), (0.68, 0, 'easeOut'), (0.84, -10, 'easeIn'), (1.02, 0), (1.45, 0))},
    'torso': {'rotation': k((0, 0), (0.4, -4), (0.84, 3), (1.25, 0)),
              'scaleY': k((0, 1), (0.15, 0.94), (0.4, 1.05), (0.68, 0.95), (0.84, 1.02), (1.02, 0.98), (1.2, 1))},
    'head': {'rotation': k((0, 0), (0.15, -3), (0.45, -9), (0.84, 6), (1.25, 0))},
    'upper_arm_r': {'rotation': k((0, 0), (0.15, 5, 'backOut'), (0.45, -12), (0.84, -5), (1.3, 0))},
    'forearm_r': {'rotation': k((0, 0, 'backOut'), (0.45, -12), (0.84, -5), (1.3, 0))},
    'pupil_r': {'y': k((0, 0), (0.4, -3), (1.1, 0))},
    'pupil_l': {'y': k((0, 0), (0.4, -3), (1.1, 0))},
}, 'events': [{'t': 0.4, 'name': 'confetti'}]})

# --- Leave: small hop, then dives back through the screen -----------------------------------
clips.append({'name': 'Leave', 'duration': 1.05, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 0, 'easeOut'), (0.2, -12, 'easeIn'), (0.75, 190, 'linear'), (1.05, 470))},
    'head': {'rotation': k((0, 0), (0.2, 4), (0.65, -6), (1.05, -8))},
    'torso': {'rotation': k((0, 0), (0.2, -2), (1.05, 3))},
    'upper_arm_r': {'rotation': k((0, 0), (0.25, -6), (1.05, 10))},
}})

# --- Peek (return visits): rises halfway into the hole, glances around, settles on the button --
clips.append({'name': 'Peek', 'duration': 2.6, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 430, 'easeOut'), (0.75, 150), (0.95, 166), (1.15, 160), (2.6, 160))},
    'torso': {'rotation': k((0, -3), (0.8, 1), (1.2, 0), (2.6, 0))},
    'head': {'rotation': k((0, -6), (0.7, 3), (1.0, 0), (1.25, -5), (1.6, -5), (1.95, 5), (2.6, 5))},
    'pupil_r': {'x': k((0, 0), (1.0, 0), (1.25, -3.5), (1.6, -3.5), (1.95, 3.5), (2.6, 3.5)),
                'y': k((0, -2), (0.9, 0), (1.6, 0), (1.95, 2), (2.6, 2))},
    'pupil_l': {'x': k((0, 0), (1.0, 0), (1.25, -3.5), (1.6, -3.5), (1.95, 3.5), (2.6, 3.5)),
                'y': k((0, -2), (0.9, 0), (1.6, 0), (1.95, 2), (2.6, 2))},
}})

# --- Duck: quick hop, then back down the hole (ends the peek) --------------------------------
clips.append({'name': 'Duck', 'duration': 0.95, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 160, 'easeOut'), (0.16, 140, 'easeIn'), (0.95, 470))},
    'head': {'rotation': k((0, 5), (0.16, 2), (0.95, -5))},
    'pupil_r': {'x': k((0, 3.5), (0.3, 0))},
    'pupil_l': {'x': k((0, 3.5), (0.3, 0))},
}})

# --- Settle / Rise: calm mode (sinks until only hair and eyes peek over the edge) -------------
# The stage shows him above y=450 and anywhere inside the hole (which reaches the stage bottom);
# +300 drops him into the hole so his hair, eyes and glasses peek up from inside (he stays
# visible: calm mode is where he lives between interactions).
CALM_Y = 300
clips.append({'name': 'Settle', 'duration': 1.6, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 0), (0.25, -8), (1.6, CALM_Y))},
    'head': {'rotation': k((0, 0), (0.5, 2), (1.6, -4))},
    'brow_r': {'y': k((0, 0), (1.6, 2))},
    'brow_l': {'y': k((0, 0), (1.6, 2))},
}})

clips.append({'name': 'Rise', 'duration': 1.05, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, CALM_Y), (0.75, -12), (1.05, 0))},
    'head': {'rotation': k((0, -4), (0.6, 3), (1.05, 0))},
    'brow_r': {'y': k((0, 2), (0.35, -5), (1.05, 0))},
    'brow_l': {'y': k((0, 2), (0.35, -5), (1.05, 0))},
}})

# --- Calm-mode life (all start and end at the calm pose, so the held clip never snaps) --------
# Settle ends at head -4, brows +2: every clip below returns there.
C = CALM_Y

# Arrive: a later page load in the same tab: up from the hole straight into the calm pose.
clips.append({'name': 'Arrive', 'duration': 1.4, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 430, 'easeOut'), (0.8, C - 24), (1.1, C + 6), (1.4, C))},
    'head': {'rotation': k((0, -6), (0.8, 3), (1.4, -4))},
    'brow_r': {'y': k((0, 0), (0.6, -3), (1.4, 2))},
    'brow_l': {'y': k((0, 0), (0.6, -3), (1.4, 2))},
}})

# RestLook: lifts a little and glances around the page, then sinks back.
clips.append({'name': 'RestLook', 'duration': 3.4, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, C), (0.5, C - 34), (2.8, C - 34), (3.4, C))},
    'head': {'rotation': k((0, -4), (0.6, -10), (1.4, -10), (1.9, 8), (2.6, 8), (3.4, -4))},
    'pupil_r': {'x': k((0, 0), (0.6, -3.5), (1.4, -3.5), (1.9, 3.5), (2.6, 3.5), (3.4, 0))},
    'pupil_l': {'x': k((0, 0), (0.6, -3.5), (1.4, -3.5), (1.9, 3.5), (2.6, 3.5), (3.4, 0))},
    'brow_r': {'y': k((0, 2), (0.5, -2), (2.8, -2), (3.4, 2))},
    'brow_l': {'y': k((0, 2), (0.5, -2), (2.8, -2), (3.4, 2))},
}})

# --- Waving (forearm_r swaps to the open hand from wave_hand.py) ------------------------------
# The pointing arm swings up beside his head (+160 deg), the forearm swaps to the open palm
# while it passes the horizontal, waves from the elbow, then comes back down and swaps back.
WAVE_UP = 160

def wave(t0, t1):
    """Arm up at t0, wave until t1 - 0.55, arm down by t1. Returns bones + slots."""
    up, down = t0 + 0.6, t1 - 0.55
    wav, x = [(0, 0), (up, 0)], up + 0.12
    sign = -1
    while x < down - 0.1:
        wav.append((round(x, 2), 18 * sign)); sign = -sign; x += 0.2
    wav += [(round(down, 2), 0), (t1, 0)]
    return ({
        'upper_arm_r': {'rotation': k((0, 0), (t0, 0), (up, WAVE_UP), (down, WAVE_UP, 'sineInOut'), (t1, 0))},
        'forearm_r': {'rotation': k(*wav)},
    }, {'forearm_r': att((0, 'point'), (round(t0 + 0.22, 2), 'wave'), (round(down + 0.3, 2), 'point'))})

# RestHello: pops up to shoulder height and waves hello (with a wink), then sinks back.
HELLO_Y = 150
_b, _s = wave(0.35, 3.3)
clips.append({'name': 'RestHello', 'duration': 3.6, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, C, 'easeOut'), (0.45, HELLO_Y - 12), (0.6, HELLO_Y), (3.0, HELLO_Y), (3.6, C))},
    'head': {'rotation': k((0, -4), (0.5, 3), (1.0, 6), (2.6, 5), (3.6, -4))},
    'torso': {'rotation': k((0, 0), (0.7, -2), (2.7, -2), (3.3, 0))},
    'eye_r': {'scaleY': k((0, 1), (1.7, 1, 'easeIn'), (1.8, 0.12), (2.05, 0.12, 'easeOut'), (2.15, 1))},
    'brow_r': {'y': k((0, 2), (0.5, -5), (2.8, -4), (3.6, 2))},
    'brow_l': {'y': k((0, 2), (0.5, -5), (2.8, -4), (3.6, 2))},
    **_b,
}, 'slots': _s})

# Wave: full height, for "Welcome back! How was it?" (a small bounce while he waves).
_b, _s = wave(0.1, 2.4)
clips.append({'name': 'Wave', 'duration': 2.6, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 0, 'easeOut'), (0.25, -8, 'easeIn'), (0.5, 0), (2.6, 0))},
    'head': {'rotation': k((0, 0), (0.5, 5), (2.0, 4), (2.6, 0))},
    'torso': {'rotation': k((0, 0), (0.5, -2), (2.0, -2), (2.5, 0))},
    **_b,
}, 'slots': _s})

# PeekWave: the return-visit greeting, at peek height (holds the Peek end pose: root 160, head 5).
_b, _s = wave(0.05, 2.2)
clips.append({'name': 'PeekWave', 'duration': 2.3, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 160), (2.3, 160))},
    'head': {'rotation': k((0, 5), (0.5, 7), (1.8, 6), (2.3, 5))},
    'pupil_r': {'x': k((0, 3.5), (2.3, 3.5)), 'y': k((0, 2), (2.3, 2))},
    'pupil_l': {'x': k((0, 3.5), (2.3, 3.5)), 'y': k((0, 2), (2.3, 2))},
    **_b,
}, 'slots': _s})

# PeekUp: rises to peek height for a short comment (section lines in calm mode), then sinks back.
clips.append({'name': 'PeekUp', 'duration': 3.8, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, C, 'easeOut'), (0.45, HELLO_Y + 6), (0.6, HELLO_Y + 14), (3.2, HELLO_Y + 14), (3.8, C))},
    'head': {'rotation': k((0, -4), (0.5, 4), (3.2, 3), (3.8, -4))},
    'brow_r': {'y': k((0, 2), (0.4, -3), (3.2, -3), (3.8, 2))},
    'brow_l': {'y': k((0, 2), (0.4, -3), (3.2, -3), (3.8, 2))},
}})

# PeekSettle: ends the return-visit peek by sinking into the calm pose (he stays).
clips.append({'name': 'PeekSettle', 'duration': 1.15, 'loop': False, 'additive': True, 'bones': {
    'root': {'y': k((0, 160, 'easeOut'), (0.16, 146, 'easeIn'), (1.15, C))},
    'head': {'rotation': k((0, 5), (0.3, 3), (1.15, -4))},
    'pupil_r': {'x': k((0, 3.5), (0.4, 0))},
    'pupil_l': {'x': k((0, 3.5), (0.4, 0))},
    'brow_r': {'y': k((0, 0), (1.15, 2))},
    'brow_l': {'y': k((0, 0), (1.15, 2))},
}})

# --- LeanIn: static additive pose; the web runtime fades its weight in as the cursor nears the button
def const(v):
    return k((0, v), (1, v))

clips.append({'name': 'LeanIn', 'duration': 1, 'loop': True, 'additive': True, 'bones': {
    'root': {'x': const(8), 'y': const(-6)},
    'torso': {'rotation': const(2.5)},
    'head': {'rotation': const(3)},
    'brow_r': {'y': const(-4)},
    'brow_l': {'y': const(-4)},
    'upper_arm_r': {'rotation': const(-4)},
}})

if __name__ == '__main__':
    name = sys.argv[1] if len(sys.argv) > 1 else None
    for c in clips:
        if name is None or c['name'] == name:
            print(json.dumps({'characterId': 'albert-guide', 'clip': c}))
