/**
 * Animatic web runtime (@animatic/core + @animatic/web-runtime + @animatic/react), bundled.
 * Source: https://github.com/albertshkhyan/animatic-mcp (MIT) @ 7117287, packages/{core,web-runtime,react}/src.
 * Local patch: core/skeleton.ts clamps bone scale to >= 0.02 so stacked additive clips (blink over
 * a wink) cannot mirror a part; core/mixer.ts lets additive clips switch slot attachments (the
 * guide's open waving hand).
 * Rebuild: esbuild entry.ts --bundle --format=esm --target=es2020 --jsx=automatic
 *   --external:react --external:react/jsx-runtime --external:zod
 *   --alias:@animatic/core=./core/index.ts --alias:@animatic/web-runtime=./web-runtime/index.ts
 * Character assets: public/animatic/albert-guide (exported with animatic-mcp export_web_runtime).
 */
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// react/AnimatedCharacter.tsx
import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";

// core/math.ts
var IDENTITY = [1, 0, 0, 1, 0, 0];
var DEG = Math.PI / 180;
function multiply(m, n) {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5]
  ];
}
function translate(x, y) {
  return [1, 0, 0, 1, x, y];
}
function rotate(deg) {
  const r = deg * DEG;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [c, s, -s, c, 0, 0];
}
function scale(sx, sy) {
  return [sx, 0, 0, sy, 0, 0];
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = s + 1831565813 >>> 0;
    let t = s;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// core/schema.ts
import { z } from "zod";
var EASINGS = [
  "linear",
  "step",
  "easeIn",
  "easeOut",
  "easeInOut",
  "sineInOut",
  "backOut",
  "backIn",
  "elasticOut"
];
var EaseSchema = z.enum(EASINGS);
var BoneSchema = z.object({
  id: z.string().min(1),
  parent: z.string().nullable(),
  /** World-space pivot in the bind pose. */
  pivot: z.tuple([z.number(), z.number()]),
  /** Optional world-space tip (used for IK, QA and skeleton display). */
  tip: z.tuple([z.number(), z.number()]).optional(),
  /** Rotation limits in degrees relative to the bind pose. */
  minRotation: z.number().optional(),
  maxRotation: z.number().optional(),
  /** Allowed scale range for QA (default 0.6–1.4). Eyes that squash to blink need e.g. [0, 1.3]. */
  scaleRange: z.tuple([z.number(), z.number()]).optional()
});
var AttachmentSchema = z.object({
  /** Path relative to the character directory (PNG, WebP, JPEG or SVG). */
  src: z.string().min(1),
  /** Placement rectangle in character space (bind pose). */
  x: z.number().default(0),
  y: z.number().default(0),
  width: z.number().positive(),
  height: z.number().positive()
});
var SlotSchema = z.object({
  id: z.string().min(1),
  bone: z.string().min(1),
  /** Draw order: higher draws on top. */
  z: z.number(),
  attachments: z.record(z.string(), AttachmentSchema),
  /** Attachment shown by default; null = hidden. */
  defaultAttachment: z.string().nullable(),
  /** Semantic label, e.g. "mouth", "hand_right" (used by tools and QA). */
  role: z.string().optional()
});
var CharacterSchema = z.object({
  format: z.literal("animatic.character/1"),
  id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/i),
  name: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  bones: z.array(BoneSchema).min(1),
  slots: z.array(SlotSchema),
  /** Free-form provenance: where layers came from, what was manual vs. automatic. */
  provenance: z.record(z.string(), z.unknown()).optional(),
  clips: z.record(z.string(), z.lazy(() => ClipSchema)).optional()
});
var KeySchema = z.object({
  t: z.number().min(0),
  v: z.number(),
  /** Easing used for the segment that STARTS at this key. */
  ease: EaseSchema.optional()
});
var BoneTrackSchema = z.object({
  rotation: z.array(KeySchema).optional(),
  x: z.array(KeySchema).optional(),
  y: z.array(KeySchema).optional(),
  scaleX: z.array(KeySchema).optional(),
  scaleY: z.array(KeySchema).optional()
}).strict();
var SlotKeySchema = z.object({ t: z.number().min(0), attachment: z.string().nullable() });
var SlotTrackSchema = z.object({
  attachment: z.array(SlotKeySchema).optional(),
  opacity: z.array(KeySchema).optional()
});
var ClipSchema = z.object({
  name: z.string().min(1),
  /** Seconds. 0 is allowed for static poses (expressions). */
  duration: z.number().min(0),
  loop: z.boolean().default(false),
  /** Additive clips add rotation/translation offsets and multiply scale on top of lower tracks. */
  additive: z.boolean().default(false),
  bones: z.record(z.string(), BoneTrackSchema).default({}),
  slots: z.record(z.string(), SlotTrackSchema).default({}),
  events: z.array(z.object({ t: z.number().min(0), name: z.string() })).default([]),
  /** How the clip was made: preset generator + parameters, manual, refined from vN... */
  meta: z.record(z.string(), z.unknown()).optional()
});
var TransitionSchema = z.object({
  /** One of SM_EVENTS or a custom application event name (e.g. "APP:open"). */
  event: z.string().min(1),
  target: z.string().min(1),
  /** Context flag name; prefix with "!" to negate. */
  guard: z.string().optional(),
  /** Required for ON_TIMEOUT: milliseconds spent in the state. */
  after: z.number().positive().optional(),
  /** For ON_LINK: which link id triggers it. */
  link: z.string().optional()
});
var StateSchema = z.object({
  /** Clip played on the gesture track when entering. null = fade the gesture track out. */
  clip: z.string().nullable().optional(),
  /** Keep the last frame of a one-shot clip instead of fading back to idle. */
  hold: z.boolean().optional(),
  /** Additive overlay clip (e.g. subtle gesture wobble); null stops the overlay. */
  additive: z.string().nullable().optional(),
  /** Aim the gesture with two-bone IK at a runtime target instead of a fixed clip. */
  pointAt: z.enum(["dialogue-link"]).optional(),
  mix: z.number().min(0).optional(),
  expression: z.string().optional(),
  /** Dialogue line id to show on enter; "clear" hides the bubble. */
  dialogue: z.string().optional(),
  /** Visual effect to run on enter (e.g. "screenBreak"). Emits ON_EFFECT_END. */
  effect: z.string().optional(),
  /** Character visibility while in this state. */
  visible: z.boolean().optional(),
  /** Application events dispatched on enter. */
  emit: z.array(z.string()).optional(),
  /** If false, only completion events (animation/dialogue/effect/timeout) can leave the state. */
  interruptible: z.boolean().optional(),
  transitions: z.array(TransitionSchema).default([])
});
var DialogueLineSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  /** Inline links: substrings of `text` rendered as clickable buttons. */
  links: z.array(z.object({ id: z.string(), text: z.string() })).optional(),
  expression: z.string().optional(),
  /** Hold time (ms) after typing finishes before ON_DIALOGUE_END. */
  duration: z.number().min(0).optional(),
  waitForInteraction: z.boolean().optional(),
  /** Localized variants keyed by BCP-47 tag. */
  i18n: z.record(z.string(), z.string()).optional()
});
var StateMachineSchema = z.object({
  format: z.literal("animatic.state-machine/1"),
  id: z.string(),
  initial: z.string(),
  states: z.record(z.string(), StateSchema),
  /** Transitions checked from every state (after the state's own). */
  global: z.array(TransitionSchema).default([]),
  dialogue: z.array(DialogueLineSchema).default([]),
  context: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])).default({}),
  /** Stage layout for the web runtime (size, character placement, hole, bubble box). */
  stage: z.record(z.string(), z.unknown()).optional()
});

// core/skeleton.ts
var CHANNEL_DEFAULTS = { rotation: 0, x: 0, y: 0, scaleX: 1, scaleY: 1 };
function emptyPose() {
  return { channels: {}, attachments: {}, opacity: {} };
}
function channel(pose, bone, prop) {
  const v = pose.channels[`${bone}.${prop}`];
  return v === void 0 ? CHANNEL_DEFAULTS[prop] ?? 0 : v;
}
function buildSkeleton(character) {
  const byId = new Map(character.bones.map((b) => [b.id, b]));
  const order = [];
  const visiting = /* @__PURE__ */ new Set();
  const done = /* @__PURE__ */ new Set();
  const visit = (b) => {
    if (done.has(b.id)) return;
    if (visiting.has(b.id)) throw new Error(`Bone hierarchy has a cycle at "${b.id}"`);
    visiting.add(b.id);
    if (b.parent !== null) {
      const p = byId.get(b.parent);
      if (!p) throw new Error(`Bone "${b.id}" references missing parent "${b.parent}"`);
      visit(p);
    }
    visiting.delete(b.id);
    done.add(b.id);
    order.push(b);
  };
  character.bones.forEach(visit);
  const inverseBind = /* @__PURE__ */ new Map();
  for (const b of order) inverseBind.set(b.id, translate(-b.pivot[0], -b.pivot[1]));
  return { bones: character.bones, order, byId, inverseBind };
}
function computeWorld(skel, pose, root = IDENTITY) {
  const world = /* @__PURE__ */ new Map();
  for (const b of skel.order) {
    const parent = b.parent === null ? void 0 : skel.byId.get(b.parent);
    const px = parent ? parent.pivot[0] : 0;
    const py = parent ? parent.pivot[1] : 0;
    const local = multiply(
      multiply(
        translate(b.pivot[0] - px + channel(pose, b.id, "x"), b.pivot[1] - py + channel(pose, b.id, "y")),
        rotate(channel(pose, b.id, "rotation"))
      ),
      // Additive layers (blink over a wink) can push scale below zero, which would mirror the part.
      scale(Math.max(0.02, channel(pose, b.id, "scaleX")), Math.max(0.02, channel(pose, b.id, "scaleY")))
    );
    const parentWorld = b.parent === null ? root : world.get(b.parent);
    world.set(b.id, multiply(parentWorld, local));
  }
  return world;
}
function skinMatrices(skel, world) {
  const out = /* @__PURE__ */ new Map();
  for (const [id, w] of world) out.set(id, multiply(w, skel.inverseBind.get(id)));
  return out;
}

// core/animation.ts
var easings = {
  linear: (t) => t,
  step: () => 0,
  easeIn: (t) => t * t * t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  easeInOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  backOut: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  backIn: (t) => {
    const c1 = 1.70158;
    return (c1 + 1) * t * t * t - c1 * t * t;
  },
  elasticOut: (t) => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1
};
function sampleKeys(keys, t, loopDuration) {
  const first = keys[0];
  if (!first) return NaN;
  const last = keys[keys.length - 1];
  if (loopDuration && keys.length > 1 && (t < first.t || t >= last.t)) {
    const span = first.t + loopDuration - last.t;
    if (span > 0) {
      const local = t >= last.t ? t - last.t : t + loopDuration - last.t;
      return lerp(last.v, first.v, easings[last.ease ?? "easeInOut"](Math.min(1, local / span)));
    }
  }
  if (t <= first.t) return first.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t < b.t) {
      const span = b.t - a.t;
      const u = span <= 0 ? 1 : (t - a.t) / span;
      return lerp(a.v, b.v, easings[a.ease ?? "easeInOut"](u));
    }
  }
  return last.v;
}
function sampleAttachment(keys, t) {
  let current = keys[0];
  for (const k of keys) {
    if (k.t <= t + 1e-9) current = k;
    else break;
  }
  return current?.attachment;
}
function clipTime(clip, time) {
  if (clip.duration <= 0) return 0;
  if (clip.loop) return (time % clip.duration + clip.duration) % clip.duration;
  return Math.min(Math.max(time, 0), clip.duration);
}
function sampleClip(clip, time) {
  const t = clipTime(clip, time);
  const pose = emptyPose();
  for (const [bone, track] of Object.entries(clip.bones)) {
    for (const [prop, keys] of Object.entries(track)) {
      if (keys && keys.length) pose.channels[`${bone}.${prop}`] = sampleKeys(keys, t, clip.loop ? clip.duration : void 0);
    }
  }
  for (const [slot, track] of Object.entries(clip.slots)) {
    if (track.attachment?.length) {
      const a = sampleAttachment(track.attachment, t);
      if (a !== void 0) pose.attachments[slot] = a;
    }
    if (track.opacity?.length) pose.opacity[slot] = sampleKeys(track.opacity, t, clip.loop ? clip.duration : void 0);
  }
  return pose;
}
function channelDefault(key) {
  const prop = key.slice(key.lastIndexOf(".") + 1);
  return CHANNEL_DEFAULTS[prop] ?? 0;
}

// core/mixer.ts
var Mixer = class {
  constructor(clips) {
    this.clips = clips;
    __publicField(this, "tracks", []);
    __publicField(this, "tokenCounter", 0);
  }
  has(name) {
    return name in this.clips;
  }
  play(track, clipName, opts = {}) {
    const clip = this.clips[clipName];
    if (!clip) throw new Error(`Unknown clip "${clipName}"`);
    const prev = this.tracks[track];
    const token = ++this.tokenCounter;
    this.tracks[track] = {
      clip,
      time: opts.startTime ?? 0,
      timeScale: opts.timeScale ?? 1,
      weight: opts.weight ?? prev?.weight ?? 1,
      hold: opts.hold ?? false,
      completed: false,
      mixTime: 0,
      mixDuration: prev ? opts.mix ?? 0.25 : 0,
      from: prev ? cloneSnap(prev.last) : null,
      token,
      last: emptySnap()
    };
    return token;
  }
  /** Fade a track out so lower tracks take over. */
  stop(track, mix = 0.25) {
    const prev = this.tracks[track];
    if (!prev) return;
    if (mix <= 0) {
      this.tracks[track] = void 0;
      return;
    }
    this.tracks[track] = {
      ...prev,
      clip: null,
      mixTime: 0,
      mixDuration: mix,
      from: cloneSnap(prev.last),
      token: ++this.tokenCounter,
      last: emptySnap()
    };
  }
  setWeight(track, weight) {
    const t = this.tracks[track];
    if (t) t.weight = weight;
  }
  current(track) {
    const t = this.tracks[track];
    return t ? { clip: t.clip?.name ?? null, time: t.time, completed: t.completed, token: t.token } : null;
  }
  /** Jump every active track to an absolute time (used for deterministic preview rendering). */
  seek(track, time) {
    const t = this.tracks[track];
    if (t) {
      t.time = time;
      t.mixTime = t.mixDuration;
      t.from = null;
    }
  }
  update(dt) {
    const events = [];
    this.tracks.forEach((t, index) => {
      if (!t) return;
      t.mixTime += dt;
      if (!t.clip) {
        if (t.mixTime >= t.mixDuration) this.tracks[index] = void 0;
        return;
      }
      const clip = t.clip;
      const prev = t.time;
      t.time += dt * t.timeScale;
      const d = clip.duration;
      if (d > 0) {
        for (const ev of clip.events) {
          if (crossed(prev, t.time, ev.t, d, clip.loop)) {
            events.push({ track: index, clip: clip.name, name: ev.name, token: t.token });
          }
        }
      }
      if (!clip.loop && !t.completed && t.time >= d && d > 0) {
        t.completed = true;
        events.push({ track: index, clip: clip.name, name: "complete", token: t.token });
        if (!t.hold) this.stop(index, Math.min(0.35, Math.max(0.15, t.mixDuration || 0.25)));
      }
      if (t.from && t.mixTime >= t.mixDuration) t.from = null;
    });
    return events;
  }
  pose() {
    const out = emptyPose();
    const below = (key) => out.channels[key] ?? channelDefault(key);
    for (const t of this.tracks) {
      if (!t) continue;
      const s = t.clip ? sampleClip(t.clip, t.time) : emptyPose();
      const alpha = t.from && t.mixDuration > 0 ? easings.sineInOut(Math.min(1, t.mixTime / t.mixDuration)) : 1;
      const w = t.weight;
      const last = emptySnap();
      if (t.clip?.additive) {
        for (const [key, v] of Object.entries(s.channels)) {
          const isScale = key.endsWith(".scaleX") || key.endsWith(".scaleY");
          const fromV = t.from?.channels[key] ?? (isScale ? 1 : 0);
          const val = lerp(fromV, v, alpha);
          last.channels[key] = val;
          out.channels[key] = isScale ? below(key) * lerp(1, val, w) : below(key) + val * w;
        }
        if (t.from) {
          for (const [key, v] of Object.entries(t.from.channels)) {
            if (key in s.channels) continue;
            const isScale = key.endsWith(".scaleX") || key.endsWith(".scaleY");
            const val = lerp(v, isScale ? 1 : 0, alpha);
            out.channels[key] = isScale ? below(key) * lerp(1, val, w) : below(key) + val * w;
          }
        }
        blendAttachments(s, t.from, alpha, last, out);
        t.last = last;
        continue;
      }
      const keys = /* @__PURE__ */ new Set([...Object.keys(s.channels), ...Object.keys(t.from?.channels ?? {})]);
      for (const key of keys) {
        const base = below(key);
        const target = key in s.channels ? s.channels[key] : base;
        const start = t.from && key in t.from.channels ? t.from.channels[key] : base;
        const v = lerp(start, target, alpha);
        if (key in s.channels) last.channels[key] = target;
        out.channels[key] = lerp(base, v, w);
      }
      blendAttachments(s, t.from, alpha, last, out);
      const ops = /* @__PURE__ */ new Set([...Object.keys(s.opacity), ...Object.keys(t.from?.opacity ?? {})]);
      for (const slot of ops) {
        const base = out.opacity[slot] ?? 1;
        const target = slot in s.opacity ? s.opacity[slot] : base;
        const start = t.from && slot in t.from.opacity ? t.from.opacity[slot] : base;
        if (slot in s.opacity) last.opacity[slot] = target;
        out.opacity[slot] = lerp(base, lerp(start, target, alpha), w);
      }
      t.last = last;
    }
    return out;
  }
};
function blendAttachments(s, from, alpha, last, out) {
  const slots = /* @__PURE__ */ new Set([...Object.keys(s.attachments), ...Object.keys(from?.attachments ?? {})]);
  for (const slot of slots) {
    const hasNew = slot in s.attachments;
    if (hasNew) last.attachments[slot] = s.attachments[slot];
    const pick = hasNew && (alpha >= 0.5 || !(slot in (from?.attachments ?? {})));
    if (pick) out.attachments[slot] = s.attachments[slot];
    else if (from && slot in from.attachments && alpha < 0.5) out.attachments[slot] = from.attachments[slot];
  }
}
function crossed(prev, cur, at, duration, loop) {
  if (!loop) return prev < at && cur >= at && at <= duration || prev === 0 && at === 0 && cur > 0;
  const loopsPrev = Math.floor(prev / duration);
  const loopsCur = Math.floor(cur / duration);
  for (let l = loopsPrev; l <= loopsCur; l++) {
    const abs = l * duration + at;
    if (abs > prev && abs <= cur) return true;
  }
  return prev === 0 && at === 0 && cur > 0;
}
function emptySnap() {
  return { channels: {}, attachments: {}, opacity: {} };
}
function cloneSnap(s) {
  return { channels: { ...s.channels }, attachments: { ...s.attachments }, opacity: { ...s.opacity } };
}

// core/procedural.ts
function solveTwoBoneIK(root, target, upperLength, lowerLength, bendDirection = 1) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawDist = Math.hypot(dx, dy);
  const maxReach = upperLength + lowerLength - 1e-6;
  const minReach = Math.abs(upperLength - lowerLength) + 1e-6;
  const d = clamp(rawDist, minReach, maxReach);
  const base = Math.atan2(dy, dx);
  const cosA = clamp((upperLength ** 2 + d ** 2 - lowerLength ** 2) / (2 * upperLength * d), -1, 1);
  const a = Math.acos(cosA);
  const upper = base - bendDirection * a;
  const elbow = [root[0] + Math.cos(upper) * upperLength, root[1] + Math.sin(upper) * upperLength];
  const lower = Math.atan2(root[1] + Math.sin(base) * d - elbow[1], root[0] + Math.cos(base) * d - elbow[0]);
  return { upper: upper / DEG, lower: lower / DEG, reached: rawDist <= maxReach && rawDist >= minReach };
}
function boneAngle(pivot, tip) {
  return Math.atan2(tip[1] - pivot[1], tip[0] - pivot[0]) / DEG;
}
var Spring = class {
  constructor(initial = 0, stiffness = 120, damping = 14) {
    this.stiffness = stiffness;
    this.damping = damping;
    __publicField(this, "value");
    __publicField(this, "velocity", 0);
    this.value = initial;
  }
  step(target, dt) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const force = (target - this.value) * this.stiffness - this.velocity * this.damping;
      this.velocity += force * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
};
function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

// core/state-machine.ts
var COMPLETION_EVENTS = /* @__PURE__ */ new Set(["ON_ANIMATION_END", "ON_DIALOGUE_END", "ON_EFFECT_END", "ON_TIMEOUT"]);
var StateMachine = class {
  constructor(def) {
    this.def = def;
    __publicField(this, "state");
    __publicField(this, "token", 0);
    __publicField(this, "timeInState", 0);
    __publicField(this, "clock", 0);
    __publicField(this, "context");
    __publicField(this, "history", []);
    __publicField(this, "listeners", []);
    __publicField(this, "processing", false);
    __publicField(this, "queue", []);
    if (!def.states[def.initial]) throw new Error(`Initial state "${def.initial}" does not exist`);
    this.state = def.initial;
    this.context = { ...def.context };
  }
  onEnter(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
  /** Enter the initial state (fires listeners) — call once after wiring listeners. */
  start() {
    this.enter(this.def.initial);
    this.send({ type: "ON_INIT" });
  }
  get current() {
    return this.def.states[this.state];
  }
  send(event) {
    if (this.processing) {
      this.queue.push(event);
      return false;
    }
    this.processing = true;
    let moved = false;
    try {
      moved = this.handle(event);
      while (this.queue.length) this.handle(this.queue.shift());
    } finally {
      this.processing = false;
    }
    return moved;
  }
  update(dt) {
    this.clock += dt * 1e3;
    this.timeInState += dt * 1e3;
    const due = this.candidates().find(
      (t) => t.event === "ON_TIMEOUT" && t.after !== void 0 && this.timeInState >= t.after && this.guardOk(t)
    );
    if (due) this.send({ type: "ON_TIMEOUT", token: this.token });
  }
  setContext(key, value) {
    this.context[key] = value;
  }
  candidates() {
    return [...this.current.transitions, ...this.def.global];
  }
  guardOk(t) {
    if (!t.guard) return true;
    const neg = t.guard.startsWith("!");
    const v = Boolean(this.context[neg ? t.guard.slice(1) : t.guard]);
    return neg ? !v : v;
  }
  handle(event) {
    const isCompletion = COMPLETION_EVENTS.has(event.type);
    if (isCompletion && event.token !== void 0 && event.token !== this.token) return false;
    if (!isCompletion && this.current.interruptible === false) return false;
    const match = this.candidates().find(
      (t) => t.event === event.type && this.guardOk(t) && (t.event !== "ON_TIMEOUT" || t.after !== void 0 && this.timeInState >= t.after) && (t.event !== "ON_LINK" || !t.link || t.link === event.link)
    );
    if (!match) return false;
    if (!this.def.states[match.target]) throw new Error(`Transition targets missing state "${match.target}"`);
    this.history.push({ from: this.state, to: match.target, event: event.type, at: this.clock });
    this.enter(match.target);
    return true;
  }
  enter(name) {
    this.state = name;
    this.token++;
    this.timeInState = 0;
    const def = this.def.states[name];
    for (const l of this.listeners) l(name, def, this.token);
  }
};

// core/dialogue.ts
function textTiming(text, charsPerSecond = 28) {
  const chars = [];
  let t = 0;
  const step = 1 / charsPerSecond;
  [...text].forEach((char, index) => {
    chars.push({ index, char, t });
    if (/[.!?]/.test(char)) t += step * 9;
    else if (/[,;:]/.test(char)) t += step * 5;
    else t += step;
  });
  return { chars, duration: t };
}
function charViseme(text, i) {
  const c = text[i]?.toLowerCase() ?? " ";
  const next = text[i + 1]?.toLowerCase() ?? "";
  if (!/[a-z]/.test(c)) return "rest";
  if (c === "t" && next === "h") return "L";
  if ("mbp".includes(c)) return "MBP";
  if ("fv".includes(c)) return "FV";
  if ("ltdn".includes(c)) return "L";
  if ("ai".includes(c)) return "AI";
  if ("ey".includes(c)) return "E";
  if (c === "o") return "O";
  if ("uwq".includes(c)) return "U";
  if ("rsczjgkx h".includes(c)) return "E";
  return "AI";
}
function generateTalkClip(text, opts = {}) {
  const cps = opts.charsPerSecond ?? 28;
  const slot = opts.mouthSlot ?? "mouth";
  const { chars, duration } = textTiming(text, cps);
  const keys = [];
  const minHold = 1 / 12;
  let lastT = -1;
  let last = null;
  for (const ch of chars) {
    const v = charViseme(text, ch.index);
    const shape = v === "rest" ? opts.restAttachment ?? "rest" : v;
    if (shape === last) continue;
    if (ch.t - lastT < minHold && v !== "rest") continue;
    keys.push({ t: round(ch.t), attachment: shape });
    last = shape;
    lastT = ch.t;
  }
  keys.push({ t: round(duration), attachment: opts.restAttachment ?? "rest" });
  return {
    name: opts.name ?? "Talk",
    duration: round(duration),
    loop: false,
    additive: false,
    bones: {},
    slots: { [slot]: { attachment: keys } },
    events: [],
    meta: { generator: "text-talk", lipSync: "approximate-text", text, charsPerSecond: cps }
  };
}
function round(n) {
  return Math.round(n * 1e3) / 1e3;
}

// core/crack.ts
function generateCrack(o) {
  const rnd = seededRandom(o.seed);
  const n = o.rays ?? 11;
  const aspect = o.aspect ?? 0.78;
  const [cx, cy] = o.center;
  const angles = [];
  for (let i = 0; i < n; i++) angles.push((i + (rnd() - 0.5) * 0.6) / n * 360);
  const rays = [];
  const branches = [];
  const at = (ang, r) => [cx + Math.cos(ang * DEG) * r, cy + Math.sin(ang * DEG) * r * aspect];
  for (const a of angles) {
    const len = o.crackRadius * (0.55 + rnd() * 0.45);
    const pts = [[cx, cy]];
    let ang = a;
    const segs = 6 + Math.floor(rnd() * 4);
    for (let s = 1; s <= segs; s++) {
      ang += (rnd() - 0.5) * 14;
      pts.push(at(ang, len * s / segs));
      if (s > 2 && rnd() < 0.22) {
        const bAng = ang + (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 25);
        const start = pts[pts.length - 1];
        const bl = len * (0.12 + rnd() * 0.18);
        branches.push([
          start,
          [start[0] + Math.cos(bAng * DEG) * bl * 0.5, start[1] + Math.sin(bAng * DEG) * bl * 0.5 * aspect],
          [start[0] + Math.cos((bAng + (rnd() - 0.5) * 20) * DEG) * bl, start[1] + Math.sin(bAng * DEG) * bl * aspect]
        ]);
      }
    }
    rays.push(pts);
  }
  const ringRadii = [o.holeRadius, o.holeRadius * 1.55, o.holeRadius * 2.2];
  const ringPoints = ringRadii.map((r) => angles.map((a) => at(a + (rnd() - 0.5) * 4, r * (0.85 + rnd() * 0.3))));
  const rings = [];
  ringPoints.forEach((pts, ri) => {
    for (let i = 0; i < pts.length; i++) {
      if (ri > 0 && rnd() < 0.35) continue;
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const mid = [(a[0] + b[0]) / 2 + (rnd() - 0.5) * 8, (a[1] + b[1]) / 2 + (rnd() - 0.5) * 8];
      rings.push([a, mid, b]);
    }
  });
  const hole = ringPoints[0];
  const shards = hole.map((p, i) => {
    const q = hole[(i + 1) % hole.length];
    const points = [[cx, cy], p, q];
    const centroid = [(cx + p[0] + q[0]) / 3, (cy + p[1] + q[1]) / 3];
    return { points, centroid };
  });
  return { seed: o.seed, center: o.center, rays, branches, rings, hole, shards };
}
var pathOf = (pts, close = false) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + (close ? " Z" : "");
function polygonPath(pts) {
  return pathOf(pts, true);
}
function polylinePath(pts) {
  return pathOf(pts);
}

// core/presets.ts
var presets_exports = {};
__export(presets_exports, {
  EXPRESSIONS: () => EXPRESSIONS,
  HUMANOID_BUST: () => HUMANOID_BUST,
  RigInfo: () => RigInfo,
  blink: () => blink,
  breathing: () => breathing,
  excited: () => excited,
  expression: () => expression,
  gestureWobble: () => gestureWobble,
  hide: () => hide,
  idle: () => idle,
  look: () => look,
  other: () => other,
  peekOut: () => peekOut,
  point: () => point,
  pointAt: () => pointAt,
  standardClipSet: () => standardClipSet,
  surprised: () => surprised,
  thinking: () => thinking,
  wave: () => wave
});
var HUMANOID_BUST = {
  requiredBones: ["root", "torso", "neck", "head", "upper_arm_r", "forearm_r", "hand_r", "upper_arm_l", "forearm_l", "hand_l"],
  optionalBones: ["hair", "eye_l", "eye_r", "pupil_l", "pupil_r", "brow_l", "brow_r"],
  mouthShapes: ["rest", "smile", "open", "sad", "AI", "E", "O", "U", "MBP", "FV", "L"],
  handShapes: ["open", "point", "fist"]
};
var ClipBuilder = class {
  constructor() {
    __publicField(this, "bones", {});
    __publicField(this, "slots", {});
    __publicField(this, "events", []);
  }
  key(bone, prop, t, v, ease) {
    var _a;
    const tr = (_a = this.bones)[bone] ?? (_a[bone] = {});
    const ks = tr[prop] ?? (tr[prop] = []);
    ks.push({ t: r3(t), v: r3(v), ...ease ? { ease } : {} });
    return this;
  }
  att(slot, t, attachment) {
    var _a;
    const tr = (_a = this.slots)[slot] ?? (_a[slot] = {});
    (tr.attachment ?? (tr.attachment = [])).push({ t: r3(t), attachment });
    return this;
  }
  event(t, name) {
    this.events.push({ t: r3(t), name });
    return this;
  }
  build(name, duration, loop, meta, additive = false) {
    for (const tr of Object.values(this.bones))
      for (const ks of Object.values(tr)) ks?.sort((a, b) => a.t - b.t);
    for (const tr of Object.values(this.slots)) tr.attachment?.sort((a, b) => a.t - b.t);
    return { name, duration: r3(duration), loop, additive, bones: this.bones, slots: this.slots, events: this.events, meta };
  }
};
var r3 = (n) => Math.round(n * 1e3) / 1e3;
var RigInfo = class {
  constructor(character) {
    this.character = character;
  }
  has(id) {
    return this.character.bones.some((b) => b.id === id);
  }
  bone(id) {
    const b = this.character.bones.find((x) => x.id === id);
    if (!b) throw new Error(`Rig is missing bone "${id}" (humanoid-bust convention)`);
    return b;
  }
  hasSlot(id) {
    return this.character.slots.some((s) => s.id === id);
  }
  slotHas(id, attachment) {
    return Boolean(this.character.slots.find((s) => s.id === id)?.attachments[attachment]);
  }
  /** Bind-pose world direction of a bone (pivot → tip, or pivot → first child pivot). */
  bindAngle(id) {
    const b = this.bone(id);
    const tip = b.tip ?? this.character.bones.find((c) => c.parent === id)?.pivot;
    if (!tip) return 90;
    return boneAngle(b.pivot, tip);
  }
  length(id) {
    const b = this.bone(id);
    const tip = b.tip ?? this.character.bones.find((c) => c.parent === id)?.pivot;
    return tip ? Math.hypot(tip[0] - b.pivot[0], tip[1] - b.pivot[1]) : 0;
  }
  /** Local rotations that put the arm segments at the given world directions (right-side frame). */
  arm(side, dirs) {
    const m = (d) => side === "r" ? d : 180 - d;
    const u = `upper_arm_${side}`;
    const f = `forearm_${side}`;
    const h = `hand_${side}`;
    const upper = m(dirs.upper) - this.bindAngle(u);
    const fore = m(dirs.lower) - this.bindAngle(f) - upper;
    const hand = m(dirs.hand ?? dirs.lower) - this.bindAngle(h) - upper - fore;
    return { [u]: upper, [f]: fore, [h]: hand };
  }
  /** Rest directions (bind pose) for the right-side frame. */
  restDirs(side) {
    const m = (d) => side === "r" ? d : 180 - d;
    return {
      upper: m(this.bindAngle(`upper_arm_${side}`)),
      lower: m(this.bindAngle(`forearm_${side}`)),
      hand: m(this.bindAngle(`hand_${side}`))
    };
  }
};
function armKeys(b, rot, t, ease) {
  for (const [bone, v] of Object.entries(rot)) b.key(bone, "rotation", t, v, ease);
}
var other = (s) => s === "r" ? "l" : "r";
var screenSign = (s) => s === "r" ? -1 : 1;
function wave(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 2.1;
  const side = p.side ?? "r";
  const waves = Math.max(1, Math.round(p.waves ?? 2));
  const amp = p.amplitude ?? 20;
  const b = new ClipBuilder();
  const rest = rig.arm(side, rig.restDirs(side));
  const up = { upper: 212, lower: 262, hand: 266 };
  const tA = p.anticipation === false ? 0 : 0.1 * d;
  const tUp = 0.36 * d;
  const tEnd = 0.7 * d;
  armKeys(b, rest, 0);
  if (tA > 0) armKeys(b, rig.arm(side, { upper: rig.restDirs(side).upper - 10, lower: rig.restDirs(side).lower - 4 }), tA, "sineInOut");
  armKeys(b, rig.arm(side, up), tUp, "sineInOut");
  const cycle = (tEnd - tUp) / waves;
  for (let i = 0; i < waves; i++) {
    const t0 = tUp + i * cycle;
    armKeys(b, rig.arm(side, { ...up, lower: up.lower - amp, hand: up.hand - amp * 1.4 }), t0 + cycle * 0.25, "sineInOut");
    armKeys(b, rig.arm(side, { ...up, lower: up.lower + amp * 0.7, hand: up.hand + amp * 1.2 }), t0 + cycle * 0.75, "sineInOut");
  }
  armKeys(b, rig.arm(side, up), tEnd, "sineInOut");
  armKeys(b, rest, d);
  if (rig.slotHas(`hand_${side}`, "open")) b.att(`hand_${side}`, 0, "open");
  const s = screenSign(side);
  b.key("head", "rotation", 0, 0).key("head", "rotation", tUp, 4 * s, "sineInOut").key("head", "rotation", tEnd, 3 * s).key("head", "rotation", d, 0);
  b.key("torso", "rotation", 0, 0).key("torso", "rotation", tA || 0.01, 1 * s).key("torso", "rotation", tUp, -2 * s, "sineInOut").key("torso", "rotation", d, 0);
  b.event(tUp, "raised");
  return b.build("WaveHello", d, false, { generator: "wave", params: { duration: d, side, waves, amplitude: amp } });
}
function pointDirs(direction, side) {
  const m = (d) => side === "r" ? d : 180 - d;
  const screen = { down: 145, left: 178, right: 2, up: 225 };
  const angle = typeof direction === "number" ? direction : screen[direction ?? "down"] ?? 145;
  const a = m(angle);
  return { upper: a - 12, lower: a + 2, hand: a + 4 };
}
function point(c, p = {}) {
  const rig = new RigInfo(c);
  const side = p.side ?? (p.direction === "right" ? "l" : "r");
  const dirs = pointDirs(p.direction, side);
  const target = rig.arm(side, dirs);
  const b = new ClipBuilder();
  const s = screenSign(side);
  const name = p.name ?? `Point${typeof p.direction === "string" ? p.direction[0].toUpperCase() + p.direction.slice(1) : ""}`;
  if (p.mode === "hold") {
    const d2 = p.duration ?? 3.2;
    const wob = (k) => rig.arm(side, { upper: dirs.upper + k * 1.6, lower: dirs.lower + k * 2.4, hand: dirs.hand + k * 5 });
    armKeys(b, target, 0, "sineInOut");
    armKeys(b, wob(1), d2 * 0.3, "sineInOut");
    armKeys(b, target, d2 * 0.5, "sineInOut");
    armKeys(b, wob(-0.6), d2 * 0.75, "sineInOut");
    armKeys(b, target, d2);
    b.att(`hand_${side}`, 0, "point");
    b.key("head", "rotation", 0, 4 * s).key("head", "rotation", d2 * 0.5, 5.5 * s, "sineInOut").key("head", "rotation", d2, 4 * s);
    return b.build(name, d2, true, { generator: "point", params: { ...p, side } });
  }
  const d = p.duration ?? 0.9;
  const rest = rig.arm(side, rig.restDirs(side));
  armKeys(b, rest, 0);
  armKeys(b, rig.arm(side, { upper: rig.restDirs(side).upper + 6, lower: rig.restDirs(side).lower + 12 }), d * 0.2, "easeOut");
  armKeys(b, target, d * 0.75, "backOut");
  armKeys(b, target, d);
  if (rig.slotHas(`hand_${side}`, "point")) b.att(`hand_${side}`, 0, "open").att(`hand_${side}`, d * 0.4, "point");
  b.key("head", "rotation", 0, 0).key("head", "rotation", d * 0.75, 4 * s, "sineInOut");
  b.key("torso", "rotation", 0, 0).key("torso", "rotation", d * 0.75, 1.5 * s, "sineInOut");
  if (rig.has(`pupil_${side}`)) for (const e of ["l", "r"]) b.key(`pupil_${e}`, "x", 0, 0).key(`pupil_${e}`, "x", d * 0.6, 3 * s);
  return b.build(name, d, false, { generator: "point", params: { ...p, side } });
}
function pointAt(c, target, p = {}) {
  const rig = new RigInfo(c);
  const side = p.side ?? "r";
  const sh = rig.bone(`upper_arm_${side}`).pivot;
  const ik = solveTwoBoneIK(sh, target, rig.length(`upper_arm_${side}`), rig.length(`forearm_${side}`), side === "r" ? 1 : -1);
  const toFrame = (a) => side === "r" ? a : 180 - a;
  const clip = point(c, { side, duration: p.duration, name: p.name ?? "PointAt" });
  const dirs = { upper: toFrame(ik.upper), lower: toFrame(ik.lower), hand: toFrame(ik.lower) };
  const rot = rig.arm(side, dirs);
  for (const [bone, v] of Object.entries(rot)) {
    const ks = clip.bones[bone]?.rotation;
    if (ks) for (const k of ks.slice(-2)) k.v = r3(v);
  }
  delete clip.bones.torso;
  clip.meta = { ...clip.meta, generator: "pointAt", target, reached: ik.reached };
  return clip;
}
function idle(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 4;
  const k = p.intensity ?? 1;
  const b = new ClipBuilder();
  const sine = (bone, prop, amp, phase, base = 0) => {
    const tp = (phase % 1 + 1) % 1 * d;
    const tt = (tp + d / 2) % d;
    b.key(bone, prop, tp, base + amp, "sineInOut").key(bone, prop, tt, base - amp, "sineInOut");
  };
  sine("torso", "rotation", 1.1 * k, 0);
  sine("head", "rotation", 1.4 * k, 0.15);
  sine("torso", "scaleY", 0.012 * k, 0.1, 1);
  sine("root", "y", 1.2 * k, 0.35);
  for (const side of ["r", "l"]) {
    const s = side === "r" ? 1 : -1;
    sine(`upper_arm_${side}`, "rotation", 1.5 * k * s, 0.25);
    sine(`forearm_${side}`, "rotation", 1.2 * k * s, 0.35);
  }
  if (rig.has("pupil_l")) {
    for (const e of ["l", "r"]) {
      b.key(`pupil_${e}`, "x", 0, 0).key(`pupil_${e}`, "x", d * 0.55, 0, "easeInOut").key(`pupil_${e}`, "x", d * 0.62, 2.5 * k, "easeInOut").key(`pupil_${e}`, "x", d * 0.85, 2.5 * k, "easeInOut").key(`pupil_${e}`, "x", d, 0);
    }
  }
  return b.build("Idle", d, true, { generator: "idle", params: { duration: d, intensity: k } });
}
function breathing(c, p = {}) {
  void c;
  const d = p.duration ?? 3.6;
  const k = p.intensity ?? 1;
  const b = new ClipBuilder();
  b.key("torso", "scaleY", 0, 1, "sineInOut").key("torso", "scaleY", d * 0.45, 1 + 0.015 * k, "sineInOut").key("torso", "scaleY", d, 1);
  b.key("neck", "y", 0, 0, "sineInOut").key("neck", "y", d * 0.45, -1 * k, "sineInOut").key("neck", "y", d, 0);
  return b.build("Breathing", d, true, { generator: "breathing", params: p }, true);
}
function blink(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 0.18;
  const b = new ClipBuilder();
  for (const e of ["l", "r"]) {
    if (!rig.has(`eye_${e}`)) continue;
    b.key(`eye_${e}`, "scaleY", 0, 1, "easeIn").key(`eye_${e}`, "scaleY", d * 0.4, 0.08, "step").key(`eye_${e}`, "scaleY", d * 0.55, 0.08, "easeOut").key(`eye_${e}`, "scaleY", d, 1);
    if (rig.has(`brow_${e}`)) b.key(`brow_${e}`, "y", 0, 0).key(`brow_${e}`, "y", d * 0.45, 1.5).key(`brow_${e}`, "y", d, 0);
  }
  return b.build("Blink", d, false, { generator: "blink", params: { duration: d } }, true);
}
function excited(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 1.9;
  const jumps = Math.max(1, Math.round(p.jumps ?? 2));
  const b = new ClipBuilder();
  const restR = rig.arm("r", rig.restDirs("r"));
  const restL = rig.arm("l", rig.restDirs("l"));
  const upR = rig.arm("r", { upper: 230, lower: 255, hand: 262 });
  const upL = rig.arm("l", { upper: 230, lower: 255, hand: 262 });
  const pumpR = rig.arm("r", { upper: 215, lower: 245, hand: 250 });
  const pumpL = rig.arm("l", { upper: 215, lower: 245, hand: 250 });
  const tA = 0.15 * d;
  armKeys(b, { ...restR, ...restL }, 0, "sineInOut");
  b.key("root", "y", 0, 0).key("root", "y", tA, 10, "easeOut");
  b.key("torso", "scaleY", 0, 1).key("torso", "scaleY", tA, 0.965, "easeOut");
  armKeys(b, { ...rig.arm("r", { upper: 118, lower: 140, hand: 150 }), ...rig.arm("l", { upper: 118, lower: 140, hand: 150 }) }, tA, "sineInOut");
  const span = (0.85 * d - tA) / jumps;
  for (let i = 0; i < jumps; i++) {
    const t0 = tA + i * span;
    b.key("root", "y", t0 + span * 0.45, -18, "easeIn").key("root", "y", t0 + span, i === jumps - 1 ? 0 : 4, "easeOut");
    b.key("torso", "scaleY", t0 + span * 0.45, 1.03, "easeInOut").key("torso", "scaleY", t0 + span, 0.985, "easeInOut");
    armKeys(b, { ...upR, ...upL }, t0 + span * 0.45, "backOut");
    armKeys(b, { ...pumpR, ...pumpL }, t0 + span * 0.9, "sineInOut");
  }
  armKeys(b, { ...restR, ...restL }, d, "easeInOut");
  b.key("root", "y", d, 0);
  b.key("torso", "scaleY", d, 1);
  b.key("head", "rotation", 0, 0).key("head", "rotation", d * 0.4, -3).key("head", "rotation", d * 0.7, 3).key("head", "rotation", d, 0);
  for (const s of ["r", "l"]) if (rig.slotHas(`hand_${s}`, "fist")) b.att(`hand_${s}`, 0, "open").att(`hand_${s}`, tA, "fist").att(`hand_${s}`, d * 0.92, "open");
  return b.build("Excited", d, false, { generator: "excited", params: { duration: d, jumps } });
}
function peekOut(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 1.7;
  const depth = p.depth ?? c.height * 0.8;
  const b = new ClipBuilder();
  b.key("root", "y", 0, depth, "easeOut").key("root", "y", 0.65 * d, -12, "sineInOut").key("root", "y", 0.85 * d, 3, "sineInOut").key("root", "y", d, 0);
  b.key("head", "rotation", 0, -8, "sineInOut").key("head", "rotation", 0.45 * d, 5, "sineInOut").key("head", "rotation", 0.75 * d, -2, "sineInOut").key("head", "rotation", d, 0);
  b.key("torso", "rotation", 0, 4, "sineInOut").key("torso", "rotation", 0.6 * d, -2, "sineInOut").key("torso", "rotation", d, 0);
  const push = (side) => rig.arm(side, { upper: 245, lower: 268, hand: 272 });
  const brace = (side) => rig.arm(side, { upper: 200, lower: 255, hand: 262 });
  const rest = (side) => rig.arm(side, rig.restDirs(side));
  armKeys(b, { ...push("r"), ...push("l") }, 0, "sineInOut");
  armKeys(b, { ...brace("r"), ...brace("l") }, 0.45 * d, "easeInOut");
  armKeys(b, { ...rest("r"), ...rest("l") }, 0.85 * d, "backOut");
  armKeys(b, { ...rest("r"), ...rest("l") }, d);
  for (const s of ["r", "l"]) if (rig.slotHas(`hand_${s}`, "open")) b.att(`hand_${s}`, 0, "open");
  b.event(0.65 * d, "emerged");
  return b.build("PeekOut", d, false, { generator: "peekOut", params: { duration: d, depth } });
}
function hide(c, p = {}) {
  const d = p.duration ?? 0.8;
  const depth = p.depth ?? c.height * 0.85;
  const b = new ClipBuilder();
  b.key("root", "y", 0, 0, "easeOut").key("root", "y", d * 0.2, -10, "easeIn").key("root", "y", d, depth);
  b.key("head", "rotation", 0, 0).key("head", "rotation", d * 0.3, -5);
  return b.build("Hide", d, false, { generator: "hide", params: { duration: d, depth } });
}
function look(c, p) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 0.6;
  const s = p.direction === "left" ? -1 : 1;
  const b = new ClipBuilder();
  b.key("head", "rotation", 0, 0).key("head", "rotation", d, 6 * s, "backOut");
  b.key("torso", "rotation", 0, 0).key("torso", "rotation", d, 1.5 * s, "sineInOut");
  for (const e of ["l", "r"]) if (rig.has(`pupil_${e}`)) b.key(`pupil_${e}`, "x", 0, 0).key(`pupil_${e}`, "x", d * 0.5, 5 * s, "easeOut");
  const name = p.direction === "left" ? "LookLeft" : "LookRight";
  return b.build(name, d, false, { generator: "look", params: p });
}
function thinking(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 1;
  const b = new ClipBuilder();
  const rest = rig.arm("l", rig.restDirs("l"));
  const chin = rig.arm("l", { upper: 120, lower: 235, hand: 260 });
  armKeys(b, rest, 0);
  armKeys(b, chin, d * 0.7, "backOut");
  armKeys(b, chin, d);
  if (rig.slotHas("hand_l", "fist")) b.att("hand_l", 0, "open").att("hand_l", d * 0.4, "fist");
  b.key("head", "rotation", 0, 0).key("head", "rotation", d * 0.7, -5, "sineInOut");
  for (const e of ["l", "r"]) if (rig.has(`pupil_${e}`)) b.key(`pupil_${e}`, "x", 0, 0).key(`pupil_${e}`, "x", d * 0.6, -3).key(`pupil_${e}`, "y", 0, 0).key(`pupil_${e}`, "y", d * 0.6, -3);
  return b.build("Thinking", d, false, { generator: "thinking", params: p });
}
function surprised(c, p = {}) {
  const rig = new RigInfo(c);
  const d = p.duration ?? 0.9;
  const b = new ClipBuilder();
  b.key("root", "y", 0, 0).key("root", "y", d * 0.25, -10, "easeOut").key("root", "y", d, 0, "sineInOut");
  b.key("head", "rotation", 0, 0).key("head", "rotation", d * 0.25, -3, "easeOut").key("head", "rotation", d, 0);
  for (const e of ["l", "r"]) if (rig.has(`eye_${e}`)) b.key(`eye_${e}`, "scaleY", 0, 1).key(`eye_${e}`, "scaleY", d * 0.25, 1.15, "easeOut").key(`eye_${e}`, "scaleY", d, 1.08);
  const out = (side) => rig.arm(side, { upper: 120, lower: 150, hand: 160 });
  const rest = (side) => rig.arm(side, rig.restDirs(side));
  armKeys(b, { ...rest("r"), ...rest("l") }, 0);
  armKeys(b, { ...out("r"), ...out("l") }, d * 0.3, "backOut");
  armKeys(b, { ...rest("r"), ...rest("l") }, d, "easeInOut");
  return b.build("Surprised", d, false, { generator: "surprised", params: p });
}
function gestureWobble(c, p = {}) {
  void c;
  const side = p.side ?? "r";
  const d = p.duration ?? 5;
  const k = (p.amount ?? 1) * (side === "r" ? 1 : -1);
  const b = new ClipBuilder();
  const ks = [
    [0, 0, 0, 0],
    [0.55, 0, 0, 0],
    [0.65, 2.5, 4, -8],
    [0.75, -1, -1.5, 6],
    [0.85, 0, 0, 0]
  ];
  for (const [t, u, f, h] of ks) {
    b.key(`upper_arm_${side}`, "rotation", t * d, u * k, "sineInOut");
    b.key(`forearm_${side}`, "rotation", t * d, f * k, "sineInOut");
    b.key(`hand_${side}`, "rotation", t * d, h * k, "sineInOut");
  }
  return b.build("PointWobble", d, true, { generator: "gestureWobble", params: p }, true);
}
var EXPRESSIONS = ["neutral", "happy", "curious", "excited", "surprised", "thinking", "confused", "sad"];
function expression(c, name) {
  const rig = new RigInfo(c);
  const b = new ClipBuilder();
  const table = {
    // brow: [l.y, l.rot, r.y, r.rot]
    neutral: { mouth: "rest", brow: [0, 0, 0, 0], eye: 1 },
    happy: { mouth: "smile", brow: [-3, 0, -3, 0], eye: 0.9 },
    curious: { mouth: "smile", brow: [0, 0, -7, 6], eye: 1.04 },
    excited: { mouth: "open", brow: [-6, 0, -6, 0], eye: 1.05 },
    surprised: { mouth: "O", brow: [-9, 0, -9, 0], eye: 1.12 },
    thinking: { mouth: "MBP", brow: [-5, -6, 2, 0], eye: 0.95 },
    confused: { mouth: "L", brow: [-6, -8, 2, -6], eye: 1 },
    sad: { mouth: "sad", brow: [-2, -10, -2, 10], eye: 0.88 }
  };
  const e = table[name];
  if (rig.hasSlot("mouth")) b.att("mouth", 0, rig.slotHas("mouth", e.mouth) ? e.mouth : "rest");
  if (rig.has("brow_l")) b.key("brow_l", "y", 0, e.brow[0]).key("brow_l", "rotation", 0, e.brow[1]);
  if (rig.has("brow_r")) b.key("brow_r", "y", 0, e.brow[2]).key("brow_r", "rotation", 0, e.brow[3]);
  for (const s of ["l", "r"]) if (rig.has(`eye_${s}`)) b.key(`eye_${s}`, "scaleY", 0, e.eye);
  return b.build(`Expr_${name}`, 0, true, { generator: "expression", params: { name } });
}
function standardClipSet(c) {
  const clips = [
    idle(c),
    breathing(c),
    blink(c),
    wave(c),
    point(c, { direction: "down", name: "PointDown" }),
    point(c, { direction: "down", mode: "hold", name: "PointHold" }),
    point(c, { direction: "left", name: "PointLeft" }),
    point(c, { direction: "right", name: "PointRight" }),
    excited(c),
    peekOut(c),
    hide(c),
    look(c, { direction: "left" }),
    look(c, { direction: "right" }),
    thinking(c),
    surprised(c),
    gestureWobble(c),
    ...EXPRESSIONS.map((e) => expression(c, e))
  ];
  return Object.fromEntries(clips.map((cl) => [cl.name, cl]));
}

// web-runtime/renderer.ts
var SVG_NS = "http://www.w3.org/2000/svg";
function el(tag, attrs = {}) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
var fmt = (m) => `matrix(${m.map((v) => +v.toFixed(4)).join(" ")})`;
var CharacterRenderer = class {
  constructor(character, baseUrl) {
    this.character = character;
    __publicField(this, "root");
    __publicField(this, "skeleton");
    __publicField(this, "slots", []);
    __publicField(this, "debug");
    this.skeleton = buildSkeleton(character);
    this.root = el("g", { class: "animatic-character" });
    const base = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    const ordered = [...character.slots].sort((a, b) => a.z - b.z);
    for (const s of ordered) {
      const group = el("g", { "data-slot": s.id });
      const images = /* @__PURE__ */ new Map();
      for (const [name, a] of Object.entries(s.attachments)) {
        const img = el("image", { href: base + a.src, x: a.x, y: a.y, width: a.width, height: a.height, "data-attachment": name });
        img.style.display = name === s.defaultAttachment ? "" : "none";
        group.appendChild(img);
        images.set(name, img);
      }
      this.root.appendChild(group);
      this.slots.push({ group, bone: s.bone, images, shown: s.defaultAttachment, defaultAttachment: s.defaultAttachment, opacity: 1, transform: "" });
    }
  }
  /** Resolve once every layer image has loaded (avoids a half-drawn first frame). */
  ready() {
    const urls = /* @__PURE__ */ new Set();
    for (const s of this.slots) for (const img of s.images.values()) urls.add(img.getAttribute("href"));
    return Promise.all(
      [...urls].map(
        (u) => new Promise((resolve) => {
          const i = new Image();
          i.onload = () => resolve();
          i.onerror = () => resolve();
          i.src = u;
        })
      )
    ).then(() => void 0);
  }
  apply(pose) {
    const world = computeWorld(this.skeleton, pose);
    const skin = skinMatrices(this.skeleton, world);
    for (let i = 0; i < this.slots.length; i++) {
      const node = this.slots[i];
      const id = node.group.dataset.slot;
      const want = id in pose.attachments ? pose.attachments[id] : node.defaultAttachment;
      if (want !== node.shown) {
        if (node.shown) node.images.get(node.shown).style.display = "none";
        if (want && node.images.has(want)) node.images.get(want).style.display = "";
        node.shown = want;
      }
      const t = fmt(skin.get(node.bone));
      if (t !== node.transform) {
        node.group.setAttribute("transform", t);
        node.transform = t;
      }
      const op = pose.opacity[id] ?? 1;
      if (op !== node.opacity) {
        node.group.setAttribute("opacity", String(op));
        node.opacity = op;
      }
    }
    if (this.debug) this.drawSkeleton(world);
    return world;
  }
  /** Toggle a bone overlay (pivots + hierarchy lines) — used by previews and the inspector. */
  showSkeleton(on) {
    if (on && !this.debug) {
      this.debug = el("g", { class: "animatic-skeleton", "pointer-events": "none" });
      this.root.appendChild(this.debug);
    } else if (!on && this.debug) {
      this.debug.remove();
      this.debug = void 0;
    }
  }
  drawSkeleton(world) {
    const g = this.debug;
    g.replaceChildren();
    for (const b of this.skeleton.order) {
      const w = world.get(b.id);
      if (b.parent) {
        const p = world.get(b.parent);
        g.appendChild(el("line", { x1: p[4], y1: p[5], x2: w[4], y2: w[5], stroke: "#ff2d75", "stroke-width": 2, opacity: 0.8 }));
      }
      g.appendChild(el("circle", { cx: w[4], cy: w[5], r: 4, fill: "#18e0ff", stroke: "#002", "stroke-width": 1 }));
    }
  }
};

// web-runtime/player.ts
var TRACK = { idle: 0, gesture: 1, expression: 2, overlay: 3, talk: 4, blink: 5 };
var CharacterPlayer = class {
  constructor(character, renderer, clips, opts = {}) {
    this.character = character;
    this.renderer = renderer;
    __publicField(this, "mixer");
    __publicField(this, "look", { x: 0, y: 0, tx: 0, ty: 0, enabled: false });
    __publicField(this, "hairSpring", new Spring(0, 90, 9));
    __publicField(this, "nextBlink", 2);
    __publicField(this, "elapsed", 0);
    __publicField(this, "lastPose", null);
    __publicField(this, "motionScale");
    __publicField(this, "blinkEnabled");
    this.mixer = new Mixer(clips);
    this.motionScale = opts.motionScale ?? 1;
    this.blinkEnabled = opts.blink ?? true;
  }
  addClip(clip) {
    this.mixer.clips[clip.name] = clip;
  }
  /** Normalized look direction, -1..1 on each axis (null disables tracking). */
  lookAt(dir) {
    if (!dir) {
      this.look.enabled = false;
      this.look.tx = 0;
      this.look.ty = 0;
      return;
    }
    this.look.enabled = true;
    this.look.tx = clamp(dir.x, -1, 1);
    this.look.ty = clamp(dir.y, -1, 1);
  }
  update(dt) {
    this.elapsed += dt;
    if (this.blinkEnabled && this.mixer.has("Blink")) {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.mixer.play(TRACK.blink, "Blink", { mix: 0 });
        this.nextBlink = Math.random() < 0.15 ? 0.25 : 2 + Math.random() * 4;
      }
    }
    const events = this.mixer.update(dt);
    const pose = this.mixer.pose();
    this.applyProcedural(pose, dt);
    this.renderer.apply(pose);
    this.lastPose = pose;
    return events;
  }
  /** Deterministic render of a clip frame (preview/QA): no randomness, no procedural noise. */
  renderClipFrame(clipName, time, base) {
    const m = new Mixer(this.mixer.clips);
    if (base) m.play(TRACK.idle, base);
    m.play(TRACK.gesture, clipName, { hold: true, mix: 0 });
    if (base) m.seek(TRACK.idle, time);
    m.seek(TRACK.gesture, time);
    const pose = m.pose();
    this.renderer.apply(pose);
    this.lastPose = pose;
    return pose;
  }
  applyProcedural(pose, dt) {
    const k = this.motionScale;
    const L = this.look;
    L.x = damp(L.x, L.enabled ? L.tx : 0, 6, dt);
    L.y = damp(L.y, L.enabled ? L.ty : 0, 6, dt);
    const add = (key, v) => {
      pose.channels[key] = (pose.channels[key] ?? 0) + v;
    };
    add("pupil_l.x", L.x * 4.5);
    add("pupil_r.x", L.x * 4.5);
    add("pupil_l.y", L.y * 3);
    add("pupil_r.y", L.y * 3);
    add("head.rotation", L.x * 6 * k - L.y * 0 * k);
    add("neck.y", L.y * 1.5 * k);
    add("torso.rotation", L.x * 1.2 * k);
    const headRot = pose.channels["head.rotation"] ?? 0;
    const lagged = this.hairSpring.step(headRot, dt);
    add("hair.rotation", clamp((lagged - headRot) * 0.9, -6, 6));
  }
};

// web-runtime/effects.ts
var ScreenBreakEffect = class {
  constructor(geometry, opts = {}) {
    this.geometry = geometry;
    this.opts = opts;
    __publicField(this, "group");
    __publicField(this, "rays", []);
    __publicField(this, "rings", []);
    __publicField(this, "hole");
    __publicField(this, "cracks");
    __publicField(this, "flash");
    __publicField(this, "particles", []);
    __publicField(this, "t", 0);
    __publicField(this, "broke", false);
    __publicField(this, "done", false);
    __publicField(this, "rnd");
    __publicField(this, "duration");
    this.duration = opts.duration ?? 1.4;
    this.rnd = seededRandom(opts.seed ?? geometry.seed + 1);
    this.group = el("g", { class: "animatic-screen-break", "pointer-events": "none" });
    const defs = el("defs");
    const grad = el("radialGradient", { id: `hole-grad-${geometry.seed}`, cx: "50%", cy: "40%", r: "65%" });
    grad.append(el("stop", { offset: "0%", "stop-color": "#1c2340" }), el("stop", { offset: "70%", "stop-color": "#0a0d1a" }), el("stop", { offset: "100%", "stop-color": "#04050b" }));
    defs.appendChild(grad);
    const mask = el("mask", { id: `hole-mask-${geometry.seed}`, maskUnits: "userSpaceOnUse", x: -5e3, y: -5e3, width: 1e4, height: 1e4 });
    mask.append(el("rect", { x: -5e3, y: -5e3, width: 1e4, height: 1e4, fill: "#fff" }), el("path", { d: polygonPath(geometry.hole), fill: "#000" }));
    defs.appendChild(mask);
    this.group.appendChild(defs);
    this.hole = el("g", { opacity: 0 });
    this.hole.append(
      el("path", { d: polygonPath(geometry.hole), fill: `url(#hole-grad-${geometry.seed})` }),
      el("path", { d: polygonPath(geometry.hole), fill: "none", stroke: "#ffffff", "stroke-opacity": 0.55, "stroke-width": 2.5, "stroke-linejoin": "round" }),
      el("path", { d: polygonPath(geometry.hole), fill: "none", stroke: "#000", "stroke-opacity": 0.35, "stroke-width": 8, transform: "translate(0 3)" })
    );
    this.group.appendChild(this.hole);
    const crackGroup = el("g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
    const addLine = (pts, list, width) => {
      const len = pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
      const shadow = el("path", { d: polylinePath(pts), stroke: "#141a2a", "stroke-width": width + 1.2, "stroke-opacity": 0.85 });
      const hi = el("path", { d: polylinePath(pts), stroke: "#ffffff", "stroke-width": width * 0.45, "stroke-opacity": 0.9, transform: "translate(0.8 0.8)" });
      for (const p of [shadow, hi]) {
        p.setAttribute("stroke-dasharray", `${len} ${len}`);
        p.setAttribute("stroke-dashoffset", String(len));
        p.dataset.len = String(len);
        crackGroup.appendChild(p);
        list.push(p);
      }
    };
    geometry.rays.forEach((r) => addLine(r, this.rays, 2));
    geometry.branches.forEach((r) => addLine(r, this.rays, 1.4));
    geometry.rings.forEach((r) => addLine(r, this.rings, 1.5));
    this.group.appendChild(crackGroup);
    this.cracks = crackGroup;
    this.flash = el("circle", { cx: geometry.center[0], cy: geometry.center[1], r: 4, fill: "#fff", opacity: 0 });
    this.group.appendChild(this.flash);
    if (opts.reducedMotion) this.finishInstantly();
  }
  get finished() {
    return this.done;
  }
  /** Show the final state (open hole, cracks drawn) without motion. */
  finishInstantly() {
    for (const p of [...this.rays, ...this.rings]) p.setAttribute("stroke-dashoffset", "0");
    this.hole.setAttribute("opacity", "1");
    this.cracks.setAttribute("mask", `url(#hole-mask-${this.geometry.seed})`);
    this.broke = true;
    this.t = this.duration;
    if (!this.done) {
      this.done = true;
      queueMicrotask(() => this.opts.onComplete?.());
    }
  }
  update(dt) {
    if (this.opts.reducedMotion) return;
    this.t += dt;
    const t = this.t;
    const D = this.duration;
    const grow = (p, amount) => {
      const len = Number(p.dataset.len);
      p.setAttribute("stroke-dashoffset", String(len * (1 - Math.min(1, Math.max(0, amount)))));
    };
    const p1 = Math.min(1, t / (0.3 * D));
    const p2 = Math.min(1, Math.max(0, (t - 0.3 * D) / (0.25 * D)));
    this.rays.forEach((p) => grow(p, 0.35 * easeOut(p1) + 0.65 * easeOut(p2)));
    this.rings.forEach((p) => grow(p, easeOut(p2)));
    const f = t / (0.25 * D);
    this.flash.setAttribute("r", String(6 + 90 * Math.min(1, f)));
    this.flash.setAttribute("opacity", String(Math.max(0, 0.7 * (1 - f))));
    if (this.opts.shakeTarget) {
      const s = t < 0.65 * D ? (t < 0.08 * D || t > 0.55 * D && t < 0.65 * D ? 6 : 1.5) * (1 - t / D) : 0;
      const x = (this.rnd() - 0.5) * s;
      const y = (this.rnd() - 0.5) * s;
      const target = this.opts.shakeTarget;
      if (target instanceof HTMLElement) target.style.transform = s ? `translate(${x}px, ${y}px)` : "";
      else target.setAttribute("transform", s ? `translate(${x} ${y})` : "");
    }
    if (!this.broke && t >= 0.55 * D) this.breakOpen();
    if (this.broke) this.hole.setAttribute("opacity", String(Math.min(1, (t - 0.55 * D) / (0.08 * D))));
    this.stepParticles(dt);
    if (!this.done && t >= D) {
      this.done = true;
      this.opts.onComplete?.();
    }
  }
  breakOpen() {
    this.broke = true;
    this.cracks.setAttribute("mask", `url(#hole-mask-${this.geometry.seed})`);
    const [cx, cy] = this.geometry.center;
    for (const s of this.geometry.shards) {
      const pts = s.points.map((p) => [p[0] - s.centroid[0], p[1] - s.centroid[1]]);
      const node = el("path", { d: polygonPath(pts), fill: "#eef3ff", "fill-opacity": 0.9, stroke: "#1b2133", "stroke-width": 1.5, "stroke-linejoin": "round" });
      const dx = s.centroid[0] - cx;
      const dy = s.centroid[1] - cy;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 160 + this.rnd() * 220;
      this.spawn(node, s.centroid[0], s.centroid[1], dx / d * speed, dy / d * speed - 140, (this.rnd() - 0.5) * 720, 1.1 + this.rnd() * 0.5, 0.6, 900, 0);
    }
    for (let i = 0; i < 26; i++) {
      const a = this.rnd() * Math.PI * 2;
      const sz = 2 + this.rnd() * 5;
      const node = el("rect", { x: -sz / 2, y: -sz / 2, width: sz, height: sz * (0.5 + this.rnd()), fill: this.rnd() < 0.5 ? "#dfe6f5" : "#3a4256" });
      const sp = 220 + this.rnd() * 320;
      this.spawn(node, cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 120, (this.rnd() - 0.5) * 1080, 0.8 + this.rnd() * 0.6, 0.8, 1100, 0);
    }
    for (let i = 0; i < 16; i++) {
      const a = this.rnd() * Math.PI * 2;
      const r = 8 + this.rnd() * 14;
      const node = el("circle", { r, fill: "#b9bfcc", "fill-opacity": 0.35 });
      const sp = 40 + this.rnd() * 90;
      const p = this.geometry.hole[Math.floor(this.rnd() * this.geometry.hole.length)];
      this.spawn(node, p[0], p[1], Math.cos(a) * sp, Math.sin(a) * sp - 30, 0, 1.2 + this.rnd() * 0.8, 2.2, -20, 1.6);
    }
  }
  spawn(node, x, y, vx, vy, vr, life, drag, gravity, grow) {
    this.group.appendChild(node);
    this.particles.push({ node, x, y, vx, vy, rot: 0, vr, life, maxLife: life, drag, gravity, ox: x, oy: y, grow });
  }
  stepParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vx *= Math.exp(-p.drag * dt);
      p.vy = p.vy * Math.exp(-p.drag * dt) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const a = Math.max(0, p.life / p.maxLife);
      const sc = 1 + p.grow * (1 - a);
      p.node.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
      p.node.setAttribute("opacity", a.toFixed(3));
    }
    const dead = this.particles.filter((p) => p.life <= 0);
    for (const p of dead) p.node.remove();
    this.particles = this.particles.filter((p) => p.life > 0);
  }
  /** Mask region the character may occupy: the opening plus everything above `aboveY`. */
  buildClipPath(id, aboveY, width) {
    const clip = el("clipPath", { id });
    clip.append(el("path", { d: polygonPath(this.geometry.hole) }), el("rect", { x: -width, y: -1e4, width: width * 3, height: 1e4 + aboveY }));
    return clip;
  }
  destroy() {
    this.group.remove();
    if (this.opts.shakeTarget instanceof HTMLElement) this.opts.shakeTarget.style.transform = "";
    this.particles = [];
  }
};
var easeOut = (t) => 1 - Math.pow(1 - t, 3);

// web-runtime/dialogue-ui.ts
var DialogueBubble = class {
  constructor(cb, charsPerSecond = 28) {
    this.cb = cb;
    this.charsPerSecond = charsPerSecond;
    __publicField(this, "root");
    __publicField(this, "body");
    __publicField(this, "segments", []);
    __publicField(this, "times", []);
    __publicField(this, "t", 0);
    __publicField(this, "hold", 0);
    __publicField(this, "line", null);
    __publicField(this, "typingDone", false);
    __publicField(this, "ended", false);
    __publicField(this, "typingDuration", 0);
    this.root = document.createElement("div");
    this.root.className = "animatic-bubble";
    this.root.setAttribute("role", "status");
    this.root.setAttribute("aria-live", "polite");
    this.root.dataset.visible = "false";
    this.body = document.createElement("div");
    this.body.className = "animatic-bubble__text";
    this.root.appendChild(this.body);
    if (cb.onDismiss) {
      const close = document.createElement("button");
      close.className = "animatic-bubble__close";
      close.type = "button";
      close.setAttribute("aria-label", "Dismiss");
      close.textContent = "\xD7";
      close.addEventListener("click", (e) => {
        e.stopPropagation();
        cb.onDismiss?.();
      });
      this.root.appendChild(close);
    }
  }
  show(line, opts = {}) {
    const text = opts.locale && line.i18n?.[opts.locale] || line.text;
    this.line = line;
    this.t = 0;
    this.hold = 0;
    this.ended = false;
    this.typingDone = false;
    this.body.replaceChildren();
    this.segments = [];
    const { chars, duration } = textTiming(text, this.charsPerSecond);
    this.times = chars.map((c) => c.t);
    this.typingDuration = duration;
    const ranges = [];
    for (const l of line.links ?? []) {
      const i = text.indexOf(l.text);
      if (i >= 0) ranges.push({ start: i, end: i + l.text.length, id: l.id });
    }
    ranges.sort((a, b) => a.start - b.start);
    let pos = 0;
    const pieces = [];
    for (const r of ranges) {
      if (r.start > pos) pieces.push({ text: text.slice(pos, r.start), start: pos });
      pieces.push({ text: text.slice(r.start, r.end), start: r.start, id: r.id });
      pos = r.end;
    }
    if (pos < text.length) pieces.push({ text: text.slice(pos), start: pos });
    for (const p of pieces) {
      const shown = document.createElement("span");
      const hidden = document.createElement("span");
      hidden.className = "animatic-bubble__hidden";
      hidden.setAttribute("aria-hidden", "true");
      if (p.id) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "animatic-link";
        btn.dataset.link = p.id;
        btn.append(shown, hidden);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.cb.onLink(p.id);
        });
        this.body.appendChild(btn);
        this.segments.push({ shown, hidden, text: p.text, start: p.start, link: btn });
      } else {
        this.body.append(shown, hidden);
        this.segments.push({ shown, hidden, text: p.text, start: p.start });
      }
    }
    this.root.setAttribute("aria-label", text);
    this.root.dataset.visible = "true";
    this.root.dataset.line = line.id;
    this.reveal(opts.instant ? text.length : 0);
    if (opts.instant) {
      this.t = duration;
      this.typingDone = true;
    }
  }
  hide() {
    this.line = null;
    this.root.dataset.visible = "false";
    delete this.root.dataset.line;
  }
  /** Returns "end" once the line is finished (typed + hold), unless it waits for interaction. */
  update(dt) {
    if (!this.line || this.ended) return null;
    if (!this.typingDone) {
      this.t += dt;
      let n = 0;
      while (n < this.times.length && this.times[n] <= this.t) n++;
      this.reveal(n);
      if (this.t >= this.typingDuration) this.typingDone = true;
      return null;
    }
    if (this.line.waitForInteraction) return null;
    this.hold += dt * 1e3;
    if (this.hold >= (this.line.duration ?? 1200)) {
      this.ended = true;
      return "end";
    }
    return null;
  }
  /** Screen rect of a link button (for IK pointing). */
  linkRect(id) {
    const s = this.segments.find((x) => x.link && (!id || x.link.dataset.link === id));
    return s?.link ? s.link.getBoundingClientRect() : null;
  }
  reveal(n) {
    for (const s of this.segments) {
      const k = Math.max(0, Math.min(s.text.length, n - s.start));
      s.shown.textContent = s.text.slice(0, k);
      s.hidden.textContent = s.text.slice(k);
      if (s.link) s.link.dataset.revealed = k > 0 ? "true" : "false";
    }
  }
};
var BUBBLE_CSS = `
.animatic-bubble{position:absolute;box-sizing:border-box;padding:.75em 2em .8em 1em;background:#fff;color:#1d2230;border-radius:1.1em;
  font:600 clamp(13px,1.05em,18px)/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 10px 30px rgba(20,25,45,.22),0 0 0 2px #1d2230;
  transform-origin:90% 100%;transition:opacity .22s ease,transform .28s cubic-bezier(.2,1.4,.4,1);pointer-events:auto}
.animatic-bubble[data-visible=false]{opacity:0;transform:scale(.85) translateY(6px);pointer-events:none}
.animatic-bubble[data-visible=true]{opacity:1;transform:none}
.animatic-bubble::after{content:"";position:absolute;right:-12px;bottom:22%;border:9px solid transparent;border-left:14px solid #1d2230}
.animatic-bubble::before{content:"";position:absolute;right:-8px;bottom:calc(22% + 2px);border:7px solid transparent;border-left:11px solid #fff;z-index:1}
.animatic-bubble__hidden{visibility:hidden}
.animatic-bubble__close{position:absolute;top:.25em;right:.35em;border:0;background:none;font-size:1.1em;line-height:1;color:#7a8194;cursor:pointer;padding:.2em .35em}
.animatic-link{all:unset;cursor:pointer;color:#5b3cf5;border-radius:.2em}
.animatic-link>span:first-child{background:linear-gradient(transparent 60%,#ffe36e 60%)}
.animatic-link[data-revealed=true]{animation:animatic-pulse 1.6s ease-in-out infinite 0.6s}
.animatic-link:focus-visible{outline:2px solid #5b3cf5;outline-offset:2px}
@keyframes animatic-pulse{0%,100%{background-size:100% 100%}50%{filter:brightness(1.08)}}
@media (prefers-reduced-motion: reduce){.animatic-bubble{transition:opacity .15s linear}.animatic-link{animation:none!important}}
`;

// web-runtime/mascot.ts
var REDUCED_SKIP = /* @__PURE__ */ new Set(["PeekOut", "Hide", "Excited", "Surprised"]);
var MascotController = class {
  constructor(opts) {
    this.opts = opts;
    __publicField(this, "sm");
    __publicField(this, "player");
    __publicField(this, "bubble");
    __publicField(this, "svg");
    __publicField(this, "stage");
    __publicField(this, "wrap");
    __publicField(this, "shake");
    __publicField(this, "charGroup");
    __publicField(this, "effect", null);
    __publicField(this, "raf", 0);
    __publicField(this, "last", 0);
    __publicField(this, "paused", false);
    __publicField(this, "offscreen", false);
    __publicField(this, "destroyed", false);
    __publicField(this, "pendingEnd", null);
    __publicField(this, "gestureToken", -1);
    __publicField(this, "pointer", null);
    __publicField(this, "cleanups", []);
    __publicField(this, "frameTimes", []);
    __publicField(this, "seed");
    __publicField(this, "reducedMotion");
    __publicField(this, "tracking");
    __publicField(this, "root");
    const { character, stateMachine } = opts;
    this.stage = stateMachine.stage ?? {
      width: character.width,
      height: character.height,
      character: { x: 0, y: 0, scale: 1 },
      bubble: { x: 0, y: 0, width: character.width * 0.6 }
    };
    const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    this.reducedMotion = opts.reducedMotion === "auto" || opts.reducedMotion === void 0 ? Boolean(mq?.matches) : opts.reducedMotion;
    const hoverCapable = typeof matchMedia === "function" ? matchMedia("(hover: hover) and (pointer: fine)").matches : true;
    this.tracking = (opts.cursorTracking ?? true) && hoverCapable && !this.reducedMotion && opts.quality !== "low";
    this.seed = stateMachine.stage?.hole?.seed ?? 1;
    injectCss();
    this.root = document.createElement("div");
    this.root.className = "animatic-mascot";
    this.root.style.cssText = `position:relative;width:100%;aspect-ratio:${this.stage.width}/${this.stage.height};`;
    this.root.dataset.reducedMotion = String(this.reducedMotion);
    this.root.dataset.tracking = String(this.tracking);
    opts.container.appendChild(this.root);
    this.svg = el("svg", { viewBox: `0 0 ${this.stage.width} ${this.stage.height}`, class: "animatic-stage" });
    this.svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none";
    this.shake = el("g");
    this.svg.appendChild(this.shake);
    this.root.appendChild(this.svg);
    const renderer = new CharacterRenderer(character, opts.assetBaseUrl);
    const clips = { ...character.clips ?? {} };
    this.player = new CharacterPlayer(character, renderer, clips, { motionScale: this.reducedMotion ? 0.3 : 1 });
    this.wrap = el("g", { class: "animatic-character-wrap" });
    this.charGroup = el("g", {
      transform: `translate(${this.stage.character.x} ${this.stage.character.y}) scale(${this.stage.character.scale})`,
      tabindex: 0,
      role: "button",
      "aria-label": `${character.name}, interactive character`
    });
    this.charGroup.style.pointerEvents = "visiblePainted";
    this.charGroup.style.cursor = "pointer";
    this.charGroup.style.outline = "none";
    this.charGroup.appendChild(renderer.root);
    this.wrap.appendChild(this.charGroup);
    this.shake.appendChild(this.wrap);
    this.setVisible(false);
    this.bubble = new DialogueBubble({
      onLink: (id) => {
        this.emit({ type: "link", id });
        this.sm.send({ type: "ON_LINK", link: id });
        this.sm.send({ type: "ON_CLICK" });
      },
      onDismiss: () => this.sm.send({ type: "ON_DISMISS" })
    });
    const b = this.stage.bubble;
    Object.assign(this.bubble.root.style, {
      left: `${b.x / this.stage.width * 100}%`,
      top: `${b.y / this.stage.height * 100}%`,
      width: `${b.width / this.stage.width * 100}%`
    });
    this.root.appendChild(this.bubble.root);
    this.sm = new StateMachine(stateMachine);
    if (opts.initialState && stateMachine.states[opts.initialState]) this.sm.state = opts.initialState;
    this.sm.onEnter((name, def, token) => this.enter(name, def, token));
    this.bindInput();
  }
  /** Load images, enter the initial state and start the loop. */
  async start() {
    await this.player.renderer.ready();
    if (this.destroyed) return;
    this.player.update(0);
    this.root.dataset.ready = "true";
    this.emit({ type: "ready" });
    const initial = this.opts.initialState ?? this.sm.def.initial;
    this.sm.state = initial;
    this.enter(initial, this.sm.def.states[initial], this.sm.token);
    this.sm.send({ type: "ON_INIT" });
    this.last = performance.now();
    const loop = (now) => {
      if (this.destroyed) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1e3);
      this.last = now;
      if (this.paused || this.offscreen) return;
      const t0 = performance.now();
      this.tick(dt);
      this.frameTimes.push(performance.now() - t0);
      if (this.frameTimes.length > 240) this.frameTimes.shift();
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** Advance everything by dt seconds (also usable for deterministic stepping in tests). */
  tick(dt) {
    if (this.tracking && this.pointer) {
      const r = this.charGroup.getBoundingClientRect();
      if (r.width > 0) {
        const hx = r.left + r.width * 0.5;
        const hy = r.top + r.height * 0.3;
        this.player.lookAt({ x: (this.pointer.x - hx) / (innerWidth * 0.5), y: (this.pointer.y - hy) / (innerHeight * 0.5) });
      }
    }
    const events = this.player.update(dt);
    for (const e of events) {
      if (e.name === "complete" && e.track === TRACK.gesture && e.token === this.gestureToken) {
        this.sm.send({ type: "ON_ANIMATION_END", token: this.sm.token });
      }
    }
    if (this.pendingEnd) {
      this.pendingEnd.at -= dt;
      if (this.pendingEnd.at <= 0) {
        const tok = this.pendingEnd.token;
        this.pendingEnd = null;
        this.sm.send({ type: "ON_ANIMATION_END", token: tok });
      }
    }
    if (this.bubble.update(dt) === "end") {
      this.emit({ type: "dialogue", id: this.bubble.line.id, phase: "end" });
      this.sm.send({ type: "ON_DIALOGUE_END", token: this.sm.token });
    }
    if (this.effect && this.opts.quality !== "low") this.effect.update(dt);
    else if (this.effect && !this.effect.finished) this.effect.finishInstantly();
    this.sm.update(dt);
  }
  send(type, extra = {}) {
    return this.sm.send({ type, ...extra });
  }
  get state() {
    return this.sm.state;
  }
  pause() {
    this.paused = true;
  }
  resume() {
    this.paused = false;
    this.last = performance.now();
  }
  /** Measured per-frame update cost (ms) — not a guarantee of FPS. */
  stats() {
    const s = [...this.frameTimes].sort((a, b) => a - b);
    const p = (q) => s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
    return { samples: s.length, medianMs: +p(0.5).toFixed(3), p95Ms: +p(0.95).toFixed(3), maxMs: +p(1).toFixed(3) };
  }
  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    for (const c of this.cleanups) c();
    this.effect?.destroy();
    this.root.remove();
  }
  // ------------------------------------------------------------------ internals
  emit(e) {
    this.opts.onEvent?.(e);
  }
  setVisible(v) {
    this.wrap.style.display = v ? "" : "none";
  }
  enter(name, def, token) {
    const prev = this.sm.history[this.sm.history.length - 1];
    this.root.dataset.state = name;
    this.emit({ type: "state", state: name, from: prev?.from ?? null, event: prev?.event ?? null });
    this.pendingEnd = null;
    const p = this.player;
    const m = p.mixer;
    if (def.visible !== void 0) this.setVisible(def.visible);
    if (def.visible === false) {
      m.stop(TRACK.gesture, 0);
      m.stop(TRACK.overlay, 0);
      m.stop(TRACK.talk, 0);
    }
    if (!m.current(TRACK.idle) && m.has("Idle")) m.play(TRACK.idle, "Idle", { mix: 0 });
    if (def.effect === "screenBreak") this.startScreenBreak(token);
    if (def.expression && m.has(`Expr_${def.expression}`)) m.play(TRACK.expression, `Expr_${def.expression}`, { mix: 0.25 });
    if (def.additive === null) m.stop(TRACK.overlay, 0.4);
    else if (def.additive && m.has(def.additive)) m.play(TRACK.overlay, def.additive, { mix: 0.4 });
    if (def.dialogue === "clear") this.bubble.hide();
    else if (def.dialogue) {
      const line = this.sm.def.dialogue.find((d) => d.id === def.dialogue);
      if (line) {
        this.bubble.show(line, { instant: this.reducedMotion, locale: this.opts.locale });
        this.emit({ type: "dialogue", id: line.id, phase: "start" });
        if (!this.reducedMotion && this.bubble.typingDuration > 0) {
          const talk = generateTalkClip(this.opts.locale && line.i18n?.[this.opts.locale] ? line.i18n[this.opts.locale] : line.text, { charsPerSecond: this.bubble.charsPerSecond, restAttachment: "smile" });
          talk.name = `Talk_${line.id}`;
          p.addClip(talk);
          m.play(TRACK.talk, talk.name, { mix: 0.05 });
        }
      }
    }
    if (def.clip === null) {
      m.stop(TRACK.gesture, def.mix ?? 0.35);
    } else if (def.clip !== void 0 || def.pointAt) {
      let clipName = def.clip ?? void 0;
      if (def.pointAt === "dialogue-link") {
        const dyn = this.pointAtLinkClip();
        if (dyn) {
          p.addClip(dyn);
          clipName = dyn.name;
        }
      }
      if (clipName && m.has(clipName)) {
        if (this.reducedMotion && REDUCED_SKIP.has(clipName)) {
          m.stop(TRACK.gesture, 0);
          this.fadeIn();
          this.pendingEnd = { token, at: 0.3 };
        } else {
          this.gestureToken = m.play(TRACK.gesture, clipName, { mix: def.mix ?? 0.3, hold: def.hold ?? false });
        }
      } else if (clipName) {
        this.pendingEnd = { token, at: 0 };
      }
    }
    for (const ev of def.emit ?? []) this.emit({ type: "app", name: ev });
  }
  fadeIn() {
    this.wrap.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
  }
  startScreenBreak(token) {
    const hole = this.stage.hole;
    if (!hole) {
      queueMicrotask(() => this.sm.send({ type: "ON_EFFECT_END", token }));
      return;
    }
    this.effect?.destroy();
    const geometry = generateCrack({ seed: this.seed++, center: hole.center, holeRadius: hole.holeRadius, crackRadius: hole.crackRadius, rays: hole.rays, aspect: hole.aspect });
    this.effect = new ScreenBreakEffect(geometry, {
      reducedMotion: this.reducedMotion,
      shakeTarget: this.opts.quality === "low" ? void 0 : this.shake,
      onComplete: () => this.sm.send({ type: "ON_EFFECT_END", token })
    });
    this.shake.insertBefore(this.effect.group, this.wrap);
    const old = this.svg.querySelector("defs.animatic-clip");
    old?.remove();
    const defs = el("defs", { class: "animatic-clip" });
    const id = `animatic-hole-${Math.random().toString(36).slice(2, 8)}`;
    defs.appendChild(this.effect.buildClipPath(id, this.stage.clipAboveY ?? hole.center[1], this.stage.width));
    this.svg.insertBefore(defs, this.shake);
    this.wrap.setAttribute("clip-path", `url(#${id})`);
  }
  /** Build a two-bone-IK pointing clip aimed at the current dialogue link. */
  pointAtLinkClip() {
    const rect = this.bubble.linkRect();
    const ctm = this.charGroup.getScreenCTM();
    if (!rect || !ctm || rect.width === 0) return null;
    const inv = ctm.inverse();
    const L = new DOMPoint(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5).matrixTransform(inv);
    const bubble = this.bubble.root.getBoundingClientRect();
    const edgeX = new DOMPoint(bubble.right, 0).matrixTransform(inv).x;
    const rig = new presets_exports.RigInfo(this.opts.character);
    const S = rig.bone("upper_arm_r").pivot;
    const maxReach = rig.length("upper_arm_r") + rig.length("forearm_r");
    const handLen = rig.length("hand_r") || 40;
    const dx = L.x - S[0];
    const dy = L.y - S[1];
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const tEdge = ux < -1e-3 ? (edgeX - S[0]) / ux : d;
    const reach = Math.min(0.97 * maxReach, Math.max(0.7 * maxReach, Math.min(d, tEdge) - handLen - 6));
    const pt = { x: S[0] + ux * reach, y: S[1] + uy * reach };
    const clip = presets_exports.pointAt(this.opts.character, [pt.x, pt.y], { side: "r", name: "PointAtLink" });
    return clip;
  }
  bindInput() {
    const onMove = (e) => {
      if (e.pointerType === "mouse") this.pointer = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      this.pointer = null;
      this.player.lookAt(null);
    };
    const onClick = (e) => {
      e.stopPropagation();
      this.sm.send({ type: "ON_CLICK" });
    };
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.sm.send({ type: "ON_CLICK" });
      }
    };
    const onHover = () => this.sm.send({ type: "ON_HOVER" });
    let scrollQueued = false;
    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        this.sm.send({ type: "ON_SCROLL" });
      });
    };
    const onVis = () => document.hidden ? this.pause() : this.resume();
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    this.charGroup.addEventListener("click", onClick);
    this.charGroup.addEventListener("keydown", onKey);
    this.charGroup.addEventListener("pointerenter", onHover);
    this.cleanups.push(() => {
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    });
    if (this.opts.pauseOffscreen !== false && typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver((entries) => {
        this.offscreen = !entries.some((e) => e.isIntersecting);
        this.root.dataset.offscreen = String(this.offscreen);
        if (!this.offscreen) this.last = performance.now();
      });
      io.observe(this.root);
      this.cleanups.push(() => io.disconnect());
    }
  }
};
var cssInjected = false;
function injectCss() {
  if (cssInjected || typeof document === "undefined") return;
  cssInjected = true;
  const style = document.createElement("style");
  style.dataset.animatic = "true";
  style.textContent = BUBBLE_CSS;
  document.head.appendChild(style);
}

// web-runtime/index.ts
async function loadMascotAssets(characterUrl, stateMachineUrl) {
  const [c, s] = await Promise.all([fetch(characterUrl).then((r) => r.json()), fetch(stateMachineUrl).then((r) => r.json())]);
  const character = CharacterSchema.parse(c);
  const stateMachine = { ...StateMachineSchema.parse(s), stage: s.stage };
  const assetBaseUrl = new URL(".", new URL(characterUrl, location.href)).href;
  return { character, stateMachine, assetBaseUrl };
}

// react/AnimatedCharacter.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var AnimatedCharacter = forwardRef(function AnimatedCharacter2(props, ref) {
  const host = useRef(null);
  const controller = useRef(null);
  const onEvent = useRef(props.onEvent);
  onEvent.current = props.onEvent;
  const [near, setNear] = useState(false);
  const [error, setError] = useState(null);
  useImperativeHandle(ref, () => ({
    send: (event, extra) => controller.current?.send(event, extra) ?? false,
    get state() {
      return controller.current?.state ?? null;
    },
    get controller() {
      return controller.current;
    }
  }));
  useEffect(() => {
    const el2 = host.current;
    if (!el2) return;
    if (typeof IntersectionObserver !== "function") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: props.lazyMargin ?? "200px" });
    io.observe(el2);
    return () => io.disconnect();
  }, [props.lazyMargin]);
  useEffect(() => {
    if (!near || !host.current) return;
    let cancelled = false;
    let c = null;
    loadMascotAssets(props.character, props.stateMachine).then(({ character, stateMachine, assetBaseUrl }) => {
      if (cancelled || !host.current) return;
      c = new MascotController({
        container: host.current,
        character,
        stateMachine,
        assetBaseUrl,
        initialState: props.initialState,
        reducedMotion: props.reducedMotion ?? "auto",
        cursorTracking: props.cursorTracking,
        quality: props.quality,
        locale: props.locale,
        onEvent: (e) => onEvent.current?.(e)
      });
      controller.current = c;
      return c.start();
    }).catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
      c?.destroy();
      controller.current = null;
    };
  }, [near, props.character, props.stateMachine, props.initialState, props.reducedMotion, props.cursorTracking, props.quality, props.locale]);
  return /* @__PURE__ */ jsx("div", { ref: host, className: props.className, style: props.style, "data-animatic-error": error ?? void 0, children: error ? /* @__PURE__ */ jsxs("span", { role: "alert", children: [
    "Character failed to load: ",
    error
  ] }) : null });
});
export {
  AnimatedCharacter,
  TRACK
};
