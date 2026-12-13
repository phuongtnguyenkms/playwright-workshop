import { test, expect } from '@playwright/test';
import { HomePage } from '../../../../pages/home-page';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · sort', () => {
  // CAUSE: timing — the product count was read before the Wrench filter had been applied.
  // CAUSE: timing — the first product was read once before the Z-to-A sort had rendered.
  test('filtering by Wrench and sorting Z to A lists the spanners first', async ({ page }) => {
    const homePage = new HomePage(page);

    await homePage.goto();
    await homePage.filterByCategory('Wrench');
    await expect(homePage.productNames).toHaveCount(3);

    await homePage.sortBy('Name (Z - A)');

    await expect(homePage.productNames.first()).toHaveText('Open-end Spanners (Set)');
  });
});
