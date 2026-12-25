// SCRUM-102 AC6 – order confirmation. Plan: specs/SCRUM-102-homework-test-plan.md.
// Places exactly 2 real orders per browser per run: one guest (TC-6.1) and one logged-in (TC-6.2).
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { money } from '../../../helpers/price.helper';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC6 – Order Confirmation', {
  tag: ['@toolshop', '@UI', '@orders', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC6, BR7' }],
}, () => {
  test('TC-6.1: A guest pays and receives an invoice number, and the cart is empty', tc('TC-6.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue, guest }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    const payment = ui.toolshop.paymentPage;
    await checkout.reachPaymentAsGuest(product, guest);
    await checkout.payWith('credit-card');

    // Act: the first Confirm shows "Payment was successful", the second places the order
    const invoiceNumber = await checkout.confirmOrder();

    // Assert
    await expect(payment.elements.orderConfirmationText()).toHaveText(MESSAGES.invoice);
    expect(invoiceNumber).toMatch(MESSAGES.invoiceNumber);
    await expect(payment.header.elements.cartBadge()).toBeHidden();
  });

  test('TC-6.2: A logged-in customer finds the new invoice in My account → Invoices', tc('TC-6.2', { tier: '@smoke' }), async ({ ui, checkout, catalogue, customer }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    const invoices = ui.toolshop.invoicesPage;
    const street = await checkout.reachPaymentAsCustomer(product, customer);
    await checkout.payWith('bank-transfer');

    // Act
    const invoiceNumber = await checkout.confirmOrder();
    await invoices.open();

    // Assert: the demo accounts are shared, so the row is found by its number, not by position
    expect(invoiceNumber).toMatch(MESSAGES.invoiceNumber);
    const row = invoices.elements.invoiceRow(invoiceNumber);
    await expect(row).toBeVisible();
    await expect(row).toContainText(street);
    await expect(row).toContainText(money(product.price));
    await expect(row).toContainText(/\d{4}-\d{2}-\d{2}/);
  });
});
