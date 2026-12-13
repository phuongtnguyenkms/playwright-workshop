import type { Locator, Page } from '@playwright/test';
import { Header } from './components/header';

// Page object for My favorites (/account/favorites).
export class FavoritesPage {
  readonly header: Header;
  readonly title: Locator;
  readonly heading: Locator;
  readonly cards: Locator;
  readonly emptyMessage: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.title = page.getByTestId('page-title');
    this.heading = page.getByRole('heading', { name: 'Favorites' });
    this.cards = page.locator('app-favorites').getByTestId(/^favorite-/);
    this.emptyMessage = page.getByText('There are no favorites yet');
  }

  card(productName: string): Locator {
    return this.cards.filter({ hasText: productName });
  }

  async removeFavorite(productName: string) {
    await this.card(productName).getByTestId('delete').click();
  }
}
