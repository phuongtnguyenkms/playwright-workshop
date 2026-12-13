import { test, expect } from '@playwright/test';
import { FavoritesPage } from '../../../../pages/favorites-page';
import { LoginPage } from '../../../../pages/login-page';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · account', () => {
  // CAUSE: environment — CUSTOMER_PASSWORD was required but is not set on a fresh clone.
  // CAUSE: timing — page.url() reads the location once instead of waiting for the redirect.
  test('a logged-in customer can open their favourites from the account menu', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const favoritesPage = new FavoritesPage(page);

    await loginPage.goto();
    await loginPage.login('customer2@practicesoftwaretesting.com', process.env.CUSTOMER_PASSWORD ?? 'welcome01');

    await expect(page).toHaveURL(/\/account$/);
    await expect(loginPage.header.accountMenu).toHaveText('Jack Howe');

    await loginPage.header.openMyFavorites();
    await expect(favoritesPage.heading).toBeVisible();
  });
});
