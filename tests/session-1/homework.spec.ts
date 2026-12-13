import { test, expect } from '@playwright/test';
import { CartPage } from '../../pages/cart-page';
import { ContactPage } from '../../pages/contact-page';
import { HomePage } from '../../pages/home-page';
import { ProductPage } from '../../pages/product-page';

// Session 1 homework — see homework/session-1/README.md for the four test cases.
// Locators live in the page objects in pages/; the assertions stay here.

test.describe('Session 1 homework', () => {
  test('TC-01 — Contact form: validation, then a successful message', async ({ page }) => {
    const homePage = new HomePage(page);
    const contactPage = new ContactPage(page);

    await homePage.goto();
    await homePage.header.openContact();

    await contactPage.submit();
    await expect(contactPage.text('First name is required')).toBeVisible();
    await expect(contactPage.text('Last name is required')).toBeVisible();
    await expect(contactPage.text('Email is required')).toBeVisible();
    await expect(contactPage.text('Subject is required')).toBeVisible();
    await expect(contactPage.text('Message is required')).toBeVisible();

    await contactPage.fillForm({
      firstName: 'Pat',
      lastName: 'Tester',
      email: 'not-an-email',
      subject: 'Warranty',
      message: 'Too short',
    });
    await contactPage.submit();
    await expect(contactPage.text('Email format is invalid')).toBeVisible();
    await expect(contactPage.text('Message must be minimal 50 characters')).toBeVisible();

    await contactPage.correctEmailAndMessage(
      'pat.tester@example.com',
      'I would appreciate your help with a warranty question about a recent purchase.',
    );
    await expect(contactPage.text('Message must be minimal 50 characters')).toBeHidden();
    await contactPage.submit();
    await expect(contactPage.text('Thanks for your message! We will contact you shortly.')).toBeVisible();
  });

  test('TC-02 — Cart: quantities, totals and removing an item', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);
    const cartPage = new CartPage(page);

    await homePage.goto();
    await homePage.filterByCategory('Pliers');
    await homePage.openProduct('Slip Joint Pliers');

    await productPage.increaseQuantity.click();
    await productPage.increaseQuantity.click();
    await productPage.addProductToCart();
    await expect(productPage.toastWithText('Product added to shopping cart.')).toBeVisible();
    await expect(productPage.header.cart).toContainText('3');

    await productPage.header.openCart();
    await expect(cartPage.row('Slip Joint Pliers')).toContainText('$27.51');
    await expect(cartPage.total).toContainText('$27.51');
    await cartPage.setQuantity('Slip Joint Pliers', 1);
    await expect(cartPage.toastWithText('Product quantity updated.')).toBeVisible();
    await expect(cartPage.row('Slip Joint Pliers')).toContainText('$9.17');
    await expect(cartPage.total).toContainText('$9.17');
    await expect(cartPage.header.cart).toContainText('1');

    await cartPage.removeProduct('Slip Joint Pliers');
    await expect(cartPage.toastWithText('Product deleted.')).toBeVisible();
    await expect(cartPage.emptyMessage).toBeVisible();
  });

  test('TC-03 an out-of-stock product cannot be added to the cart', async ({ page }) => {
    const homePage = new HomePage(page);
    const productPage = new ProductPage(page);

    await homePage.goto();
    // Wait for the initial product list so the search below is not overwritten by a late page load.
    await expect(homePage.products).not.toHaveCount(0);

    await homePage.enterSearchTerm('long nose');
    const searchResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/products/search'),
    );
    await homePage.submitSearch();
    const searchResponse = await searchResponsePromise;
    expect(searchResponse.ok(), 'Product search request should succeed').toBe(true);
    await expect(homePage.searchResultCount).toHaveText("1 product found for 'long nose'");
    await expect(homePage.productCard('Long Nose Pliers')).toContainText('Out of stock');

    await homePage.openProduct('Long Nose Pliers');
    await expect(productPage.name).toHaveText('Long Nose Pliers');

    await expect(productPage.addToCart).toBeDisabled();
    await expect(productPage.quantity).toBeDisabled();
    await expect(productPage.increaseQuantity).toBeDisabled();
    await expect(productPage.decreaseQuantity).toBeDisabled();
  });

  test('TC-04 filtering by Drill and sorting by price lists the drills cheapest first', async ({ page }) => {
    const homePage = new HomePage(page);

    await homePage.goto();
    await expect(homePage.products).not.toHaveCount(0);

    await homePage.filterByCategory('Drill');
    await expect(homePage.products).toHaveCount(2);
    await homePage.sortBy('Price (Low - High)');

    // Exactly two products are listed, cheapest first. toHaveText with an array checks both the count and the order.
    await expect(homePage.products).toHaveText([
      'Cordless Drill 12V',
      'Cordless Drill 24V',
    ]);

    // Check each price inside its own product card, so a price attached to the wrong product fails the test.
    await expect(homePage.productCard('Cordless Drill 12V')).toContainText('$46.50');
    await expect(homePage.productCard('Cordless Drill 24V')).toContainText('$66.54');

    // The shop sells four cordless drills, but only two are listed here because the default price range is 0-100$
    // I verified this manually by adjusting the price range 0-200, the other two drills which have prices more than 100$ are listed.
  });
});
