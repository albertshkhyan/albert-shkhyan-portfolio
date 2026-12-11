import { expect, freezeClipFrame, freezePose, markMet, test, waitForState } from './fixtures';

/**
 * Visual regression for the guide: frozen, deterministic poses (no blink, gaze or idle drift).
 * Update baselines after an intended change: npm run test:e2e:update
 */
async function shot(page: import('@playwright/test').Page, name: string) {
  const vp = page.viewportSize()!;
  const w = Math.min(vp.width, 560);
  const h = Math.min(vp.height, 520);
  await expect(page).toHaveScreenshot(name, { clip: { x: vp.width - w, y: vp.height - h, width: w, height: h } });
}

async function waiting(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.mouse.move(5, 5);
  await waitForState(page, 'Waiting');
  await freezePose(page);
}

test('waiting pose, dark theme', async ({ page }) => {
  await waiting(page);
  await shot(page, 'waiting-dark.png');
});

test('waiting pose, light theme', async ({ browser, isMobile }) => {
  test.skip(isMobile, 'one theme check is enough on mobile');
  const context = await browser.newContext({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await waiting(page);
  await shot(page, 'waiting-light.png');
  await context.close();
});

test('welcome-back peek', async ({ page }) => {
  await markMet(page);
  await page.goto('/');
  await page.mouse.move(5, 5);
  await waitForState(page, 'PeekGreeting');
  // Wait for the line to finish typing, then freeze.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.guide-stage .animatic-bubble__hidden')].every((el) => !el.textContent),
  );
  await freezePose(page);
  await shot(page, 'peek.png');
});

test('calm pose (sunk into the hole)', async ({ page }) => {
  await waiting(page);
  await freezeClipFrame(page, 'Settle', 1.6);
  // Resting has no speech bubble.
  await page.evaluate(() => {
    (document.querySelector('.guide-stage .animatic-bubble') as HTMLElement).dataset.visible = 'false';
  });
  await shot(page, 'calm.png');
});
