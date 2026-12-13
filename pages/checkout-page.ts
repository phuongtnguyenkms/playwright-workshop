import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

export type GuestDetails = { email: string; firstName: string; lastName: string };

// Page object for the checkout steps after the cart: sign-in / guest, billing address and payment.
export class CheckoutPage {
  readonly header: Header;
  readonly guestTab: Locator;
  readonly guestEmail: Locator;
  readonly guestFirstName: Locator;
  readonly guestLastName: Locator;
  readonly continueAsGuest: Locator;
  readonly proceedToCheckout: Locator;
  readonly country: Locator;
  readonly postalCode: Locator;
  readonly houseNumber: Locator;
  readonly street: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly paymentHeading: Locator;
  readonly paymentMethod: Locator;
  readonly bankName: Locator;
  readonly accountName: Locator;
  readonly accountNumber: Locator;
  readonly confirm: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.guestTab = page.getByRole('tab', { name: 'Continue as Guest' });
    this.guestEmail = page.getByRole('textbox', { name: 'Email address *' });
    this.guestFirstName = page.getByRole('textbox', { name: 'First name *' });
    this.guestLastName = page.getByRole('textbox', { name: 'Last name *' });
    this.continueAsGuest = page.getByRole('button', { name: 'Continue as Guest' });
    this.proceedToCheckout = page.getByRole('button', { name: 'Proceed to checkout' });
    this.country = page.getByLabel('Country');
    this.postalCode = page.getByLabel('Postal code');
    this.houseNumber = page.getByLabel('House number');
    this.street = page.getByLabel('Street');
    this.city = page.getByLabel('City');
    this.state = page.getByLabel('State');
    this.paymentHeading = page.getByRole('heading', { name: 'Payment' });
    this.paymentMethod = page.getByRole('combobox', { name: 'Payment Method' });
    this.bankName = page.getByLabel('Bank Name');
    this.accountName = page.getByLabel('Account Name');
    this.accountNumber = page.getByLabel('Account Number');
    this.confirm = page.getByRole('button', { name: 'Confirm' });
  }

  guestSummary(guest: GuestDetails): Locator {
    return this.page.getByText(
      `Continuing as guest: ${guest.firstName} ${guest.lastName} (${guest.email})`,
      { exact: true },
    );
  }

  async continueAsGuestWith(guest: GuestDetails) {
    await this.guestTab.click();
    await this.guestEmail.fill(guest.email);
    await this.guestFirstName.fill(guest.firstName);
    await this.guestLastName.fill(guest.lastName);
    await this.continueAsGuest.click();
  }

  async enterPostalCodeAndHouseNumber(postalCode: string, houseNumber: string) {
    await this.postalCode.fill(postalCode);
    await this.houseNumber.fill(houseNumber);
  }

  async selectCountry(label: string) {
    await this.country.selectOption({ label });
  }

  async enterStreetCityAndState(street: string, city: string, state: string) {
    await this.street.fill(street);
    await this.city.fill(city);
    await this.state.fill(state);
  }

  async chooseBankTransfer() {
    await this.paymentMethod.selectOption({ label: 'Bank Transfer' });
  }

  async fillBankDetails(bankName: string, accountName: string, accountNumber: string) {
    await this.bankName.fill(bankName);
    await this.accountName.fill(accountName);
    await this.accountNumber.fill(accountNumber);
  }
}
