# SCRUM-102 – Toolshop Cart & Checkout: homework test plan

**Story:** `.github/agents/user-stories/SCRUM-102-toolshop-checkout-story.md`
**Application:** http://45.77.169.70:4200 (shared by the whole cohort)
**Seed:** `products/toolshop/seed.spec.ts`

## Conventions

- Every test makes its own data: products come from the `catalogue` fixture, a guest from the `guest` fixture, a signed-in customer from the `customer` fixture.
- Exact messages come from the user story (`MESSAGES`, `PAYMENT_ERRORS` in `products/toolshop/models/checkout-messages.const.ts`).
- Only `order-confirmation.spec.ts` places orders: 2 per browser per run (TC-6.1 guest, TC-6.2 logged in).
- The rejected sign-in uses an email with no account (`createUnknownEmail()`); a wrong password is never sent to a demo account.

## AC → scenario table

| AC / BR | Scenario | Spec file (`products/toolshop/specs/…`) |
|---|---|---|
| AC1 | TC-1.1 product page shows name, price, description, quantity 1, enabled button | `regression/cart/add-to-cart.spec.ts` |
| AC1, BR3 | TC-1.2 quantity 3 → toast "Product added to shopping cart." and badge 3 | same |
| AC1 | TC-1.3 a second product adds to the badge and to the cart (quantities per row) | same |
| AC1, BR8 | TC-1.4 out-of-stock product: "Out of stock" label, button disabled, badge stays hidden | same |
| AC2, BR4 | TC-2.1 columns, line totals, cart total = sum, Continue Shopping / Proceed buttons | `regression/cart/cart.spec.ts` |
| AC2 | TC-2.2 change quantity → "Product quantity updated.", line total, cart total, badge | same |
| AC2 | TC-2.3 delete item → "Product deleted.", row gone, total and badge updated | same |
| AC3 | TC-3.1 two tabs, sign-in form labels, Login, Register and Forgot links | `regression/auth/sign-in.spec.ts` |
| AC3 | TC-3.2 valid sign-in → greeting with the full name, Proceed enabled, step 3 opens | same |
| AC3 | TC-3.3 unknown email → "Invalid email or password", stays on step 2 | same |
| AC3a, BR1 | TC-3a.1 guest tab hint, fields, button | `regression/guest/guest-checkout.spec.ts` |
| AC3a | TC-3a.2 all empty → three "… is required" messages, stays on step 2 | same |
| AC3a | TC-3a.3 `not-an-email` → "Email format is invalid" | same |
| AC3a | TC-3a.4 valid guest → "Continuing as guest: …", step 3 starts with six empty fields | same |
| AC4 | TC-4.1 six fields, hint, Proceed disabled | `regression/billing/billing-address.spec.ts` |
| AC4 | TC-4.2 lookup fills Street, City, State | same |
| AC4, BR5 | TC-4.3 empty City → Proceed disabled, no inline error | same |
| AC4, BR5 | TC-4.4 empty Street keeps Proceed enabled (**DEF-01**, `test.fail()`) | same |
| AC4 | TC-4.5 complete address opens Payment, Confirm disabled | same |
| AC5 | TC-5.1 Confirm disabled before a method; dropdown lists five methods | `regression/payment/payment.spec.ts` |
| AC5 | TC-5.2 fields of each of the five methods | same |
| AC5 | TC-5.3 Credit Card: card format, date format, past date, CVV 2 digits and letters | same |
| AC5 | TC-5.4 CVV of 3 and 4 digits accepted (boundary) | same |
| AC5 | TC-5.5 Bank Transfer: `Bank 123`, `Bank@#`, `Guest@#`, `abc123`, `12-34 56` | same |
| AC5 | TC-5.6 Gift Card: `12`, `1234-5678`, `ABC 123`, code `12`, `12-3` | same |
| AC5 | TC-5.7 values kept when switching methods and back | same |
| AC5, Known Issue 1 | TC-5.8 Confirm stays disabled on an untouched Credit Card form (`test.fail()`) | same |
| AC6, BR7 | TC-6.1 guest order: "Payment was successful", invoice number, badge gone | `integration/orders/order-confirmation.spec.ts` |
| AC6, BR7 | TC-6.2 logged-in order: invoice row found by its number under Invoices, with street, date and total | same |

## Out of scope / gaps

- Known Issue 2 ("Unknown error" for Buy Now Pay Later): it only shows in a window of a few hundred ms, which is not reliable in automation.
- Over-long Gift Card values (25 characters): the input cuts them, so no message can be asserted (DEF-02).
- BR2 (empty cart cannot proceed), quantity limits 1 and 99, "already logged in" at step 2 on entry, Firefox: not covered here.
