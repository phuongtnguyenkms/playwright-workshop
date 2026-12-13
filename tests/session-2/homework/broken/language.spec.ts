import { test, expect } from '@playwright/test';
import { HomePage } from '../../../../pages/home-page';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · language', () => {
  // CAUSE: timing — a fixed sleep and one-time innerText read do not wait for translation to finish.
  // CAUSE: weak assertion — "Contact us" does not exist in the English menu, so hidden passes immediately.
  test('switching to German translates the menu', async ({ page }) => {
    const homePage = new HomePage(page);
    const { header } = homePage;

    await homePage.goto();
    await expect(header.contact).toHaveText('Contact');

    await header.switchLanguage('de');

    await expect(header.contact).toHaveText('Kontakt');
    await expect(header.menuLink('Contact')).toHaveCount(0);
  });
});
