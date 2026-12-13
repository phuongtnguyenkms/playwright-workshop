import type { Locator, Page } from '@playwright/test';

// The header is on every page, so its locators live here once. Page objects expose it as `header`.
export class Header {
  readonly home: Locator;
  readonly categories: Locator;
  readonly contact: Locator;
  readonly signIn: Locator;
  readonly accountMenu: Locator;
  readonly cart: Locator;
  readonly cartQuantity: Locator;
  readonly languageButton: Locator;
  readonly myAccountLink: Locator;
  readonly myFavoritesLink: Locator;

  constructor(private readonly page: Page) {
    this.home = page.getByTestId('nav-home');
    this.categories = page.getByTestId('nav-categories');
    this.contact = page.getByTestId('nav-contact');
    this.signIn = page.getByTestId('nav-sign-in');
    this.accountMenu = page.getByTestId('nav-menu');
    this.cart = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.languageButton = page.getByTestId('language-select');
    this.myAccountLink = page.getByTestId('nav-my-account');
    this.myFavoritesLink = page.getByTestId('nav-my-favorites');
  }

  menuLink(name: string): Locator {
    return this.page.getByRole('link', { name, exact: true });
  }

  async switchLanguage(code: string) {
    await this.languageButton.click();
    await this.page.getByTestId(`lang-${code}`).click();
  }

  async openContact() {
    await this.contact.click();
  }

  async openMyFavorites() {
    await this.accountMenu.click();
    await this.myFavoritesLink.click();
  }

  async openCart() {
    await this.cart.click();
  }
}
