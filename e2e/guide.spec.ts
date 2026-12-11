import {
  bubble,
  bubbleTextOverlap,
  expect,
  fab,
  guideState,
  markMet,
  SEEN_KEY,
  stage,
  storageFlags,
  test,
  waitForState,
} from './fixtures';

const WAITING = ['Waiting', 'WaitingMore', 'WaitingLast', 'Nudging', 'BeingPlayful'];
const desktopOnly = (isMobile: boolean) => test.skip(isMobile, 'needs a mouse');

test.describe('first visit', () => {
  test('breaks through, points and invites', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, 'Pointing');
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Curious? Click here!');
    await waitForState(page, 'Waiting');
    expect(await storageFlags(page)).toEqual({ seen: null, met: '1' });
    // The arm aims at the real button: a clear diagonal, within the rig's range.
    const rot = await page.evaluate(
      () => (window.__guide!.controller!.player.mixer as unknown as { clips: Record<string, { meta?: { rot?: number } }> }).clips.AimFab?.meta?.rot,
    );
    expect(rot).toBeLessThan(-15);
    expect(rot).toBeGreaterThanOrEqual(-40);
  });

  test('button click celebrates, opens the menu and retires the guide', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await fab(page).click();
    await expect(page.getByRole('link', { name: 'Open 3D Solar System portfolio' })).toBeVisible();
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Let’s explore!');
    await expect(stage(page)).toHaveCount(0, { timeout: 8_000 });
    expect((await storageFlags(page)).seen).toBe('1');
    await page.reload();
    await page.waitForTimeout(4_000);
    await expect(stage(page)).toHaveCount(0);
  });

  test('bubble link accepts the invitation', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await bubble(page).getByRole('button', { name: 'Click here!' }).click();
    await expect(page.getByRole('link', { name: 'Open anime portfolio (Solo Leveling)' })).toBeVisible();
    await expect(stage(page)).toHaveCount(0, { timeout: 8_000 });
  });

  test('Escape dismisses him', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await page.keyboard.press('Escape');
    await expect(stage(page)).toHaveCount(0, { timeout: 8_000 });
  });

  test('reduced motion shows the static artwork instead', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('[data-guide-root] img[src*="ui-guide-character"]')).toBeVisible({ timeout: 5_000 });
    await expect(stage(page)).toHaveCount(0);
    await context.close();
  });
});

test.describe('return visit', () => {
  test('peeks, says welcome back and ducks away', async ({ page }) => {
    await markMet(page);
    await page.goto('/');
    await waitForState(page, 'PeekGreeting');
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Hey, welcome back!');
    await expect(stage(page)).toHaveCount(0, { timeout: 10_000 });
    expect((await storageFlags(page)).seen).toBe('1');
  });

  test('clicking during the peek celebrates and opens the menu', async ({ page }) => {
    await markMet(page);
    await page.goto('/');
    await waitForState(page, ['Peeking', 'PeekGreeting']);
    await fab(page).click();
    await expect(page.getByRole('link', { name: 'Open 3D Solar System portfolio' })).toBeVisible();
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Let’s explore!');
  });
});

test.describe('?guide= dev switch', () => {
  test('off hides him; full and peek override the saved flags', async ({ page }) => {
    await page.goto('/?guide=off');
    await page.waitForTimeout(3_000);
    await expect(stage(page)).toHaveCount(0);

    await page.evaluate((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
    await page.goto('/?guide=full');
    await waitForState(page, 'Pointing');

    await page.goto('/?guide=peek');
    await waitForState(page, ['Peeking', 'PeekGreeting']);
  });

  test('reset forgets the flags', async ({ page }) => {
    await markMet(page);
    await page.goto('/?guide=reset');
    await waitForState(page, 'Pointing');
  });
});

test.describe('while he waits', () => {
  test('comments on the section being read', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await page.getByRole('heading', { name: /^Projects/ }).first().scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 50);
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Want 3D? Click here!', { timeout: 6_000 });
  });

  test('the bubble keeps page text uncovered (desktop)', async ({ page, isMobile }) => {
    desktopOnly(isMobile);
    await page.goto('/');
    await waitForState(page, WAITING);
    expect(await bubbleTextOverlap(page)).toEqual([]);
  });

  test('eyes follow the mouse; he leans in near the button', async ({ page, isMobile }) => {
    desktopOnly(isMobile);
    await page.goto('/');
    await waitForState(page, 'Waiting');
    const look = () => page.evaluate(() => ({ ...window.__guide!.controller!.player.look }));
    const lean = () => page.evaluate(() => window.__guide!.controller!.player.mixer.tracks[6]?.weight ?? 0);

    await page.mouse.move(40, 200);
    await expect.poll(async () => (await look()).tx).toBeLessThan(-0.5);
    await page.mouse.move(1400, 40);
    await expect.poll(async () => (await look()).tx).toBeGreaterThan(0);
    expect(await lean()).toBeLessThan(0.05);

    const box = (await fab(page).boundingBox())!;
    await page.mouse.move(box.x - 40, box.y - 30);
    await expect.poll(lean).toBeGreaterThan(0.6);
    await page.mouse.move(200, 200);
    await expect.poll(lean).toBeLessThan(0.05);
  });

  test('hovering the button gets him excited', async ({ page, isMobile }) => {
    desktopOnly(isMobile);
    await page.goto('/');
    await waitForState(page, 'Waiting');
    await fab(page).hover();
    await waitForState(page, 'Hyped');
    await page.mouse.move(200, 200);
    await waitForState(page, 'Waiting');
  });

  test('calm mode: settles after ~30s idle, wakes on approach', async ({ page, isMobile }) => {
    desktopOnly(isMobile);
    test.setTimeout(90_000);
    await page.goto('/');
    await page.mouse.move(300, 300);
    await waitForState(page, 'Waiting');
    await waitForState(page, 'Resting', 45_000);
    expect(await guideState(page)).toBe('Resting');
    await expect(bubble(page)).toHaveCount(0);
    const box = (await fab(page).boundingBox())!;
    await page.mouse.move(box.x - 150, box.y - 120, { steps: 5 });
    await waitForState(page, 'Rising');
    await waitForState(page, 'Pointing');
  });
});
