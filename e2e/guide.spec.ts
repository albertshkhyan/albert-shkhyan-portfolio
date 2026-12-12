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
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Curious? Click here.');
    await waitForState(page, 'Waiting');
    expect(await storageFlags(page)).toEqual({ seen: '1', met: '1' });
    // The arm aims at the real button: a clear diagonal, within the rig's range.
    const rot = await page.evaluate(
      () => (window.__guide!.controller!.player.mixer as unknown as { clips: Record<string, { meta?: { rot?: number } }> }).clips.AimFab?.meta?.rot,
    );
    expect(rot).toBeLessThan(-15);
    expect(rot).toBeGreaterThanOrEqual(-40);
  });

  test('button click opens the cards: he stays, presents them and reacts to each', async ({ page, isMobile }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await fab(page).click();
    await expect(page.getByRole('link', { name: 'Open 3D Solar System portfolio' })).toBeVisible();
    await waitForState(page, ['Presenting', 'Browsing']);
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Which one first?');
    expect((await storageFlags(page)).seen).toBe('1');
    if (!isMobile) {
      await page.getByRole('link', { name: 'Open anime portfolio (Solo Leveling)' }).hover();
      await waitForState(page, 'Say_anime');
      await expect(bubble(page)).toHaveAttribute('aria-label', 'Ooh, the dark one.');
      await page.getByRole('link', { name: 'Open 3D Solar System portfolio' }).hover();
      await waitForState(page, 'Say_solar');
      await expect(bubble(page)).toHaveAttribute('aria-label', 'To the stars!');
    }
    // Closing the cards without choosing: "Maybe later, then.", and he stays awake.
    await fab(page).click();
    await waitForState(page, 'MaybeLater');
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Maybe later, then.');
    await waitForState(page, 'WaitingMore');
    // Reload in the same tab: no second introduction, he is simply there (calm mode).
    await page.reload();
    await waitForState(page, ['Arriving', 'Resting']);
    await expect(stage(page)).toHaveCount(1);
  });

  test('choosing a world: goodbye, then welcome back when the visitor returns', async ({ page, context }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await fab(page).click();
    const popup = context.waitForEvent('page');
    await page.getByRole('link', { name: 'Open 3D Solar System portfolio' }).click();
    await (await popup).close();
    await expect(bubble(page)).toHaveAttribute('aria-label', 'See you there!');
    await waitForState(page, ['Settling', 'Resting']);
    await expect(stage(page)).toHaveCount(1);
    // The world opened in another tab: this one loses focus, then gets it back.
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    // He waves first (no bubble over the hand), then says it.
    await waitForState(page, 'WelcomeWave');
    await expect(bubble(page)).toHaveCount(0);
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Back already? How was it?', { timeout: 8_000 });
  });

  test('bubble link accepts the invitation', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await bubble(page).getByRole('button', { name: 'Click here' }).click();
    await expect(page.getByRole('link', { name: 'Open anime portfolio (Solo Leveling)' })).toBeVisible();
    await waitForState(page, ['Presenting', 'Browsing']);
  });

  test('Escape with the cards open folds them; he stays', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await fab(page).click();
    await waitForState(page, ['Presenting', 'Browsing']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Portfolio worlds' })).toHaveCount(0);
    await waitForState(page, ['MaybeLater', 'WaitingMore']);
    await expect(stage(page)).toHaveCount(1);
  });

  test('Escape dismisses him for the rest of the tab', async ({ page }) => {
    await page.goto('/');
    await waitForState(page, WAITING);
    await page.keyboard.press('Escape');
    await expect(stage(page)).toHaveCount(0, { timeout: 8_000 });
    await page.reload();
    await page.waitForTimeout(4_000);
    await expect(stage(page)).toHaveCount(0);
  });

  test('reduced motion shows the static artwork instead', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('[data-guide-root] img[src*="albert-guide/still.webp"]')).toBeVisible({ timeout: 5_000 });
    await expect(stage(page)).toHaveCount(0);
    await context.close();
  });
});

test.describe('return visit', () => {
  test('peeks, says welcome back and settles in to stay', async ({ page }) => {
    await markMet(page);
    await page.goto('/');
    await waitForState(page, 'PeekGreeting');
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Oh hey, you’re back.');
    await waitForState(page, 'Resting');
    await expect(stage(page)).toHaveCount(1);
    expect((await storageFlags(page)).seen).toBe('1');
  });

  test('clicking during the peek opens the cards and he presents them', async ({ page }) => {
    await markMet(page);
    await page.goto('/');
    await waitForState(page, ['Peeking', 'PeekGreeting']);
    await fab(page).click();
    await expect(page.getByRole('link', { name: 'Open 3D Solar System portfolio' })).toBeVisible();
    await waitForState(page, ['Presenting', 'Browsing']);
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

    await page.goto('/?guide=resident');
    await waitForState(page, ['Arriving', 'Resting']);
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
    await expect(bubble(page)).toHaveAttribute('aria-label', 'Want 3D? It’s in here.', { timeout: 6_000 });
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

  test('calm mode: settles after ~1 min idle, wakes on approach', async ({ page, isMobile }) => {
    desktopOnly(isMobile);
    test.setTimeout(120_000);
    await page.goto('/');
    await page.mouse.move(300, 300);
    await waitForState(page, 'Waiting');
    await waitForState(page, 'Resting', 80_000);
    expect(await guideState(page)).toBe('Resting');
    await expect(bubble(page)).toHaveCount(0);
    const box = (await fab(page).boundingBox())!;
    await page.mouse.move(box.x - 150, box.y - 120, { steps: 5 });
    await waitForState(page, 'Rising');
    await waitForState(page, 'Pointing');
  });
});

test.describe('calm mode (he lives here)', () => {
  test('stays visible, glances around, comments on sections, wakes when tapped', async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    await page.goto('/?guide=resident');
    await waitForState(page, 'Resting');
    await expect(stage(page)).toHaveCount(1);
    await expect(bubble(page)).toHaveCount(0);
    // Life while resting: a look around after a while.
    await waitForState(page, 'RestLook', 16_000);
    await waitForState(page, 'RestingB');
    // A section comment peeks him up for one short line, then back down.
    await page.evaluate(() => window.__guide!.send('CTX_SKILLS'));
    await waitForState(page, 'RestSay_skills');
    await expect(bubble(page)).toHaveAttribute('aria-label', 'My toolbox.');
    await waitForState(page, 'Resting', 8_000);
    // Tap / click on him: he gets up and invites again (force: he never stands still, he breathes).
    const him = stage(page).locator('[role="button"]').first();
    if (isMobile) await him.tap({ force: true });
    else await him.click({ force: true });
    await waitForState(page, ['Rising', 'Pointing']);
  });
});
