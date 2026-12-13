import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

export type ContactMessage = {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
};

// Page object for the contact form (/contact).
export class ContactPage {
  readonly header: Header;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly subject: Locator;
  readonly message: Locator;
  readonly send: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.firstName = page.getByLabel('First name');
    this.lastName = page.getByLabel('Last name');
    this.email = page.getByLabel('Email address');
    this.subject = page.getByLabel('Subject');
    this.message = page.getByLabel('Message *');
    this.send = page.getByRole('button', { name: 'Send', exact: true });
  }

  // Validation errors and the success notice are plain text on the page.
  text(content: string): Locator {
    return this.page.getByText(content);
  }

  async fillForm(contact: ContactMessage) {
    await this.firstName.fill(contact.firstName);
    await this.lastName.fill(contact.lastName);
    await this.email.fill(contact.email);
    await this.subject.selectOption({ label: contact.subject });
    await this.message.fill(contact.message);
  }

  async correctEmailAndMessage(email: string, message: string) {
    await this.email.fill(email);
    await this.message.fill(message);
    await this.message.press('Tab');
  }

  async submit() {
    await this.send.click();
  }
}
