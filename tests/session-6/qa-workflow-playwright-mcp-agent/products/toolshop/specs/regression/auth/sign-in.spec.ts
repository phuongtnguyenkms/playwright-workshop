// SCRUM-102 AC3 – sign in on step 2. Plan: specs/SCRUM-102-homework-test-plan.md. Places no order.
// The rejected sign-in uses an email with no account: a wrong password on a demo account would lock it for the cohort.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';
import { createUnknownEmail } from '../../../models/guest.template';

test.describe('AC3 – Sign In (Step 2)', {
  tag: ['@toolshop', '@UI', '@auth', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC3, BR1' }],
}, () => {
  test.beforeEach(async ({ checkout, catalogue }) => {
    const [product] = await catalogue.inStock();
    await checkout.addToCart(product, 1, 1);
    await checkout.openCart();
    await checkout.proceedFromCart();
  });

  test('TC-3.1: Step 2 offers the Sign in and Continue as Guest tabs with the sign-in form', tc('TC-3.1'), async ({ ui }) => {
    // Arrange
    const signIn = ui.toolshop.signInStepPage;

    // Assert
    await expect(signIn.elements.signInTab()).toBeVisible();
    await expect(ui.toolshop.guestStepPage.elements.guestTab()).toBeVisible();
    await expect(signIn.elements.emailLabel()).toBeVisible();
    await expect(signIn.elements.passwordLabel()).toBeVisible();
    await expect(signIn.elements.loginButton()).toBeVisible();
    await expect(signIn.elements.registerLink()).toBeVisible();
    await expect(signIn.elements.forgotPasswordLink()).toBeVisible();
  });

  test('TC-3.2: A valid customer signs in and can proceed to checkout', tc('TC-3.2', { tier: '@smoke' }), async ({ ui, checkout, customer }) => {
    // Act
    await checkout.signInOnStep2(customer);

    // Assert
    await expect(ui.toolshop.signInStepPage.elements.greetingText(customer.name)).toBeVisible();
    await expect(ui.toolshop.signInStepPage.elements.proceedButton()).toBeEnabled();

    // Act
    await checkout.proceedAsCustomerToBilling();

    // Assert
    await expect(ui.toolshop.billingAddressPage.elements.lookupHintText()).toBeVisible();
  });

  test('TC-3.3: Credentials with no account are rejected and the customer stays on step 2', tc('TC-3.3'), async ({ ui, checkout, uniqueId }) => {
    // Arrange
    const signIn = ui.toolshop.signInStepPage;

    // Act
    await checkout.submitRejectedLogin(createUnknownEmail(uniqueId), 'not-a-real-password');

    // Assert
    await expect(signIn.elements.loginErrorText()).toHaveText(MESSAGES.invalidLogin);
    await expect(signIn.elements.loginButton()).toBeVisible();
    await expect(signIn.elements.anyGreetingText()).toBeHidden();
  });
});
