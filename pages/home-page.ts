import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for the product list on the home page (/): search, category filters, sorting, price range.
export class HomePage {
  readonly header: Header;
  readonly products: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly searchResultCount: Locator;
  readonly sort: Locator;
  readonly minimumPrice: Locator;
  readonly maximumPrice: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.products = page.getByRole('heading', { level: 5 });
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.searchBox = page.getByRole('textbox', { name: 'Search' });
    this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.searchResultCount = page.getByTestId('search-result-count');
    this.sort = page.getByRole('combobox', { name: 'sort' });
    this.minimumPrice = page.getByRole('slider', { name: 'ngx-slider', exact: true });
    this.maximumPrice = page.getByRole('slider', { name: 'ngx-slider-max' });
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  categoryFilter(name: string): Locator {
    return this.page.getByRole('checkbox', { name, exact: true });
  }

  productCard(name: string): Locator {
    return this.page.getByRole('link', { name });
  }

  async filterByCategory(name: string) {
    await this.categoryFilter(name).check();
  }

  async sortBy(label: string) {
    await this.sort.selectOption({ label });
  }

  async enterSearchTerm(term: string) {
    await this.searchBox.fill(term);
  }

  async submitSearch() {
    await this.searchButton.click();
  }

  // Exact heading match: "Claw Hammer" must not also match "Claw Hammer with Shock Reduction Grip".
  async openProduct(name: string) {
    await this.page.getByRole('heading', { name, exact: true, level: 5 }).click();
  }

  async setMaximumPriceToTop() {
    await this.maximumPrice.press('End');
  }

  // The sliders are keyboard-driven so the test does not depend on pixel positions.
  async pressOnMinimumPrice(key: string) {
    await this.minimumPrice.press(key);
  }
}
