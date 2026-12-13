import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';
import { HomePage } from './home-page';

// Page object for a product page (/product/<id>).
// Product ids change when the data is reset, so there is no goto(id): open a product
// the way a user does (see openFromHomePage below).

export class ProductPage {
  readonly header: Header;
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly increaseQuantity: Locator;
  readonly decreaseQuantity: Locator;
  readonly addToCart: Locator;
  readonly addToFavourites: Locator;
  readonly toast: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByRole('spinbutton');
    this.increaseQuantity = page.getByRole('button', { name: /increase quantity/i });
    this.decreaseQuantity = page.getByRole('button', { name: /decrease quantity/i });
    this.addToCart = page.getByTestId('add-to-cart');
    this.addToFavourites = page.getByTestId('add-to-favorites');
    this.toast = page.getByRole('alert');
  }

  heading(productName: string): Locator {
    return this.page.getByRole('heading', { name: productName, exact: true, level: 1 });
  }

  toastWithText(text: string): Locator {
    return this.toast.filter({ hasText: text });
  }

  async openFromHomePage(productName: string) {
    const homePage = new HomePage(this.page);
    await homePage.goto();
    await homePage.openProduct(productName);
  }

  async setQuantity(quantity: number) {
    await this.quantity.fill(String(quantity));
  }

  async addProductToCart() {
    await this.addToCart.click();
  }

  async addProductToFavourites() {
    await this.addToFavourites.click();
  }
}
