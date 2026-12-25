// SCRUM-102 AC3a – continue as a guest on step 2. Plan: specs/SCRUM-102-homework-test-plan.md. Places no order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC3a – Guest Checkout (Step 2)', {
  tag: ['@toolshop', '@UI', '@guest', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC3a, BR1' }],
}, () => {
  test.beforeEach(async ({ ui, checkout, catalogue }) => {
    const [product] = await catalogue.inStock();
    await checkout.addToCart(product, 1, 1);
    await checkout.openCart();
    await checkout.proceedFromCart();
    await ui.toolshop.guestStepPage.openTab();
  });

  test('TC-3a.1: The guest tab shows its hint, fields and button', tc('TC-3a.1'), async ({ ui }) => {
    // Arrange
    const guestStep = ui.toolshop.guestStepPage;

    // Assert
    await expect(guestStep.elements.hintText()).toBeVisible();
    await expect(guestStep.elements.emailInput()).toBeVisible();
    await expect(guestStep.elements.firstNameLabel()).toBeVisible();
    await expect(guestStep.elements.lastNameLabel()).toBeVisible();
    await expect(guestStep.elements.submitButton()).toBeVisible();
  });

  test('TC-3a.2: Empty fields show three required messages and keep the guest on step 2', tc('TC-3a.2'), async ({ ui }) => {
    // Arrange
    const guestStep = ui.toolshop.guestStepPage;

    // Act
    await guestStep.submit({});

    // Assert
    await expect(guestStep.elements.emailErrorText()).toHaveText(MESSAGES.guestEmailRequired);
    await expect(guestStep.elements.firstNameErrorText()).toHaveText(MESSAGES.guestFirstNameRequired);
    await expect(guestStep.elements.lastNameErrorText()).toHaveText(MESSAGES.guestLastNameRequired);
    await expect(guestStep.elements.anyConfirmationText()).toBeHidden();
    await expect(guestStep.elements.proceedButton()).toBeHidden();
  });

  test('TC-3a.3: An invalid email is rejected', tc('TC-3a.3'), async ({ ui, guest }) => {
    // Arrange
    const guestStep = ui.toolshop.guestStepPage;

    // Act
    await guestStep.submit({ ...guest, email: 'not-an-email' });

    // Assert
    await expect(guestStep.elements.emailErrorText()).toHaveText(MESSAGES.guestEmailInvalid);
    await expect(guestStep.elements.anyConfirmationText()).toBeHidden();
  });

  test('TC-3a.4: A valid guest continues and starts step 3 with an empty address', tc('TC-3a.4', { tier: '@smoke' }), async ({ ui, checkout, guest }) => {
    // Arrange
    const guestStep = ui.toolshop.guestStepPage;
    const billing = ui.toolshop.billingAddressPage;

    // Act
    await guestStep.submit(guest);

    // Assert
    await expect(guestStep.elements.confirmationText(guest)).toBeVisible();
    await expect(guestStep.elements.proceedButton()).toBeEnabled();

    // Act
    await checkout.proceedAsGuestToBilling();

    // Assert
    for (const field of billing.elements.addressFields()) await expect(field).toHaveValue('');
  });
});
