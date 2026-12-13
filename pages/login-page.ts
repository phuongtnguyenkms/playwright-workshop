import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for the login page (/auth/login).
// Locators are defined once, in the constructor. Methods are named after what the user does.
// Assertions stay in the tests, not in the page object.

export class LoginPage {
  readonly header: Header;
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.email = page.getByLabel('Email address');
    // getByLabel('Password') also matches the "Forgot your Password?" link, so go one rung down the ladder.
    this.password = page.getByPlaceholder('Your password');
    this.submit = page.getByRole('button', { name: 'Login' });
    this.error = page.getByTestId('login-error');
  }

  async goto() {
    await this.page.goto('/auth/login');
  }

  async login(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}
