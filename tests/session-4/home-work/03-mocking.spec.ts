// Assignment 3 — Mocking with page.route().
// Before you mock anything: open the app, DevTools → Network, and look at the REAL request
// and response. Your mock must have the same shape, otherwise the UI will not render it.
// The API lives on API_URL (a different host/port than the web app), so build your patterns
// from that — e.g. `${API_URL}/products?**` or a regular expression.
// Register every route BEFORE page.goto().
import { test, expect } from '@playwright/test';

// Observed in DevTools: the app calls `${baseURL}/api/products` (method QUERY, filters in the
// body) and `/api/products/search` — same origin as the web app, not API_URL.
const PRODUCTS = '**/api/products';

const mockProduct = (id: string, name: string, price: number) => ({
  id,
  name,
  description: `A mock ${name}`,
  price,
  is_location_offer: false,
  is_rental: false,
  co2_rating: 'A',
  in_stock: true,
  is_eco_friendly: true,
  product_image: {
    id: `img-${id}`,
    by_name: 'Mock',
    by_url: 'https://example.com',
    source_name: 'Mock',
    source_url: 'https://example.com',
    file_name: 'pliers01.avif',
    title: name,
  },
  category: { id: 'cat-1', name: 'Pliers', slug: 'pliers' },
  brand: { id: 'brand-1', name: 'Mock Brand' },
});

const page1 = (data: unknown[]) => ({
  current_page: 1,
  data,
  total: data.length,
  last_page: 1,
  per_page: 9,
});

// ---------------------------------------------------------------------------
// Task 1 — Mock a successful response with your own data.
// Intercept the product list request and return exactly 2 products with names you choose
// (copy the shape of one real product from the Network tab).
// Assert: exactly 2 cards are shown, with YOUR names and prices.
// Also assert the route was really hit (count the calls) — otherwise your test may be passing
// against the real server.
// ---------------------------------------------------------------------------
test('home page shows the mocked products', async ({ page }) => {
  let calls = 0;
  await page.route(PRODUCTS, (route) => {
    calls++;
    return route.fulfill({
      json: page1([mockProduct('p1', 'Mock Hammer', 15.99), mockProduct('p2', 'Mock Screwdriver', 8.99)]),
    });
  });

  await page.goto('/');

  const cards = page.locator('a.card');
  await expect(cards).toHaveCount(2);
  await expect(page.getByTestId('product-name')).toHaveText(['Mock Hammer', 'Mock Screwdriver']);
  await expect(page.getByTestId('product-price')).toHaveText(['$15.99', '$8.99']);
  expect(calls).toBeGreaterThan(0);
});

// ---------------------------------------------------------------------------
// Task 2 — Empty state.
// Return an empty list. Find out what the UI shows for "no products"
// and assert that message. No products and no crash is the whole point.
// ---------------------------------------------------------------------------
test('home page shows an empty state when there are no products', async ({ page }) => {
  await page.route(PRODUCTS, (route) => route.fulfill({ json: page1([]) }));

  await page.goto('/');

  await expect(page.getByText('There are no products found.')).toBeVisible();
  await expect(page.getByTestId('product-name')).toHaveCount(0);
  await expect(page.getByTestId('search-query')).toBeVisible(); // page did not crash
});

// ---------------------------------------------------------------------------
// Task 3 — Server errors.
// Parametrise ONE test over the statuses 500 and 503 (a `for` loop around test(), as in
// 07-worker-and-auto.spec.ts). For each status:
//   - fulfill the product request with that status and a JSON body,
//   - assert what the user actually sees (error text, empty grid, ...).
// Then add a separate test that uses route.abort('failed') (network down) and assert the UI.
// If the UI shows NOTHING helpful, that is a finding: write it in a comment as `// FINDING:`.
// ---------------------------------------------------------------------------
for (const status of [500, 503]) {
  test(`UI survives a ${status} from the product API`, async ({ page }) => {
    await page.route(PRODUCTS, (route) =>
      route.fulfill({ status, json: { message: `Mocked ${status}` } }),
    );

    await page.goto('/');

    // The page shell is still usable and no product card is rendered.
    await expect(page.getByTestId('search-query')).toBeVisible();
    await expect(page.getByTestId('product-name')).toHaveCount(0);
    // FINDING: the UI shows NO error message and not even the "no products" text,
    // so the user sees a blank grid and cannot tell that something went wrong.
    await expect(page.getByText('There are no products found.')).toHaveCount(0);
  });
}

test('UI survives a network failure', async ({ page }) => {
  await page.route(PRODUCTS, (route) => route.abort('failed'));

  await page.goto('/');

  await expect(page.getByTestId('search-query')).toBeVisible();
  await expect(page.getByTestId('product-name')).toHaveCount(0);
  // FINDING: same as the 5xx case — no feedback for the user when the network is down.
});

// ---------------------------------------------------------------------------
// Task 4 — Slow response.
// Delay the product response by 2 seconds (no hard wait in the TEST — the delay lives inside
// the route handler, and that is the only place it is allowed).
// Assert: the loading state is visible first (if the app has one), then the products appear.
// Hint: use expect(...).toBeVisible() — its auto-wait covers the delay.
// ---------------------------------------------------------------------------
test('products appear after a slow response', async ({ page }) => {
  await page.route(PRODUCTS, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000)); // delay lives in the handler only
    await route.fulfill({ json: page1([mockProduct('p1', 'Slow Hammer', 9.99)]) });
  });

  await page.goto('/');

  // The app has no loading indicator (checked in the UI), so the grid is simply empty first.
  await expect(page.getByTestId('product-name')).toHaveCount(0);
  await expect(page.getByTestId('product-name')).toHaveText('Slow Hammer', { timeout: 10_000 });
});

// ---------------------------------------------------------------------------
// Task 5 — Modify a REAL response (route.fetch + fulfill).
// Do not invent the data: call route.fetch() to get the real response, change one thing
// (e.g. set the first product's name to 'MOCKED HAMMER'), then route.fulfill({ response, json }).
// Assert the first card shows the changed name AND the rest of the page still shows real data.
// ---------------------------------------------------------------------------
test('edit one field of the real response', async ({ page }) => {
  let realNames: string[] = [];
  await page.route(PRODUCTS, async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    realNames = json.data.map((p: { name: string }) => p.name);
    json.data[0].name = 'MOCKED HAMMER';
    await route.fulfill({ response, json });
  });

  await page.goto('/');

  const names = page.getByTestId('product-name');
  await expect(names.first()).toHaveText('MOCKED HAMMER');
  expect(realNames.length).toBeGreaterThan(1);
  await expect(names).toHaveCount(realNames.length);
  await expect(names.nth(1)).toHaveText(realNames[1]);
  await expect(page.getByTestId('product-price').first()).toHaveText(/^\$\d+\.\d{2}$/);
});

// ---------------------------------------------------------------------------
// Task 6 — Inspect the request, not just the response.
// Search for "hammer" in the UI. Use page.waitForRequest (or a route) to assert the request
// that the app sends contains the query `q=hammer`. Mock vs real: you may let it continue
// with route.continue().
// ---------------------------------------------------------------------------
test('search sends the right query to the API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('product-name').first()).toBeVisible();

  const requestPromise = page.waitForRequest((req) => req.url().includes('/api/products/search'));
  await page.getByTestId('search-query').fill('hammer');
  await page.getByTestId('search-submit').click();
  const request = await requestPromise;

  // The app sends the term in the request body (not in the URL query string).
  expect(request.postDataJSON()).toEqual({ q: 'hammer' });
  await expect(page.getByText('Searched for: hammer')).toBeVisible();
});

// ---------------------------------------------------------------------------
// Task 7 — Questions (answer in comments, 1–3 lines each)
//
// Q1. A mocked test is green. What has it NOT proven about the product?
// A1: Only the UI's reaction to data WE invented. Not that the real backend returns that shape, that the DB/search/pricing
//     logic works, or that frontend and backend still agree.
//
// Q2. When is a test with the real server better than a mocked one? Give 2 examples.
// A2: When integration is the thing under test: e.g. a checkout/login smoke test across UI + API + DB, or a
//     search/filter test whose result depends on real backend logic and data.
//
// Q3. Your mock returns the shape from last month and the backend added a required field.
//     How would a HAR file or a contract/API test help here?
// A3: A HAR recorded regularly from the real API (or a contract/schema test against the API) fails or shows a diff when the
//     shape changes, whereas a hand-written mock keeps passing silently. A contract/API test checks the backend directly.
//
// Q4. What is the difference between route.fulfill, route.continue, route.abort and route.fetch?
// A4: fulfill = answer the request ourselves (fake response, never reaches the server); continue = let it go to the server
//     (optionally modified headers/body); abort = fail the request as a network error; fetch = actually send it and
//     return the real response so we can inspect/modify it, then fulfill with it.
// ---------------------------------------------------------------------------
void expect;
