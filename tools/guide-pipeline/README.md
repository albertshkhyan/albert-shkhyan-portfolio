# Guide character pipeline

Everything needed to rebuild the animated guide (bottom-right, points at the portfolio links
button) from the original artwork. Output: `public/animatic/albert-guide/` (what the site ships)
and the vendored runtime `src/vendor/animatic/animatic-runtime.js`.

```
tools/guide-pipeline/source/guide-original.png   source artwork (bubble baked in; not shipped)
        │ scripts/cut.py            OpenCV masks + inpainting → 17 rig layers + layers.json
        │ scripts/cleanup_layers.py dark-theme cleanup (grey wall shading, specks)
        │ scripts/closed_mouth.py   closed smile / rest / MBP mouths, same box as the grin
        │ scripts/wave_hand.py      open waving hand (forearm_wave) grown from the forearm art
        │ scripts/restyle.py        flat cel colour + hand-inked line (no airbrush, no soft haze)
        ▼
masters/                       committed full-resolution layers (the preserved character art)
        │ character/rig.json         bones, slots, z-order, mouth attachments
        │ character/presets.json     animatic presets (Idle, Breathing, Blink)
        │ scripts/clips.py           authored clips (expressions, Emerge, Tap, Peek, Settle, LeanIn…)
        │ character/state-machine.json  states, dialogue lines, stage (hole, bubble)
        ▼  animatic MCP: import → clips (+ QA) → state machine → export_web_runtime
        ▼  75% WebP + compact JSON
public/animatic/albert-guide/
```

## Commands (from the repo root)

| Command | What it does |
| --- | --- |
| `npm run guide:check` | Rebuild into a temp dir and compare with the committed assets **and** the vendored runtime. Exit 1 on drift. |
| `npm run guide:build` | Rebuild and write `public/animatic/albert-guide/` (only if something changed). |
| `node tools/guide-pipeline/build.mjs --recut` | Also re-cut the layers from the source PNG and verify they equal `masters/` pixel for pixel. |
| `node tools/guide-pipeline/build.mjs --update-masters` | Re-cut and replace `masters/` (after changing the cut scripts). |
| `npm run guide:runtime` | Rebundle `runtime/src` → `src/vendor/animatic/animatic-runtime.js` (esbuild pinned in package.json). |

After a rebuild run `npm run test:e2e` (visual baselines: `npm run test:e2e:update` once the change
is intended, then review the PNGs in `e2e/guide.visual.spec.ts-snapshots/`).

## Requirements

- **animatic-mcp** checkout with dependencies: `git clone https://github.com/albertshkhyan/animatic-mcp ~/animatic-mcp && cd ~/animatic-mcp && npm install`
  (other location: `ANIMATIC_MCP_DIR=...`). The build talks to its MCP server over stdio and writes
  the working copy to `~/animatic-mcp/workspace/characters/albert-guide/` (versioned there).
- **Node ≥ 22** for that server. This repo's `.nvmrc` pins 20, so the build finds the newest
  `~/.nvm/versions/node/v22+` (override: `ANIMATIC_NODE=/path/to/node`).
- **ImageMagick + cwebp**: `brew install imagemagick webp`.
- **Python** (only for `--recut`): `python3 -m venv tools/guide-pipeline/.venv && tools/guide-pipeline/.venv/bin/pip install -r tools/guide-pipeline/requirements.txt`
  (`GUIDE_PYTHON=...` to use another interpreter). `clips.py` needs only the standard library.

## Making changes

- **Animation / timing**: edit `scripts/clips.py` (conventions in its docstring: degrees,
  + = clockwise, gestures additive; the ease on a key shapes the segment that *starts* there).
  Animatic QA limits: 45 px/frame, 25°/frame, bone rotation limits in `rig.json`.
- **Behaviour / lines**: edit `character/state-machine.json`. Keep `stage` in sync with
  `STAGE` in `src/components/guide/GuideCharacter.tsx`; state names are referenced in
  `PortfolioLinksFab.tsx` (GUIDE_NOT_SHOWN), `useAttention.ts` (GAZE, LEAN_STATES) and the e2e tests.
- **Art**: change the cut scripts, `--update-masters`, then `guide:build`. Pupils move ±4.5 px:
  keep them inside the eye layers. The old open grin is the `grin` mouth (Expr_beaming).
- **Runtime**: edit `runtime/src` (keep `runtime/local.patch` = diff against upstream
  @ 7117287 up to date), then `npm run guide:runtime`. Local changes: skeleton fixes and
  `mixer.ts` applying attachment keys from additive tracks (needed for the wave hand swap). Types: `src/vendor/animatic/animatic-runtime.d.ts`.

Known, accepted QA warning: `Tap` — forearm_r drifts 6 px from its parent at the jab peak (hidden by the sleeve).

## Font

`public/fonts/nunito-extrabold-latin.woff2` (bubble text): Nunito ExtraBold (SIL OFL 1.1, no
reserved name, license in `public/fonts/Nunito-OFL.txt`; static TTF from Google Fonts, fetched with
the AssetSeeker MCP) subset with fontTools from the venv (reproduces the file byte for byte):

```
tools/guide-pipeline/.venv/bin/pyftsubset Nunito-ExtraBold.ttf --unicodes="U+0020-007E,U+2019,U+2026" \
  --layout-features='kern,liga' --flavor=woff2 --output-file=public/fonts/nunito-extrabold-latin.woff2
```
Any new character in a bubble line outside that range needs a re-subset (it would fall back to the system font).
