// SCRUM-102 AC2 – review and update the cart (step 1). Plan: specs/SCRUM-102-homework-test-plan.md. Places no order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { lineTotal, money } from '../../../helpers/price.helper';
import { CART_COLUMNS, MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC2 – Cart Review & Update (Step 1)', {
  tag: ['@toolshop', '@UI', '@cart', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC2, BR2, BR3, BR4' }],
}, () => {
  test('TC-2.1: Cart shows each line and the total as the sum of the line totals', tc('TC-2.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [first, second] = await catalogue.inStock(2);
    const cart = ui.toolshop.cartPage;
    await checkout.addToCart(first, 2, 2);
    await checkout.addToCart(second, 1, 3);

    // Act
    await checkout.openCart();

    // Assert
    for (const column of CART_COLUMNS) await expect(cart.elements.columnHeader(column)).toBeVisible();
    await expect(cart.elements.rowQuantityInput(first.name)).toHaveValue('2');
    await expect(cart.elements.rowUnitPriceText(first.name)).toHaveText(money(first.price));
    await expect(cart.elements.rowLineTotalText(first.name)).toHaveText(money(lineTotal(first.price, 2)));
    await expect(cart.elements.rowLineTotalText(second.name)).toHaveText(money(lineTotal(second.price, 1)));
    await expect(cart.elements.cartTotalText()).toHaveText(money(lineTotal(first.price, 2) + lineTotal(second.price, 1)));
    await expect(cart.elements.continueShoppingButton()).toBeVisible();
    await expect(cart.elements.proceedButton()).toBeVisible();
  });

  test('TC-2.2: Changing a quantity updates the toast, line total, cart total and badge', tc('TC-2.2'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [first, second] = await catalogue.inStock(2);
    const cart = ui.toolshop.cartPage;
    await checkout.addToCart(first, 1, 1);
    await checkout.addToCart(second, 1, 2);
    await checkout.openCart();

    // Act
    await cart.changeQuantity(first.name, 3);

    // Assert
    await checkout.expectToast(MESSAGES.updated);
    await expect(cart.elements.rowLineTotalText(first.name)).toHaveText(money(lineTotal(first.price, 3)));
    await expect(cart.elements.cartTotalText()).toHaveText(money(lineTotal(first.price, 3) + second.price));
    await checkout.expectCartBadge('4');
  });

  test('TC-2.3: Deleting an item removes it and updates the total and badge', tc('TC-2.3'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [first, second] = await catalogue.inStock(2);
    const cart = ui.toolshop.cartPage;
    await checkout.addToCart(first, 1, 1);
    await checkout.addToCart(second, 2, 3);
    await checkout.openCart();

    // Act
    await cart.deleteItem(first.name);

    // Assert
    await checkout.expectToast(MESSAGES.deleted);
    await expect(cart.elements.productRow(first.name)).toHaveCount(0);
    await expect(cart.elements.cartTotalText()).toHaveText(money(lineTotal(second.price, 2)));
    await checkout.expectCartBadge('2');
  });
});
