import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for the shopping cart (first step of /checkout).
export class CartPage {
  readonly header: Header;
  readonly toast: Locator;
  readonly productTitles: Locator;
  readonly total: Locator;
  readonly emptyMessage: Locator;
  readonly proceedToCheckout: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.toast = page.getByRole('alert');
    this.productTitles = page.getByTestId('product-title');
    this.total = page.getByTestId('cart-total');
    this.emptyMessage = page.getByText('The cart is empty. Nothing to display.');
    this.proceedToCheckout = page.getByRole('button', { name: 'Proceed to checkout' });
  }

  toastWithText(text: string): Locator {
    return this.toast.filter({ hasText: text });
  }

  row(productName: string): Locator {
    return this.page.getByRole('row').filter({ hasText: productName });
  }

  lineTotal(productName: string): Locator {
    return this.row(productName).getByRole('cell').nth(3);
  }

  quantity(productName: string): Locator {
    return this.row(productName).getByRole('spinbutton');
  }

  async setQuantity(productName: string, quantity: number) {
    const field = this.quantity(productName);
    await field.fill(String(quantity));
    await field.press('Tab');
  }

  async removeProduct(productName: string) {
    // The remove control is an icon-only link with no accessible name, so scope its link locator to this product's row.
    await this.row(productName).locator('a').click();
  }

  async reload() {
    await this.page.reload();
  }
}
