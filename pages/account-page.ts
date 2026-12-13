import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for My account (/account).
export class AccountPage {
  readonly header: Header;
  readonly heading: Locator;

  constructor(page: Page) {
    this.header = new Header(page);
    this.heading = page.getByRole('heading', { name: 'My account' });
  }
}
