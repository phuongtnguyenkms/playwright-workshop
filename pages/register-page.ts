import type { Locator, Page } from '@playwright/test';
import type { TestUser } from '../tests/session-3/homework/support/test-user';

// Page object for the registration page (/auth/register).
export class RegisterPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly dob: Locator;
  readonly country: Locator;
  readonly postalCode: Locator;
  readonly houseNumber: Locator;
  readonly street: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly phone: Locator;
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByLabel('First name');
    this.lastName = page.getByLabel('Last name');
    this.dob = page.getByLabel('Date of Birth');
    this.country = page.getByLabel('Country');
    this.postalCode = page.getByPlaceholder('Your Postcode');
    this.houseNumber = page.getByPlaceholder('e.g. 42');
    this.street = page.getByPlaceholder('Your Street');
    this.city = page.getByPlaceholder('Your City');
    this.state = page.getByPlaceholder('Your State');
    this.phone = page.getByPlaceholder('Your phone');
    this.email = page.getByLabel('Email address');
    // getByLabel('Password') is ambiguous with the show/hide button, so use the placeholder.
    this.password = page.getByPlaceholder('Your password');
    this.submit = page.getByRole('button', { name: 'Register' });
  }

  async goto() {
    await this.page.goto('/auth/register');
  }

  async register(user: TestUser) {
    await this.firstName.fill(user.firstName);
    await this.lastName.fill(user.lastName);
    await this.dob.fill(user.dob);
    await this.country.selectOption(user.country);
    await this.postalCode.fill(user.postalCode);
    await this.houseNumber.fill(user.houseNumber);
    await this.street.fill(user.street);
    await this.city.fill(user.city);
    await this.state.fill(user.state);
    await this.phone.fill(user.phone);
    await this.email.fill(user.email);
    await this.password.fill(user.password);
    await this.submit.click();
  }
}
