// SCRUM-102 AC5 – payment method selection (step 4). Plan: specs/SCRUM-102-homework-test-plan.md.
// No test here clicks Confirm on a valid form, so no order is placed.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { INSTALLMENT_LABELS, PAYMENT_ERRORS, PAYMENT_METHOD_LABELS } from '../../../models/checkout-messages.const';
import { createBankTransfer, createCreditCard, createGiftCard } from '../../../models/payment.template';

test.describe('AC5 – Payment Method Selection (Step 4)', {
  tag: ['@toolshop', '@UI', '@payment', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC5, BR6' }],
}, () => {
  test.beforeEach(async ({ checkout, catalogue, guest }) => {
    const [product] = await catalogue.inStock();
    await checkout.reachPaymentAsGuest(product, guest);
  });

  test('TC-5.1: Confirm is disabled until a method is chosen, and the dropdown lists the five methods', tc('TC-5.1'), async ({ ui }) => {
    // Arrange
    const payment = ui.toolshop.paymentPage;

    // Assert
    await expect(payment.elements.confirmButton()).toBeDisabled();
    await expect(payment.elements.methodOptions()).toHaveText(PAYMENT_METHOD_LABELS);
  });

  test('TC-5.2: Each method shows its own fields', tc('TC-5.2', { tier: '@smoke' }), async ({ ui }) => {
    // Arrange
    const payment = ui.toolshop.paymentPage;
    const fieldsOf = {
      'bank-transfer': ['Bank Name', 'Account Name', 'Account Number'],
      'credit-card': ['Credit Card Number', 'Expiration Date', 'CVV', 'Card Holder Name'],
      'gift-card': ['Gift Card Number', 'Validation Code'],
    } as const;

    // Act and assert
    for (const [method, labels] of Object.entries(fieldsOf)) {
      await test.step(`${method} shows ${labels.length} fields`, async () => {
        await payment.chooseMethod(method as keyof typeof fieldsOf);
        for (const label of labels) await expect(payment.elements.fieldInput(label)).toBeVisible();
        await expect(payment.elements.anyTextboxInput()).toHaveCount(labels.length);
      });
    }

    await test.step('cash-on-delivery shows no field', async () => {
      await payment.chooseMethod('cash-on-delivery');
      await expect(payment.elements.anyTextboxInput()).toHaveCount(0);
    });

    await test.step('buy-now-pay-later shows the installments', async () => {
      await payment.chooseMethod('buy-now-pay-later');
      await expect(payment.elements.installmentOptions()).toHaveText(INSTALLMENT_LABELS);
      await expect(payment.elements.anyTextboxInput()).toHaveCount(0);
    });
  });

  test('TC-5.3: Invalid Credit Card values show their message and keep Confirm disabled', tc('TC-5.3'), async ({ ui, checkout }) => {
    // Arrange
    await ui.toolshop.paymentPage.chooseMethod('credit-card');

    // Act and assert
    await checkout.expectFieldRejected('Credit Card Number', '1234567812345678', PAYMENT_ERRORS.cardNumber);
    await checkout.expectFieldRejected('Expiration Date', '13/2020', PAYMENT_ERRORS.dateFormat);
    await checkout.expectFieldRejected('Expiration Date', '12/2020', PAYMENT_ERRORS.datePast);
    await checkout.expectFieldRejected('CVV', '12', PAYMENT_ERRORS.cvv);
    await checkout.expectFieldRejected('CVV', 'abc', PAYMENT_ERRORS.cvv);
  });

  test('TC-5.4: A CVV of 3 or 4 digits is accepted', tc('TC-5.4'), async ({ ui, checkout }) => {
    // Arrange
    await ui.toolshop.paymentPage.chooseMethod('credit-card');
    await checkout.fillCreditCard({ cvv: '' });

    // Act and assert
    await checkout.expectFieldAccepted('CVV', '123', PAYMENT_ERRORS.cvv);
    await checkout.expectFieldAccepted('CVV', '1234', PAYMENT_ERRORS.cvv);
  });

  test('TC-5.5: Invalid Bank Transfer values show their message and keep Confirm disabled', tc('TC-5.5'), async ({ ui, checkout }) => {
    // Arrange
    await ui.toolshop.paymentPage.chooseMethod('bank-transfer');

    // Act and assert
    await checkout.expectFieldRejected('Bank Name', 'Bank 123', PAYMENT_ERRORS.bankName);
    await checkout.expectFieldRejected('Bank Name', 'Bank@#', PAYMENT_ERRORS.bankName);
    await checkout.expectFieldRejected('Account Name', 'Guest@#', PAYMENT_ERRORS.accountName);
    await checkout.expectFieldRejected('Account Number', 'abc123', PAYMENT_ERRORS.accountNumber);
    await checkout.expectFieldRejected('Account Number', '12-34 56', PAYMENT_ERRORS.accountNumber);
  });

  test('TC-5.6: Invalid Gift Card values show their message and keep Confirm disabled', tc('TC-5.6'), async ({ ui, checkout }) => {
    // Arrange
    await ui.toolshop.paymentPage.chooseMethod('gift-card');

    // Act and assert
    await checkout.expectFieldRejected('Gift Card Number', '12', PAYMENT_ERRORS.giftCardNumber);
    await checkout.expectFieldRejected('Gift Card Number', '1234-5678', PAYMENT_ERRORS.giftCardNumber);
    await checkout.expectFieldRejected('Gift Card Number', 'ABC 123', PAYMENT_ERRORS.giftCardNumber);
    await checkout.expectFieldRejected('Validation Code', '12', PAYMENT_ERRORS.validationCode);
    await checkout.expectFieldRejected('Validation Code', '12-3', PAYMENT_ERRORS.validationCode);
  });

  test('TC-5.7: Values entered for a method are kept when switching to another method and back', tc('TC-5.7'), async ({ ui, checkout }) => {
    // Arrange
    const payment = ui.toolshop.paymentPage;
    const card = createCreditCard();
    const bank = createBankTransfer();
    const gift = createGiftCard();
    await payment.chooseMethod('credit-card');
    await checkout.fillCreditCard();
    await payment.chooseMethod('bank-transfer');
    await checkout.fillBankTransfer();
    await payment.chooseMethod('gift-card');
    await checkout.fillGiftCard();

    // Act
    await payment.chooseMethod('credit-card');

    // Assert
    await expect(payment.elements.fieldInput('Credit Card Number')).toHaveValue(card.number);
    await expect(payment.elements.fieldInput('Expiration Date')).toHaveValue(card.expiry);
    await expect(payment.elements.fieldInput('CVV')).toHaveValue(card.cvv);
    await expect(payment.elements.fieldInput('Card Holder Name')).toHaveValue(card.holder);

    // Act
    await payment.chooseMethod('bank-transfer');

    // Assert
    await expect(payment.elements.fieldInput('Bank Name')).toHaveValue(bank.bankName);
    await expect(payment.elements.fieldInput('Account Number')).toHaveValue(bank.accountNumber);

    // Act
    await payment.chooseMethod('gift-card');

    // Assert
    await expect(payment.elements.fieldInput('Gift Card Number')).toHaveValue(gift.number);
  });

  // KI-1: the page validates a field only after it was touched, so Confirm is enabled on an empty form.
  test('TC-5.8: Confirm stays disabled on an untouched empty Credit Card form', tc('TC-5.8', { issue: 'KI-1: Confirm is enabled on an untouched, empty payment form' }), async ({ ui }) => {
    test.fail();
    // Arrange
    const payment = ui.toolshop.paymentPage;

    // Act
    await payment.chooseMethod('credit-card');

    // Assert
    await expect(payment.elements.confirmButton()).toBeDisabled();
  });
});
