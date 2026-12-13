// Assignment 1, code task — use the fixture you wrote in my-fixtures.ts.
import { test, expect } from './my-fixtures';
import { API_URL } from '../support/env';

test('newBrand fixture creates a brand that the API can read', async ({ newBrand, request }) => {
  expect(newBrand.name).toMatch(/^HW Brand \d+-\d+$/);

  const res = await request.get(`${API_URL}/brands/${newBrand.id}`);
  await expect(res).toBeOK();
  expect((await res.json()).name).toBe(newBrand.name);
});

test('the fixture still gives the page-object fixtures from ../fixtures', async ({ newBrand, loginPage }) => {
  expect(newBrand.slug).toContain('hw-brand-');
  await loginPage.goto();
  await expect(loginPage.submit).toBeVisible();
});
