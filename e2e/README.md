# e2e tests (Playwright)

`npm run test:e2e` starts Vite on port 5199 (or reuses it) and runs two projects: `desktop`
(1440×900, mouse) and `mobile` (Pixel 7, touch). Mouse-only tests skip on mobile.

- `guide.spec.ts`: functional checks of the animated guide: intro, click / link / Escape, peek on
  return, `?guide=` switch, section lines, bubble placement, gaze, lean-in, hover, calm mode (slow, ~40 s).
- `guide.visual.spec.ts`: screenshots of frozen poses (the runtime is paused and the mixer pose
  rendered without gaze, blink or idle drift, so they are deterministic).
  Baselines: `guide.visual.spec.ts-snapshots/*-darwin.png` (macOS; other platforms need their own).
  After an intended visual change: `npm run test:e2e:update`, then review the new PNGs.
- `fixtures.ts`: fails any test on page/console errors; helpers built on the dev-only
  `window.__guide` handle (state, send, controller), which is why tests run on the dev server.

Debug: `npx playwright test --ui`, or open `playwright-report/` / a trace from `test-results/`.
