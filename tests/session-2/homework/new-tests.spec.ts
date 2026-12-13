import { test, expect } from '@playwright/test';
import { CartPage } from '../../../pages/cart-page';
import { CheckoutPage } from '../../../pages/checkout-page';
import { HomePage } from '../../../pages/home-page';
import { ProductPage } from '../../../pages/product-page';

// Session 2 homework — part 2: three longer scenarios. Test cases are in homework/session-2/README.md.
// Locators live in the page objects in pages/; the assertions stay here.

test.describe('Session 2 homework · scenarios', () => {
  test('TC-05 cart quantities, a per-product limit and totals', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);
    const cartPage = new CartPage(page);
    const slipJointPliers = 'Slip Joint Pliers';
    const thorHammer = 'Thor Hammer';

    // Step 1: Open Slip Joint Pliers, set the requested quantity, and add it to the cart.
    await homePage.goto();
    await homePage.openProduct(slipJointPliers);
    await productPage.setQuantity(2);
    await productPage.addProductToCart();
    await expect(productPage.toastWithText('Product added to shopping cart.')).toHaveText('Product added to shopping cart.');
    await expect(productPage.header.cartQuantity).toHaveText('2');

    // Step 2: Open Thor Hammer from the product list and add one.
    await homePage.goto();
    await homePage.openProduct(thorHammer);
    await productPage.addProductToCart();
    await expect(productPage.header.cartQuantity).toHaveText('3');

    // Step 3: Open the cart and check both line totals and the combined total.
    await productPage.header.openCart();
    await expect(cartPage.lineTotal(slipJointPliers)).toHaveText('$18.34');
    await expect(cartPage.lineTotal(thorHammer)).toHaveText('$11.14');
    await expect(cartPage.total).toHaveText('$29.48');

    // Step 4: Increase Slip Joint Pliers to four and verify the updated values.
    await cartPage.setQuantity(slipJointPliers, 4);
    await expect(cartPage.toastWithText('Product quantity updated.')).toHaveText('Product quantity updated.');
    await expect(cartPage.lineTotal(slipJointPliers)).toHaveText('$36.68');
    await expect(cartPage.total).toHaveText('$47.82');
    await expect(cartPage.header.cartQuantity).toHaveText('5');

    // Step 5: Try to increase Thor Hammer past its one-item limit.
    await cartPage.setQuantity(thorHammer, 2);
    await expect(cartPage.toastWithText('You can only have one Thor Hammer in the cart.'))
      .toHaveText('You can only have one Thor Hammer in the cart.');

    // The form optimistically shows quantity 2 and $22.28, but the cart total stays $47.82.
    // Step 6: Reload to verify the server kept the allowed quantity and total.
    await expect(cartPage.quantity(thorHammer)).toHaveValue('2');
    await expect(cartPage.lineTotal(thorHammer)).toHaveText('$22.28');
    await expect(cartPage.total).toHaveText('$47.82');
    await cartPage.reload();
    await expect(cartPage.quantity(thorHammer)).toHaveValue('1');
    await expect(cartPage.lineTotal(thorHammer)).toHaveText('$11.14');
    await expect(cartPage.total).toHaveText('$47.82');
  });

  test('TC-06 a guest can check out up to the payment step with the address they typed', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);
    const cartPage = new CartPage(page);
    const checkoutPage = new CheckoutPage(page);
    const guest = { email: 'casey.tester@example.com', firstName: 'Casey', lastName: 'Tester' };

    // Fake timers (still running at normal speed) let step 4 fast-forward the address-lookup delay.
    await page.clock.install();

    // Step 1: Add Combination Pliers, then proceed from the cart to checkout.
    await homePage.goto();
    await homePage.openProduct('Combination Pliers');
    await productPage.addProductToCart();
    await expect(productPage.header.cartQuantity).toHaveText('1');
    await productPage.header.openCart();
    await cartPage.proceedToCheckout.click();

    // Step 2: Continue as a guest and verify the displayed guest identity.
    await checkoutPage.continueAsGuestWith(guest);
    await expect(checkoutPage.guestSummary(guest)).toBeVisible();

    // Step 3: Continue to the billing-address form.
    await checkoutPage.proceedToCheckout.click();

    // Step 4: Fill in the billing address.
    // SURPRISE: the shop looks the address up as soon as Country, Postal code and House number are all set,
    // and every lookup answer overwrites Street, City and State. Postal code and House number each start
    // their own lookup 300 ms after they change; Country starts one immediately. Depending on machine speed
    // that is one, two or three lookups, and a late answer wipes out the street we typed.
    // To get exactly one lookup: enter Postal code and House number while Country is still empty,
    // fast-forward the page clock past the 300 ms delay (those lookups are skipped because Country is empty),
    // then pick the Country and wait for its single answer before typing our own street, city and state.
    await checkoutPage.enterPostalCodeAndHouseNumber('700000', '12');
    await page.clock.runFor(300);
    const addressLookup = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname === '/api/postcode-lookup' &&
        url.searchParams.get('country') === 'VN' &&
        url.searchParams.get('postcode') === '700000' &&
        url.searchParams.get('house_number') === '12'
      );
    });
    await checkoutPage.selectCountry('Viet Nam');
    expect((await addressLookup).ok()).toBe(true);

    // Wait for the lookup's address values before replacing them with the requested ones.
    await expect(checkoutPage.street).toHaveValue('Dicki Forks');
    await expect(checkoutPage.city).toHaveValue('Kassulkehaven');
    await expect(checkoutPage.state).toHaveValue('Hawaii');
    await checkoutPage.enterStreetCityAndState('Nguyen Hue', 'Ho Chi Minh City', 'Ho Chi Minh');
    await expect(checkoutPage.street).toHaveValue('Nguyen Hue');
    await expect(checkoutPage.city).toHaveValue('Ho Chi Minh City');
    await expect(checkoutPage.state).toHaveValue('Ho Chi Minh');
    await expect(checkoutPage.proceedToCheckout).toBeEnabled();

    // Step 5: Proceed to Payment and verify that Confirm is not yet available.
    await checkoutPage.proceedToCheckout.click();
    await expect(checkoutPage.paymentHeading).toBeVisible();
    await expect(checkoutPage.confirm).toBeDisabled();

    // Step 6: Choose Bank Transfer and complete the required payment fields without confirming the order.
    await checkoutPage.chooseBankTransfer();
    await expect(checkoutPage.bankName).toBeVisible();
    await expect(checkoutPage.accountName).toBeVisible();
    await expect(checkoutPage.accountNumber).toBeVisible();
    await checkoutPage.fillBankDetails('Demo Bank', 'Casey Tester', '1234567890');
    await expect(checkoutPage.confirm).toBeEnabled();
  });

  test('TC-07 widening and narrowing the price range changes which products are listed', async ({ page }) => {
    const homePage = new HomePage(page);

    // Step 1: Filter to Sander and Workbench products.
    await homePage.goto();
    const waitForProductsQuery = async (...bodyFragments: string[]) => {
      const response = await page.waitForResponse((response) => {
        const requestBody = response.request().postData();
        return (
          new URL(response.url()).pathname === '/api/products' &&
          requestBody !== null &&
          bodyFragments.every((fragment) => requestBody.includes(fragment))
        );
      });
      expect(response.ok()).toBe(true);
      expect(await response.finished()).toBeNull();
    };

    const sanderFilter = waitForProductsQuery('"by_category":');
    await homePage.filterByCategory('Sander');
    await sanderFilter;
    const workbenchFilter = waitForProductsQuery('"by_category":');
    await homePage.filterByCategory('Workbench');
    await workbenchFilter;
    await expect(homePage.products).toHaveText(['Sheet Sander', 'Belt Sander']);

    // Step 2: Move the maximum price handle to its upper limit, then leave the slider to apply the range.
    const expandedRange = waitForProductsQuery('"between":"price,1,200"');
    await homePage.setMaximumPriceToTop();
    await expect(homePage.maximumPrice).toHaveAttribute('aria-valuenow', '200');
    await expandedRange;
    await homePage.maximumPrice.press('Tab');
    await expect(homePage.products).toHaveCount(5);

    // Step 3: Sort the five products from highest to lowest price.
    const sortedProducts = waitForProductsQuery(
      '"sort":"price,desc"',
      '"between":"price,1,200"',
    );
    await homePage.sortBy('Price (High - Low)');
    await sortedProducts;
    await expect(homePage.products).toHaveText([
      'Workbench with Drawers',
      'Wooden Workbench',
      'Random Orbit Sander',
      'Belt Sander',
      'Sheet Sander',
    ]);
    await expect(homePage.productPrices).toHaveText([
      '$178.20',
      '$172.52',
      '$100.79',
      '$73.59',
      '$58.48',
    ]);

    // Step 4: Five PageUps move the minimum from 1 to 101; leave both slider handles to apply the range.
    await expect(homePage.minimumPrice).toHaveAttribute('aria-valuenow', '1');
    const initialRange = waitForProductsQuery(
      '"sort":"price,desc"',
      '"between":"price,1,200"',
    );
    await homePage.minimumPrice.click();
    await initialRange;
    for (let value = 21; value <= 101; value += 20) {
      const updatedRange = waitForProductsQuery(
        '"sort":"price,desc"',
        `"between":"price,${value},200"`,
      );
      await homePage.pressOnMinimumPrice('PageUp');
      await expect(homePage.minimumPrice).toHaveAttribute('aria-valuenow', String(value));
      await updatedRange;
    }
    await page.keyboard.press('Tab');
    await expect(homePage.maximumPrice).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(homePage.minimumPrice).toHaveAttribute('aria-valuenow', '101');
    await expect(homePage.products).toHaveCount(2);
    await expect(homePage.products).toHaveText(['Workbench with Drawers', 'Wooden Workbench']);
    await expect(homePage.productPrices).toHaveCount(2);
    await expect(homePage.productPrices).toHaveText(['$178.20', '$172.52']);
  });
});
