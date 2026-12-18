// HW5-05 — Negative and authorization cases.
// c and e are real bugs on this Toolshop: those tests describe the behaviour that SHOULD happen and are
// marked test.fail(true, ...), so CI stays green and they start failing the day the bug is fixed.
import { test, expect, inStockProducts, unique } from './fixtures';
import { API_URL } from '../../session-4/support/env';

const productData = (overrides: Record<string, unknown>, ids: { brand: string; category: string; image: string }) => ({
  name: `HW Rejected ${unique()}`,
  description: 'Should never be saved',
  price: 9.99,
  category_id: ids.category,
  brand_id: ids.brand,
  product_image_id: ids.image,
  is_location_offer: false,
  is_rental: false,
  ...overrides,
});

test.describe('creating a product is validated', () => {
  let ids: { brand: string; category: string; image: string };

  test.beforeEach(async ({ request, newBrand, newCategory }) => {
    const images = await request.get(`${API_URL}/images`);
    expect(images.status()).toBe(200);
    ids = {
      brand: newBrand.id,
      category: newCategory.id,
      image: (await images.json())[0].id,
    };
  });

  test('a. a missing name is rejected, with an error for the name', async ({ adminApi }) => {
    const { name, ...withoutName } = productData({}, ids);
    void name;
    const res = await adminApi.post('/products', { data: withoutName });
    expect(res.status()).toBe(422);
    expect(await res.json()).toMatchObject({ name: ['The name field is required.'] });
  });

  test('b. a price that is not a number is rejected, with an error for the price', async ({ adminApi }) => {
    const res = await adminApi.post('/products', {
      data: productData({ price: 'abc' }, ids),
    });
    expect(res.status()).toBe(422);
    expect(await res.json()).toMatchObject({
      price: ['The price field must be a number.'],
    });
  });
});

test.describe("another customer's favourite", () => {
  test('c1. customer A cannot read customer B’s favourite', async ({ registerCustomer, request }) => {
    test.fail(true, 'BUG: GET /favorites/{id} returns another customer’s favourite (200) instead of 403/404');
    const [product] = await inStockProducts(request, 1);
    const owner = await registerCustomer();
    const intruder = await registerCustomer();
    const created = await owner.api.post('/favorites', {
      data: { product_id: product.id },
    });
    expect(created.status()).toBe(201);
    const { id: favouriteId } = await created.json();

    const res = await intruder.api.get(`/favorites/${favouriteId}`);
    expect([403, 404]).toContain(res.status());
  });

  test('c2. customer A cannot delete customer B’s favourite', async ({ registerCustomer, request }) => {
    test.fail(
      true,
      'BUG: DELETE /favorites/{id} by another customer answers 204 (success) but silently deletes nothing',
    );
    const [product] = await inStockProducts(request, 1);
    const owner = await registerCustomer();
    const intruder = await registerCustomer();
    const created = await owner.api.post('/favorites', {
      data: { product_id: product.id },
    });
    expect(created.status()).toBe(201);
    const { id: favouriteId } = await created.json();

    const res = await intruder.api.delete(`/favorites/${favouriteId}`);

    // The favourite really survives (checked through the owner's API)...
    const listRes = await owner.api.get('/favorites');
    expect(listRes.status()).toBe(200);
    const list = await listRes.json();
    expect(list).toMatchObject([expect.objectContaining({ id: favouriteId, product_id: product.id })]);
    // ...but the intruder must be told "no", not "done".
    expect([403, 404]).toContain(res.status());
  });
});

test('no token. adding a favourite without logging in is refused', async ({ request }) => {
  const [product] = await inStockProducts(request, 1);
  const res = await request.post(`${API_URL}/favorites`, { data: { product_id: product.id } });
  expect(res.status()).toBe(401);
  expect(await res.json()).toMatchObject({ message: 'Unauthorized' });
});

test('d. a customer who opens /admin/dashboard does not get the admin page', async ({ customerPage: page }) => {
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/auth\/login/);
  await expect(page.getByTestId('login-form')).toBeVisible();
});

test('e. a customer cannot change the status of an invoice', async ({ registerCustomer, adminApi, request }) => {
  test.fail(true, 'BUG: PUT /invoices/{id}/status accepts a customer token and changes the status (200)');
  const [product] = await inStockProducts(request, 1);
  const { api: customerApi } = await registerCustomer();

  // Own invoice through the API. The billing address must match what the postcode lookup returns.
  const lookup = await request.get('/api/postcode-lookup', {
    params: { country: 'US', postcode: '62701', house_number: '12' },
  });
  expect(lookup.status()).toBe(200);
  const address = await lookup.json();

  const cart = await customerApi.post('/carts');
  expect(cart.status()).toBe(201);
  const { id: cartId } = await cart.json();
  const added = await customerApi.post(`/carts/${cartId}`, {
    data: { product_id: product.id, quantity: 1 },
  });
  expect(added.status()).toBe(200);
  const created = await customerApi.post('/invoices', {
    data: {
      billing_street: address.street,
      billing_city: address.city,
      billing_state: address.state,
      billing_country: address.country,
      billing_postal_code: address.postcode,
      payment_method: 'cash-on-delivery',
      payment_details: {},
      cart_id: cartId,
    },
  });
  expect(created.status()).toBe(201);
  const { id: invoiceId } = await created.json();

  const res = await customerApi.put(`/invoices/${invoiceId}/status`, {
    data: { status: 'SHIPPED', status_message: 'Changed by customer' },
  });

  // The status must be untouched (checked as admin)...
  const invoiceRes = await adminApi.get(`/invoices/${invoiceId}`);
  expect(invoiceRes.status()).toBe(200);
  const invoice = await invoiceRes.json();
  expect(invoice).toMatchObject({
    id: invoiceId,
    status: 'AWAITING_FULFILLMENT',
    status_message: null,
  });
  // ...and the customer must be refused.
  expect(res.status()).toBe(403);
  expect(await res.json()).toMatchObject({ message: 'Forbidden' });
});
