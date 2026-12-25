// SCRUM-102 AC4 – billing address (step 3). Plan: specs/SCRUM-102-homework-test-plan.md. Places no order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { createAddress } from '../../../models/address.template';

test.describe('AC4 – Billing Address (Step 3)', {
  tag: ['@toolshop', '@UI', '@billing', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC4, BR5' }],
}, () => {
  test.beforeEach(async ({ checkout, catalogue, guest }) => {
    const [product] = await catalogue.inStock();
    await checkout.reachBillingAsGuest(product, guest);
  });

  test('TC-4.1: Step 3 shows the six fields, the lookup hint and a disabled next button', tc('TC-4.1'), async ({ ui }) => {
    // Arrange
    const billing = ui.toolshop.billingAddressPage;

    // Assert
    for (const field of billing.elements.addressFields()) await expect(field).toBeVisible();
    await expect(billing.elements.lookupHintText()).toBeVisible();
    await expect(billing.elements.proceedButton()).toBeDisabled();
  });

  test('TC-4.2: Country, postal code and house number fill street, city and state', tc('TC-4.2', { tier: '@smoke' }), async ({ ui, checkout }) => {
    // Arrange
    const billing = ui.toolshop.billingAddressPage;

    // Act
    await checkout.fillBillingAddress();

    // Assert
    await expect(billing.elements.streetInput()).not.toHaveValue('');
    await expect(billing.elements.cityInput()).not.toHaveValue('');
    await expect(billing.elements.stateInput()).not.toHaveValue('');
    await expect(billing.elements.proceedButton()).toBeEnabled();
  });

  test('TC-4.3: A missing mandatory field disables the next button without an error message', tc('TC-4.3'), async ({ ui, checkout }) => {
    // Arrange
    const billing = ui.toolshop.billingAddressPage;
    await checkout.fillBillingAddress();

    // Act
    await billing.elements.cityInput().fill('');
    await billing.elements.cityInput().blur();

    // Assert
    await expect(billing.elements.proceedButton()).toBeDisabled();
    await expect(billing.elements.inlineErrorAlert()).toHaveCount(0);
  });

  // DEF-01: the app disables the next button when Street is empty, but BR5 says Street is optional.
  test('TC-4.4: Street is optional: clearing it keeps the next button enabled', tc('TC-4.4', { issue: 'DEF-01: Street behaves as mandatory; SCRUM-102 BR5 says it is optional' }), async ({ ui, checkout }) => {
    test.fail();
    // Arrange
    const billing = ui.toolshop.billingAddressPage;
    await checkout.fillBillingAddress();

    // Act
    await billing.clearStreet();

    // Assert
    await expect(billing.elements.streetInput()).toHaveValue('');
    await expect(billing.elements.proceedButton()).toBeEnabled();
  });

  test('TC-4.5: A complete address moves the guest to the Payment step', tc('TC-4.5'), async ({ ui, checkout }) => {
    // Arrange
    await checkout.fillBillingAddress();

    // Act
    await checkout.proceedToPayment();

    // Assert
    await expect(ui.toolshop.paymentPage.elements.methodSelect()).toBeVisible();
    await expect(ui.toolshop.paymentPage.elements.confirmButton()).toBeDisabled();
  });
});
