import { test, expect } from '@playwright/test';
import { mockApiRoutes } from './helpers/mock-api';

test.describe('Explore page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
  });

  test('the home page leads to the shelves', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /Explore the \d+ playlists|Explorer les \d+ playlists/ })
      .click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/9 (free )?playlists/);
    await expect(page.getByTestId('featured-playlist')).toHaveCount(0);
    await expect(page.getByTestId(/^explore-shelf-/)).toHaveCount(2);
  });

  test('a genre replaces the shelves with its playlists, and back', async ({ page }) => {
    await page.goto('/explore');
    await page.getByTestId('explore-filter').filter({ hasText: 'Rap' }).click();
    await expect(page).toHaveURL(/\/explore\?tag=rap$/);
    await expect(page.getByTestId('explore-results').getByTestId('playlist-card')).not.toHaveCount(
      0
    );
    await expect(page.getByTestId(/^explore-shelf-/)).toHaveCount(0);

    await page.goBack();
    await expect(page.getByTestId(/^explore-shelf-/)).toHaveCount(2);
  });

  test('a cover opens its playlist', async ({ page }) => {
    await page.goto('/explore');
    await page.getByTestId('explore-shelf-decennies').getByTestId('playlist-card').first().click();
    await expect(page).toHaveURL(/\/explore\/annees-60$/);
  });
});
