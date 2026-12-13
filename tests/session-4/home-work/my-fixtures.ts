// Assignment 1, code task — a test-data fixture on top of ../fixtures.
import { expect, test as base } from '../fixtures';
import { ADMIN, API_URL } from '../support/env';

export type Brand = { id: string; name: string; slug: string };

export const test = base.extend<{ newBrand: Brand }>({
  newBrand: async ({ request }, use, testInfo) => {
    const login = await request.post(`${API_URL}/users/login`, {
      data: { email: ADMIN.email, password: ADMIN.password },
    });
    await expect(login).toBeOK();
    const { access_token } = await login.json();
    const headers = { Authorization: `Bearer ${access_token}` };

    // Unique per run and worker: the Toolshop is shared by the whole cohort.
    const id = `${Date.now()}-${testInfo.workerIndex}`;
    const res = await request.post(`${API_URL}/brands`, {
      headers,
      data: { name: `HW Brand ${id}`, slug: `hw-brand-${id}` },
    });
    await expect(res).toBeOK();
    const brand: Brand = await res.json();

    await use(brand);

    // Runs even when the test fails, so no junk is left on the shared server.
    const del = await request.delete(`${API_URL}/brands/${brand.id}`, { headers });
    expect(del.status()).toBe(204);
  },
});

export { expect };
