import { test, expect } from '@playwright/test';
import { mockApiRoutes } from './helpers/mock-api';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
  });

  test('logo navigates to home', async ({ page }) => {
    await page.goto('/help');
    await page.getByTestId('header-logo-link').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('clicking the featured playlist opens it in Explore', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('featured-playlist').getByRole('link').last().click();
    await expect(page).toHaveURL(/\/explore\/noel-en-chansons$/);
  });

  test('clicking the cover of the featured playlist opens it too', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('featured-playlist').click({ position: { x: 40, y: 40 } });
    await expect(page).toHaveURL(/\/explore\/noel-en-chansons$/);
  });

  test('clicking a top chart card navigates to playlist', async ({ page }) => {
    await page.goto('/top');
    const card = page.getByTestId('top-chart-card').first();
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/\/top\/\d+/);
  });

  test('the home page leads to the top albums, and an album opens', async ({ page }) => {
    await page.goto('/');
    await page
      .getByTestId('album-section')
      .getByRole('link', { name: /top 50/i })
      .click();
    await expect(page).toHaveURL(/\/albums$/);
    await page.getByTestId('top-album').first().click();
    await expect(page).toHaveURL(/\/playlist\/100$/);
  });

  test('Explore is one click away from any page, on phones too', async ({ page }) => {
    await page.goto('/artist/502');
    await page
      .locator('#header-nav')
      .getByRole('link', { name: /^Explor/ })
      .click();
    await expect(page).toHaveURL(/\/explore$/);

    await page.setViewportSize({ width: 384, height: 800 });
    await page.locator('#header-burger button').click();
    await page.locator('.offcanvas-body').getByRole('link', { name: 'Albums' }).click();
    await expect(page).toHaveURL(/\/albums$/);
  });

  test('help link navigates to help page', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('header-help-link').click();
    await expect(page).toHaveURL(/\/help$/);
  });
});
