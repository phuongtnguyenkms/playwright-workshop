// Assignment 2 — Authentication with storageState.
// Prerequisite: `auth.setup.ts` (the "setup" project) has produced
//   playwright/.auth/customer.json and playwright/.auth/admin.json
// Running with --project=chromium runs the setup project first.
import { test, expect } from '../api-fixtures';
import { ADMIN, CUSTOMER } from '../support/env';

// ---------------------------------------------------------------------------
// Task 1 — Prove the session is really loaded.
// Open /account as the customer using the saved state and assert something that
// shows the CUSTOMER is logged in (e.g. their name in the nav menu, the page title).
// Then write one comment: why is `toHaveURL(/account/)` alone a weak check?
// ---------------------------------------------------------------------------
test.describe('Task 1: customer session', () => {
  test.use({ storageState: 'playwright/.auth/customer.json' });

  test('customer is logged in on /account', async ({ page }) => {
    await page.goto('/account');

    // Weak: toHaveURL(/account/) alone is weak because the URL can match while the page is
    // an error/empty shell, or a different user's session. Assert WHO is logged in instead.
    await expect(page).toHaveURL(/account/);
    await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
    await expect(page.getByTestId('nav-menu')).toContainText('Jane Doe');
    await expect(page.getByTestId('nav-sign-in')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
// Task 2 — Opt out of a session.
// A logged-in describe block needs ONE test that starts logged OUT.
// Override storageState for that test only, then assert that visiting /account
// redirects to the login page.
// Hint: an empty state is { cookies: [], origins: [] }.
// ---------------------------------------------------------------------------
test.describe('Task 2: logged in by default, logged out on demand', () => {
  test.use({ storageState: 'playwright/.auth/customer.json' });

  test.describe('without a session', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('anonymous visitor is sent to the login page', async ({ page }) => {
      await page.goto('/account');

      await expect(page).toHaveURL(/\/auth\/login/);
      await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
      await expect(page.getByTestId('nav-menu')).toHaveCount(0);
    });
  });
});

// ---------------------------------------------------------------------------
// Task 3 — Role-based access.
// With the CUSTOMER state, open /admin/dashboard and assert the customer
// does NOT get the admin area. Then do the same with the ADMIN state and
// assert the dashboard is shown.
// Observe first what the app does for a customer (redirect? error?) and
// assert exactly that, not just "something is not visible".
// ---------------------------------------------------------------------------
test.describe('Task 3: customer cannot see admin', () => {
  test.use({ storageState: 'playwright/.auth/customer.json' });

  test('customer is kept out of /admin/dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');

    // Observed: the app redirects a customer to the login page (no 403 page).
    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(page.getByText('Sales over the years')).toHaveCount(0);
  });
});

test.describe('Task 3: admin can see admin', () => {
  test.use({ storageState: 'playwright/.auth/admin.json' });

  test('admin sees the dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await expect(page).toHaveURL(/admin\/dashboard/);
    await expect(page.getByText('Sales over the years')).toBeVisible();
    await expect(page.getByTestId('nav-menu')).toContainText('John Doe');
  });
});

// ---------------------------------------------------------------------------
// Task 4 — Two roles in ONE test.
// Create two browser contexts (browser.newContext({ storageState })): one admin, one customer.
// Admin creates a brand through the UI or API (use ../api-fixtures `newBrand` if you like);
// the customer context must not be able to open /admin/brands.
// Close both contexts at the end (or use a try/finally).
// ---------------------------------------------------------------------------
test('admin and customer in the same test', async ({ browser, newBrand }) => {
  const adminContext = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const customerContext = await browser.newContext({ storageState: 'playwright/.auth/customer.json' });
  try {
    const adminPage = await adminContext.newPage();
    const customerPage = await customerContext.newPage();

    await adminPage.goto('/admin/brands');
    await expect(adminPage).toHaveURL(/admin\/brands/);
    await expect(adminPage.getByRole('heading', { name: 'Brands' })).toBeVisible();
    await expect(adminPage.getByText(newBrand.name)).toBeVisible();

    await customerPage.goto('/admin/brands');
    await expect(customerPage).toHaveURL(/\/auth\/login/);
    await expect(customerPage.getByText(newBrand.name)).toHaveCount(0);
  } finally {
    await adminContext.close();
    await customerContext.close();
  }
});

// ---------------------------------------------------------------------------
// Task 5 — Questions (answer in comments, 1–3 lines each)
//
// Q1. What exactly does storageState contain, and what does it NOT contain
//     (think: sessionStorage)?
// A1: cookies and localStorage (per origin) — here the JWT/session lives in there.
//     NOT sessionStorage, IndexedDB contents or in-memory state; those are lost when
//     the context closes, so an app that keeps its token in sessionStorage needs another approach.
//
// Q2. Why must the setup test wait for `toHaveURL(...)` BEFORE calling storageState()?
// A2: login is async (request + redirect). storageState() is a snapshot of "now": without waiting
//     for the URL change, the token may not be stored yet and we save an empty/logged-out state,
//     which makes every later test fail in confusing ways.
//
// Q3. The Toolshop token expires after 5 minutes. What happens to a 20-minute suite that
//     loads storageState once? Name one way to handle it.
// A3: after 5 minutes the token is expired, so the later tests are effectively logged out and fail
//     with 401 / redirects to login. Fix: refresh the token (log in again in a worker-scoped fixture
//     and keep one state per worker), or use a longer token lifetime on the test server, or split the suite.
//
// Q4. Why is `playwright/.auth/` in .gitignore? Check that it really is, in this repo.
// A4: it holds live session tokens (secrets) — committing them leaks access to the account.
//     Verified: .gitignore contains `playwright/.auth/`.
// ---------------------------------------------------------------------------
void ADMIN;
void CUSTOMER;
void expect;
