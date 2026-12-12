import { expect, fab, stage, test, waitForState } from './fixtures';
import type { Page } from '@playwright/test';

/** The floating world cards (portfolio links): keyboard, focus, layout next to the guide, reduced motion. */

const menu = (page: Page) => page.getByRole('navigation', { name: 'Portfolio worlds' });
const solar = (page: Page) => page.getByRole('link', { name: 'Open 3D Solar System portfolio' });
const anime = (page: Page) => page.getByRole('link', { name: 'Open anime portfolio (Solo Leveling)' });

type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test.describe('world cards', () => {
  test('keyboard only: open, move with arrows, Esc closes and returns focus', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard flow');
    await page.goto('/?guide=off');
    await fab(page).focus();
    await page.keyboard.press('Enter');
    await expect(menu(page)).toBeVisible();
    await expect(fab(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(solar(page)).toBeFocused();
    await expect(solar(page)).toHaveAttribute('href', 'https://albertshkhyan.github.io/3d-portfolio-solar-system-/');
    await expect(solar(page)).toHaveAttribute('target', '_blank');
    await expect(anime(page)).toHaveAttribute('href', 'https://albertshkhyan.github.io/solo-leveling-portfolio/');

    await page.keyboard.press('ArrowDown');
    await expect(anime(page)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(solar(page)).toBeFocused();
    await page.keyboard.press('End');
    await expect(anime(page)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(solar(page)).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(menu(page)).toHaveCount(0);
    await expect(fab(page)).toBeFocused();
    await expect(fab(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('tabbing past the last card folds them back in', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard flow');
    await page.goto('/?guide=off');
    await fab(page).focus();
    await page.keyboard.press('Enter');
    await expect(solar(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(anime(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(menu(page)).toHaveCount(0);
    await expect(fab(page), 'focus moves on, not back to the button').not.toBeFocused();
  });

  test('no overlay: the page stays visible and clicking it closes the cards', async ({ page }) => {
    await page.goto('/?guide=off');
    await fab(page).click();
    await expect(menu(page)).toBeVisible();
    // The middle of the screen is still the page.
    const covered = await page.evaluate(() => {
      const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return !!el?.closest('[data-world-select], [data-guide-root]');
    });
    expect(covered).toBe(false);
    const box = (await menu(page).boundingBox())!;
    const vp = page.viewportSize()!;
    expect(box.width * box.height).toBeLessThan(vp.width * vp.height * 0.25);
    await page.mouse.click(10, 10);
    await expect(menu(page)).toHaveCount(0);
  });

  test('choosing a world opens it in a new tab and folds the cards', async ({ page, context, isMobile }) => {
    await page.goto('/?guide=off');
    await fab(page).click();
    const popup = context.waitForEvent('page');
    if (isMobile) await anime(page).tap();
    else await anime(page).click();
    const opened = await popup;
    expect(opened.url()).toContain('solo-leveling-portfolio');
    await opened.close();
    await expect(menu(page)).toHaveCount(0);
  });

  test('the guide steps aside: he never covers the cards', async ({ page }) => {
    await page.goto('/?guide=full');
    await waitForState(page, ['Waiting', 'WaitingMore', 'Nudging']);
    await fab(page).click();
    await waitForState(page, ['Presenting', 'Browsing']);
    await expect(page.locator('.guide-dock')).toHaveAttribute('data-menu', 'open');
    await page.waitForTimeout(700); // spring + step-aside settle
    const guide = (await stage(page).boundingBox())!;
    for (const card of [solar(page), anime(page)]) {
      const b = (await card.boundingBox())!;
      expect(overlaps(guide, b), 'guide over a card').toBe(false);
      const vp = page.viewportSize()!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
    }
  });

  test('reduced motion: still scenes, cards still work', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/?guide=off');
    await fab(page).click();
    await expect(solar(page)).toBeVisible();
    const anims = await page.evaluate(() =>
      [...document.querySelectorAll('.fw-ring, .fw-flame, .fw-stars circle')].map((el) => getComputedStyle(el).animationName),
    );
    expect(anims.length).toBeGreaterThan(0);
    expect(new Set(anims)).toEqual(new Set(['none']));
    await context.close();
  });

  test('motion: the scenes animate', async ({ page }) => {
    await page.goto('/?guide=off');
    await fab(page).click();
    await expect(solar(page)).toBeVisible();
    const names = await page.evaluate(() =>
      ['.fw-ring', '.fw-flame', '.fw-bands'].map((s) => getComputedStyle(document.querySelector(s)!).animationName),
    );
    expect(names).toEqual(['fw-ring', 'fw-flicker', 'fw-bands']);
  });
});
