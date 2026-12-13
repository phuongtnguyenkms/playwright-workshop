import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for a product page (/product/<id>).
// Product ids change when the data is reset, so there is no goto(id): open a product
// the way a user does (see openFromHomePage below).

export class ProductPage {
  readonly header: Header;
  readonly name: Locator;
  readonly addToCart: Locator;
  readonly addToFavourites: Locator;
  readonly toast: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.name = page.getByTestId('product-name');
    this.addToCart = page.getByTestId('add-to-cart');
    this.addToFavourites = page.getByTestId('add-to-favorites');
    this.toast = page.getByRole('alert');
  }

  async openFromHomePage(productName: string) {
    await this.page.goto('/');
    await this.page.getByRole('link', { name: productName }).click();
  }

  async addProductToCart() {
    await this.addToCart.click();
  }

  async addProductToFavourites() {
    await this.addToFavourites.click();
  }
}
