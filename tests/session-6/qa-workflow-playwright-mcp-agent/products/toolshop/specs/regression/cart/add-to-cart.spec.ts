// SCRUM-102 AC1 – add a product to the cart. Plan: specs/SCRUM-102-homework-test-plan.md. Places no order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { money } from '../../../helpers/price.helper';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC1 – Add Product to Cart', {
  tag: ['@toolshop', '@UI', '@cart', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC1, BR3, BR8' }],
}, () => {
  test('TC-1.1: Product page shows its details and a quantity of 1', tc('TC-1.1'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    const productPage = ui.toolshop.productPage;

    // Act
    await checkout.openProduct(product);

    // Assert
    await expect(productPage.elements.productHeading(product.name)).toBeVisible();
    await expect(productPage.elements.priceText(money(product.price))).toBeVisible();
    await expect(productPage.elements.descriptionText(product.description)).toBeVisible();
    await expect(productPage.elements.quantityInput()).toHaveValue('1');
    await expect(productPage.elements.addToCartButton()).toBeEnabled();
  });

  test('TC-1.2: A quantity above 1 shows the toast and sets the badge to that quantity', tc('TC-1.2', { tier: '@smoke' }), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    await checkout.openProduct(product);

    // Act
    await ui.toolshop.productPage.setQuantity(3);
    await ui.toolshop.productPage.addToCart();

    // Assert
    await checkout.expectToast(MESSAGES.added);
    await checkout.expectCartBadge('3');
  });

  test('TC-1.3: Adding a second product adds its quantity to the badge and to the cart', tc('TC-1.3'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [first, second] = await catalogue.inStock(2);

    // Act
    await checkout.addToCart(first, 2, 2);
    await checkout.addToCart(second, 1);

    await checkout.openCart();

    // Assert
    const cart = ui.toolshop.cartPage;
    await checkout.expectCartBadge('3');
    await expect(cart.elements.rowQuantityInput(first.name)).toHaveValue('2');
    await expect(cart.elements.rowQuantityInput(second.name)).toHaveValue('1');
  });

  test('TC-1.4: An out-of-stock product cannot be added to the cart', tc('TC-1.4'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const product = await catalogue.outOfStock();
    const productPage = ui.toolshop.productPage;

    // Act
    await checkout.openProduct(product);

    // Assert
    await expect(productPage.elements.outOfStockLabel()).toBeVisible();
    await expect(productPage.elements.addToCartButton()).toBeDisabled();
    await expect(productPage.header.elements.cartBadge()).toBeHidden();
  });
});
