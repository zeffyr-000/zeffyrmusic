import { test, expect, type Page } from '@playwright/test';
import { mockApiRoutes } from './helpers/mock-api';

const NOTHING = {
  correction: null,
  suggestion: null,
  a_completer: false,
  reponses: [],
  sections: [],
  artistes: [],
  albums: [],
  morceaux: [],
  playlists: [],
};
const ANSWER = {
  nom: 'Thriller',
  artiste: 'Michael Jackson',
  id_artiste: '12',
  morceaux: [{ key: 'sOnqjkJTMaA', titre: 'Thriller', artiste: 'Michael Jackson', duree: '357' }],
};

const respond = async (page: Page, results: object) => {
  await mockApiRoutes(page);
  await page.route('**/api/json/search?*', route =>
    route.fulfill({ json: { ...NOTHING, ...results } })
  );
};

test.describe('Search page — an artist', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await page.goto('/search/acdc');
  });

  test('answers with the artist, and keeps the search in the bar', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('acdc');
    await expect(page.locator('app-search-bar input').first()).toHaveValue('acdc');

    const answer = page.getByTestId('search-answer');
    await expect(answer).toHaveCount(1);
    await expect(answer.locator('h2')).toHaveText('AC/DC');
    await expect(page.getByTestId('search-side')).toContainText('Thunderstruck');
  });

  test('shows the albums and the artists of the same vein', async ({ page }) => {
    await expect(page.getByTestId('search-section-albums_artiste')).toContainText('Back in Black');
    await expect(page.getByTestId('search-section-artistes_proches')).toContainText(
      "Guns N' Roses"
    );
  });

  test('opens the page of the artist', async ({ page }) => {
    await page.getByTestId('search-answer-open').click();

    await expect(page).toHaveURL(/\/artist\/100$/);
  });

  test('filters the results, and comes back with the browser', async ({ page }) => {
    const filters = page.getByTestId('search-filter');
    // No playlist in the results, no filter for them
    await expect(filters).toHaveCount(3);

    await filters.first().click();
    await expect(page).toHaveURL(/\/search\/acdc\?type=tracks$/);
    await expect(page.getByTestId('search-results-tracks')).toContainText('Highway to Hell');
    await expect(page.getByTestId('search-answer')).toHaveCount(0);

    await page.goBack();
    await expect(page.getByTestId('search-answer')).toBeVisible();
  });
});

test.describe('Search page — other answers', () => {
  test('asks between two answers when in doubt', async ({ page }) => {
    await respond(page, {
      reponses: [
        { type: 'morceau', ...ANSWER },
        { type: 'album', ...ANSWER, id_playlist: '20', nb_morceaux: 9 },
      ],
    });
    await page.goto('/search/thriller');

    await expect(page.getByTestId('search-doubt')).toBeVisible();
    await expect(page.getByTestId('search-answer')).toHaveCount(2);
    await expect(page.getByTestId('search-side')).toHaveCount(0);
  });

  test('announces the correction', async ({ page }) => {
    await respond(page, {
      correction: 'Coldplay',
      reponses: [{ type: 'artiste', ...ANSWER, nom: 'Coldplay', id_artiste: '3' }],
    });
    await page.goto('/search/colplay');

    await expect(page.locator('h1')).toContainText('Coldplay');
    await expect(page.getByTestId('search-correction')).toContainText('colplay');
    await expect(page.locator('app-search-bar input').first()).toHaveValue('colplay');
  });

  test('offers a close name when nothing matches', async ({ page }) => {
    await respond(page, { suggestion: 'AC/DC' });
    await page.goto('/search/acdv');

    await expect(page.locator('h1')).toHaveText('Aucun résultat pour « acdv »');
    await expect(page.getByTestId('search-filter')).toHaveCount(0);
    await page.getByTestId('search-suggestion').getByRole('link').click();
    await expect(page).toHaveURL(/\/search\/AC%20DC$/);
  });

  test('completes weak results with YouTube', async ({ page }) => {
    await respond(page, { a_completer: true });
    await page.route('**/api/json/search/youtube?*', route =>
      route.fulfill({
        json: { ...NOTHING, reponses: [{ type: 'morceau', ...ANSWER, nom: 'Emotion' }] },
      })
    );
    await page.goto('/search/emotion');

    await expect(page.getByTestId('search-answer').locator('h2')).toHaveText('Emotion');
    await expect(page.getByTestId('search-loading')).toHaveCount(0);
  });

  test('says that nothing is found', async ({ page }) => {
    await respond(page, {});
    await page.goto('/search/xqzvbnm');

    await expect(page.locator('h1')).toHaveText('Aucun résultat pour « xqzvbnm »');
    await expect(page.getByTestId('search-no-results')).toBeVisible();
  });
});
