import { test, expect } from '@playwright/test';
import { mockApiRoutes } from './helpers/mock-api';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await page.goto('/');
  });

  test('has the correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/ZeffyrMusic/);
  });

  test('search input is visible', async ({ page }) => {
    await expect(page.getByTestId('search-input')).toBeVisible();
  });

  test('features the playlist of the moment, then one playlist per family', async ({ page }) => {
    const featured = page.getByTestId('featured-playlist');
    await expect(featured.getByRole('heading', { level: 2 })).toHaveText('Noël en chansons');
    await expect(page.getByTestId('current-playlist')).toHaveCount(2);
    await expect(page.getByTestId('home-families').getByRole('link')).toHaveCount(2);
  });

  test('plays the featured playlist without leaving the page', async ({ page }) => {
    await page.getByTestId('featured-play').click();
    await expect(page).toHaveTitle(/^All I Want for Christmas Is You - Mariah Carey/);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.back-to-playlist-banner')).toHaveCount(0);
  });

  test('keeps the header on one line on tablets', async ({ page }) => {
    for (const width of [768, 820, 991]) {
      await page.setViewportSize({ width, height: 900 });
      const header = await page.locator('#header').boundingBox();
      expect(header?.height, `${width}px`).toBeLessThanOrEqual(60);
    }
  });

  test('displays album cards', async ({ page }) => {
    const albumSection = page.getByTestId('album-section');
    await expect(albumSection).toBeVisible();
    await expect(albumSection.getByTestId('home-album')).not.toHaveCount(0);
  });
});
