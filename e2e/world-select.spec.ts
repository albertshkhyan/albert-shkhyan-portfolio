import { expect, fab, test } from './fixtures';
import type { Page } from '@playwright/test';

/** The world menu (portfolio links): keyboard, focus, reduced motion and the phone swipe picker. */

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Choose a world' });
const solar = (page: Page) => page.getByRole('link', { name: 'Open 3D Solar System portfolio' });
const anime = (page: Page) => page.getByRole('link', { name: 'Open anime portfolio (Solo Leveling)' });
const resume = (page: Page) => page.getByRole('button', { name: /Résumé, you are here/ });

test.describe('world menu', () => {
  test('keyboard only: open, move, trap focus, Esc closes and returns focus', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard flow');
    await page.goto('/?guide=off');
    await fab(page).focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await expect(solar(page)).toBeFocused();
    await expect(solar(page)).toHaveAttribute('href', 'https://albertshkhyan.github.io/3d-portfolio-solar-system-/');
    await expect(solar(page)).toHaveAttribute('target', '_blank');

    await page.keyboard.press('ArrowRight');
    await expect(anime(page)).toBeFocused();
    await expect(anime(page)).toHaveAttribute('data-active', 'true');
    await page.keyboard.press('ArrowRight'); // wraps
    await expect(resume(page)).toBeFocused();
    await page.keyboard.press('End');
    await expect(anime(page)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(resume(page)).toBeFocused();

    // Tab stays inside the dialog.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(fab(page)).toBeFocused();
    await expect(fab(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('current world closes the menu; backdrop click closes it', async ({ page }) => {
    await page.goto('/?guide=off');
    await fab(page).click();
    await expect(resume(page)).toHaveAttribute('aria-current', 'page');
    await resume(page).click();
    await expect(dialog(page)).toHaveCount(0);

    await fab(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.getByRole('button', { name: 'Close world menu' }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('choosing a world opens it in a new tab and closes the menu', async ({ page, context }) => {
    await page.route('https://albertshkhyan.github.io/**', (route) => route.fulfill({ body: 'world' }));
    await page.goto('/?guide=off');
    await fab(page).click();
    await anime(page).hover();
    const popupEvent = context.waitForEvent('page');
    await anime(page).click();
    // The menu must not jump while the select burst plays (regression: the overlay scrolled sideways).
    const shift = await page.evaluate(() => {
      const o = document.querySelector('.ws-overlay');
      return o ? o.scrollLeft + o.scrollTop : 0;
    });
    expect(shift).toBe(0);
    const popup = await popupEvent;
    expect(popup.url()).toBe('https://albertshkhyan.github.io/solo-leveling-portfolio/');
    await expect(dialog(page)).toHaveCount(0);
  });

  test('reduced motion: no Lottie is loaded, static rings instead', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    const lottieRequests: string[] = [];
    page.on('request', (r) => /lottie[-_]web|worlds\/lottie\//.test(r.url()) && lottieRequests.push(r.url()));
    await page.goto('/?guide=off');
    await fab(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.waitForTimeout(800);
    await expect(page.locator('.ws-portal__lottie svg')).toHaveCount(0);
    await expect(page.locator('.ws-ring').first()).toBeVisible();
    expect(lottieRequests).toEqual([]);
    await context.close();
  });

  test('motion: portal rings play from the lazy Lottie files', async ({ page }) => {
    const lottieRequests: string[] = [];
    page.on('request', (r) => /lottie[-_]web|worlds\/lottie\//.test(r.url()) && lottieRequests.push(r.url()));
    await page.goto('/?guide=off');
    await page.waitForLoadState('networkidle');
    expect(lottieRequests, 'nothing Lottie before intent').toEqual([]);
    await fab(page).click();
    await expect(page.locator('.ws-portal__lottie svg')).toHaveCount(3);
    expect(lottieRequests.some((u) => u.includes('portal-ring.json'))).toBe(true);
  });

  test('phone: full-screen swipe picker', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout');
    await page.goto('/?guide=off');
    await fab(page).click();
    const track = page.locator('.ws-track');
    await expect(track).toHaveCSS('scroll-snap-type', 'x mandatory');
    const box = (await dialog(page).boundingBox())!;
    const vp = page.viewportSize()!;
    expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
    await expect(solar(page)).toHaveAttribute('data-active', 'true');
    await track.evaluate((t) => t.scrollBy({ left: t.clientWidth * 0.85, behavior: 'instant' }));
    await expect(anime(page)).toHaveAttribute('data-active', 'true');
    await page.getByRole('button', { name: 'Show Résumé' }).click();
    await expect(resume(page)).toHaveAttribute('data-active', 'true');
  });
});
