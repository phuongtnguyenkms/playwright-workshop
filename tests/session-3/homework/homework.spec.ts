import { test, expect } from '@playwright/test';
import { AccountPage } from '../../../pages/account-page';
import { FavoritesPage } from '../../../pages/favorites-page';
import { Header } from '../../../pages/components/header';
import { LoginPage } from '../../../pages/login-page';
import { ProductPage } from '../../../pages/product-page';
import { RegisterPage } from '../../../pages/register-page';
import languages from './data/languages.json';
import { createTestUser } from './support/test-user';

const THOR = 'Thor Hammer';
const PLIERS = 'Combination Pliers';

test.describe('Session 3 homework · new customer', () => {
  test('HW3-01 a new customer can register and log in', async ({ page }) => {
    const user = createTestUser();
    const registerPage = new RegisterPage(page);
    const loginPage = new LoginPage(page);
    const accountPage = new AccountPage(page);

    await registerPage.goto();
    await registerPage.register(user);
    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(loginPage.submit).toBeVisible();

    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/account$/);
    await expect(accountPage.heading).toBeVisible();
    await expect(accountPage.header.accountMenu).toContainText(`${user.firstName} ${user.lastName}`);
  });
});

test.describe('Session 3 homework · favourites', () => {
  test.beforeEach(async ({ page }) => {
    const user = createTestUser();
    const registerPage = new RegisterPage(page);
    const loginPage = new LoginPage(page);

    await registerPage.goto();
    await registerPage.register(user);
    await expect(page).toHaveURL(/\/auth\/login$/);
    await loginPage.login(user.email, user.password);
    await expect(new AccountPage(page).heading).toBeVisible();
  });

  test('HW3-02 favourites lists exactly what you added', async ({ page }) => {
    const productPage = new ProductPage(page);
    const favoritesPage = new FavoritesPage(page);

    await productPage.openFromHomePage(THOR);
    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product added to your favorites list.' })).toBeVisible();

    await productPage.openFromHomePage(PLIERS);
    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product added to your favorites list.' })).toBeVisible();

    await productPage.header.openMyFavorites();
    await expect(favoritesPage.cards).toHaveCount(2);
    await expect(favoritesPage.card(THOR)).toBeVisible();
    await expect(favoritesPage.card(PLIERS)).toBeVisible();
  });

  test('HW3-03 removing favourites, down to an empty list', async ({ page }) => {
    const productPage = new ProductPage(page);
    const favoritesPage = new FavoritesPage(page);

    await productPage.openFromHomePage(THOR);
    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product added to your favorites list.' })).toBeVisible();
    await productPage.openFromHomePage(PLIERS);
    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product added to your favorites list.' })).toBeVisible();

    await productPage.header.openMyFavorites();
    await expect(favoritesPage.cards).toHaveCount(2);
    await favoritesPage.removeFavorite(THOR);
    await expect(favoritesPage.cards).toHaveCount(1);
    await expect(favoritesPage.card(PLIERS)).toBeVisible();
    await expect(favoritesPage.card(THOR)).toHaveCount(0);

    await favoritesPage.removeFavorite(PLIERS);
    await expect(favoritesPage.cards).toHaveCount(0);
    await expect(favoritesPage.emptyMessage).toBeVisible();
  });

  test('HW3-04 the same product cannot be added twice', async ({ page }) => {
    const productPage = new ProductPage(page);
    const favoritesPage = new FavoritesPage(page);

    await productPage.openFromHomePage(THOR);
    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product added to your favorites list.' })).toBeVisible();

    await productPage.addProductToFavourites();
    await expect(productPage.toast.filter({ hasText: 'Product already in your favorites list.' })).toBeVisible();

    await productPage.header.openMyFavorites();
    await expect(favoritesPage.cards).toHaveCount(1);
    await expect(favoritesPage.card(THOR)).toBeVisible();
  });
});

test.describe('Session 3 homework · menu in every language', () => {
  for (const row of languages) {
    test(`menu is translated to ${row.language}`, async ({ page }) => {
      const header = new Header(page);

      await page.goto('/');
      await expect(header.home).toHaveText('Home');

      await header.switchLanguage(row.code);
      await expect(header.home).toHaveText(row.home);
      await expect(header.categories).toHaveText(row.categories);
      await expect(header.contact).toHaveText(row.contact);
      await expect(header.signIn).toHaveText(row.signIn);
    });
  }
});
