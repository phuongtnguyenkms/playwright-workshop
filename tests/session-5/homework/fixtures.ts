// Session 5 homework fixtures, built on ../fixtures (adminApi, newBrand, newCustomer, customerApi, unique).
//   newCategory        — a category created through the API and deleted after the test
//   trackProduct       — register a product id so it is deleted at teardown (before its brand and category)
//   customerPage       — a page logged in through the UI as newCustomer
//   newShopperPage     — opens a page in a brand-new browser context (empty HTTP cache)
//   registerCustomer   — registers one more customer, with an API client logged in as them
import { expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { test as base, unique, type Customer } from '../fixtures';
import { API_URL } from '../../session-4/support/env';

export type Category = { id: string; name: string; slug: string };
export type CustomerSession = {
  customer: Customer;
  api: APIRequestContext;
  id: string;
};

type Fixtures = {
  newCategory: Category;
  trackProduct: (productId: string) => void;
  customerPage: Page;
  newShopperPage: () => Promise<Page>;
  registerCustomer: () => Promise<CustomerSession>;
};

export const test = base.extend<Fixtures>({
  newCategory: async ({ adminApi }, use) => {
    const id = unique();
    const res = await adminApi.post('/categories', {
      data: {
        name: `HW Category ${id}`,
        slug: `hw-category-${id}`,
        parent_id: null,
      },
    });
    expect(res.status()).toBe(201);
    const category: Category = await res.json();

    await use(category);

    expect((await adminApi.delete(`/categories/${category.id}`)).status()).toBe(204);
  },

  // Depends on the brand and category, so its teardown runs first: the product goes before them.
  trackProduct: async ({ adminApi, newBrand, newCategory }, use) => {
    void newBrand;
    void newCategory;
    const ids = new Set<string>();
    await use((productId) => ids.add(productId));
    // A product the test already deleted answers 404, which is fine.
    for (const productId of ids) {
      const res = await adminApi.delete(`/products/${productId}`);
      expect([204, 404]).toContain(res.status());
    }
  },

  customerPage: async ({ page, newCustomer }, use) => {
    await page.goto('/auth/login');
    await page.getByLabel('Email address').fill(newCustomer.email);
    await page.getByRole('textbox', { name: 'Password' }).fill(newCustomer.password);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/account/);
    await use(page);
  },

  newShopperPage: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async () => {
      const context = await browser.newContext();
      contexts.push(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },

  registerCustomer: async ({ request, playwright }, use) => {
    const apis: APIRequestContext[] = [];
    await use(async () => {
      const id = unique();
      const customer: Customer = {
        first_name: 'QA',
        last_name: `HW5-${id}`,
        email: `qa-hw5-${id}@example.com`,
        password: `Qa-${id}!9Zx`,
      };
      const register = await request.post(`${API_URL}/users/register`, {
        data: {
          ...customer,
          dob: '1990-01-01',
          phone: '0123456789',
          address: {
            street: 'Test street 1',
            city: 'Springfield',
            state: 'IL',
            country: 'US',
            postal_code: '62701',
          },
        },
      });
      expect(register.status()).toBe(201);
      const login = await request.post(`${API_URL}/users/login`, {
        data: { email: customer.email, password: customer.password },
      });
      expect(login.status()).toBe(200);
      const { access_token } = await login.json();
      const api = await playwright.request.newContext({
        baseURL: API_URL,
        extraHTTPHeaders: { Authorization: `Bearer ${access_token}` },
      });
      apis.push(api);
      const me = await api.get('/users/me');
      expect(me.status()).toBe(200);
      return { customer, api, id: (await me.json()).id };
    });
    for (const api of apis) await api.dispose();
  },
});

export { expect, unique } from '../fixtures';

/** In-stock products from the shared catalogue. We only read them, never change them. */
export async function inStockProducts(request: APIRequestContext, count: number) {
  const res = await request.get(`${API_URL}/products`, { params: { page: 1 } });
  expect(res.status()).toBe(200);
  const { data } = (await res.json()) as {
    data: { id: string; name: string; price: number; in_stock: boolean }[];
  };
  const products = data.filter((p) => p.in_stock).slice(0, count);
  expect(products).toHaveLength(count);
  return products;
}
