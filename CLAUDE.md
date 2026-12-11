# CLAUDE.md

Personal portfolio / resume: Vite 7 + React 19 + TypeScript, Tailwind 4, Framer Motion. One page
(`src/App.tsx`): resume in two columns (`src/components/resume/`, data in `src/data/`), theme
toggle (light / dark / system), and a floating button (FAB) with links to the other portfolios,
introduced by an **animated guide character**.

## Commands

```
npm run dev            # Vite, http://localhost:5173
npm run check          # tsc -b && eslint . && vite build   ← run before calling work done
npm run test:e2e       # Playwright, desktop + mobile (starts Vite on :5199); ~1 min
npm run test:e2e:update   # re-record visual baselines after an intended visual change
npm run guide:check    # character assets + vendored runtime match a fresh build (needs animatic-mcp, see below)
npm run guide:build    # rebuild public/animatic/albert-guide from tools/guide-pipeline
```

Node 20 (`.nvmrc`) for the app. CI (`.github/workflows/ci.yml`): lint + build, and the functional
e2e suite (visual baselines are macOS-only, so CI skips them). Deploys: GitHub Pages
(`VITE_BASE_PATH=/repo-name/`); always build asset URLs from `import.meta.env.BASE_URL`, never `/…`
(CSS `url("/…")` is fine: Vite rebases it).

## The animated guide

He breaks through the screen next to the FAB, points at it ("Curious? Click here!"), reacts to
hover, celebrates on click and leaves. Built with **animatic** (2D cut-out rig + state machine,
https://github.com/albertshkhyan/animatic-mcp).

| Where | What |
| --- | --- |
| `src/components/PortfolioLinksFab.tsx` | FAB + menu; mounts the guide (lazy chunk), forwards FAB hover/click/Escape to it. Reduced motion → static PNG. |
| `src/components/guide/GuideCharacter.tsx` | Runtime host: aims the arm at the real FAB (AimFab overlay, measured), confetti, state → props. |
| `src/components/guide/guideControls.ts` | Session/local flags, `?guide=` switch, dev handle `window.__guide`. |
| `useAttention.ts` | Gaze (cursor / FAB per state), lean-in near the FAB (mixer track 6 weight), WAKE from calm mode. |
| `useBubblePlacement.ts` | Picks bubble spot (side / compact / above) covering the least page text. |
| `useSectionContext.ts` | Section-aware lines (CTX_* events) while the visitor reads. |
| `useHoleDepth.ts` | Adds inner shadow / rim light to the runtime's hole SVG. |
| `src/index.css` (guide section) | Bubble look + placements, dock offset, Nunito font. |
| `public/animatic/albert-guide/` | **Generated** character (layers WebP, `character.json`, `state-machine.json`). Don't hand-edit: change `tools/guide-pipeline` and rebuild. |
| `src/vendor/animatic/` | **Generated** runtime bundle + hand-written `.d.ts` (rebuild: `npm run guide:runtime`). Lint-ignored. |
| `tools/guide-pipeline/` | Reproducible pipeline: source art → master layers → rig/clips/state machine → assets. README there. |
| `e2e/` | Playwright functional + visual tests (README there). |

Flow (state machine): `Hidden → BreakingScreen → Emerging → Pointing → Waiting → Nudging →
WaitingMore → BeingPlayful → WaitingLast → Settling → Resting` (calm mode after ~30 s idle; mouse
near → `Rising → Pointing`). `FAB_HOVER → Hyped`; click / bubble link → `Celebrating → Leaving →
Gone`. Return visit: `PeekHidden → PeekBreak → Peeking → PeekGreeting ("Hey, welcome back!") →
Ducking → Gone`.

**When he does not show up, it is usually by design**: at most once per tab
(`sessionStorage portfolio:guide-seen`); after the full intro, later visits get the peek
(`localStorage portfolio:guide-met`); reduced motion shows the static image. Dev switches:

- `?guide=full` / `?guide=peek` — play that version regardless of flags
- `?guide=off` — no guide; `?guide=reset` — forget the flags
- dev console: `__guide.state`, `__guide.send('FAB_HOVER')`, `__guide.reset('peek')`, `__guide.controller`

Gotchas:
- State names are shared by the state machine JSON, `PortfolioLinksFab.tsx` (GUIDE_NOT_SHOWN),
  `useAttention.ts` (GAZE, LEAN_STATES) and `e2e/`. Rename everywhere or not at all.
- Stage geometry (760×600, character at 390,10, hole, `clipAboveY`) lives in
  `tools/guide-pipeline/character/state-machine.json` and `STAGE` in `GuideCharacter.tsx`.
- Clips built at runtime (`AimFab`) must include `slots: {}` and `events: []` (no schema parsing).
- The app tsconfig has `erasableSyntaxOnly`, so the runtime is consumed as a JS bundle + `.d.ts`,
  never as TS source.
- Bubble text uses a Latin subset of Nunito: new punctuation/characters need a re-subset
  (command in `tools/guide-pipeline/README.md`).
- Keep the guide unobtrusive: no sound, honours reduced motion, never blocks clicks on the page
  (`.animatic-mascot { pointer-events: none }`, only the character and bubble are interactive).

## MCP servers for this project

Registered in **local scope** (`~/.claude.json`, this folder only; they load at session start —
check with `claude mcp list`):

- `animatic` — character rig / animation / export (`~/animatic-mcp`, run via tsx on Node 22)
- `assetseeker` — open-licensed assets search/download (`~/asset-seeker`, keys in its own `.env.local`)
- `motion-graphics` — video/motion tools (`~/motion-graphics-mcp`, ffmpeg from Homebrew)

They need Node ≥ 22 (absolute `~/.nvm/versions/node/v22.23.3/bin/node`); re-register if that
version is removed, e.g.
`claude mcp add --scope local animatic -- <node22> ~/animatic-mcp/node_modules/tsx/dist/cli.mjs ~/animatic-mcp/apps/mcp-server/src/index.ts`.
The pipeline (`tools/guide-pipeline/build.mjs`) drives animatic on its own and does not need the
MCP registration. animatic writes its working copy to `~/animatic-mcp/workspace/characters/albert-guide/`.

## Working agreements

- Branch per feature off `main`; PRs into `main`. Don't commit generated folders (`dist`,
  `test-results`, `playwright-report`, `tools/guide-pipeline/.venv`).
- Visual changes to the guide: rebuild assets with the pipeline, run `npm run test:e2e`, review
  baselines before updating them.
- Asset licensing: only open licenses (OFL, CC0, MIT…); record the license next to the asset.
