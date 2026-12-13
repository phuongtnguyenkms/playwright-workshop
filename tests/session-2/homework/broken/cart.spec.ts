import { test, expect } from '@playwright/test';
import { CartPage } from '../../../../pages/cart-page';
import { HomePage } from '../../../../pages/home-page';
import { ProductPage } from '../../../../pages/product-page';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · cart', () => {
  // CAUSE: weak assertion — cart-total being visible passes even if removing Claw Hammer fails.
  test('removing a product updates the cart total', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);
    const cartPage = new CartPage(page);

    await homePage.goto();
    await homePage.openProduct('Combination Pliers');
    await productPage.addProductToCart();
    await expect(productPage.header.cartQuantity).toHaveText('1');

    await homePage.goto();
    await homePage.openProduct('Claw Hammer');
    await productPage.addProductToCart();
    await expect(productPage.header.cartQuantity).toHaveText('2');

    await productPage.header.openCart();
    await expect(cartPage.productTitles).toHaveCount(2);

    // the remove button has no accessible name, so it is found inside its row (see CartPage.removeProduct)
    await cartPage.removeProduct('Claw Hammer');

    await expect(cartPage.toastWithText('Product deleted.')).toHaveText('Product deleted.');
    await expect(cartPage.productTitles).toHaveText(['Combination Pliers']);
    await expect(cartPage.total).toHaveText('$14.15');
  });
});
