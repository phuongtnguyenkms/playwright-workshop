import { test, expect } from '@playwright/test';
import { HomePage } from '../../../../pages/home-page';
import { ProductPage } from '../../../../pages/product-page';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · product', () => {
  // CAUSE: data — a hard-coded product ID changes when the Toolshop data is reset.
  // CAUSE: timing — counting the confirmation alert once may run before the add-to-cart response.
  test('Thor Hammer can be added to the cart from its product page', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);

    await homePage.goto();
    await homePage.openProduct('Thor Hammer');
    await expect(productPage.heading('Thor Hammer')).toBeVisible();
    await expect(productPage.unitPrice).toHaveText('11.14');

    await productPage.addProductToCart();

    await expect(productPage.toast).toHaveText('Product added to shopping cart.');
    await expect(productPage.header.cartQuantity).toHaveText('1');
  });

  // CAUSE: order — this test used a suite-level page shared with other tests instead of its own fixture.
  test('opening Claw Hammer shows its product page', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);

    await homePage.goto();
    await homePage.openProduct('Claw Hammer');

    await expect(productPage.heading('Claw Hammer')).toBeVisible();
  });

  // CAUSE: order — this test relied on the previous test leaving Claw Hammer open in a shared page.
  test('the open product can be added to the cart', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);

    await homePage.goto();
    await homePage.openProduct('Claw Hammer');
    await expect(productPage.heading('Claw Hammer')).toBeVisible();
    await productPage.addProductToCart();

    await expect(productPage.header.cartQuantity).toHaveText('1');
  });
});
