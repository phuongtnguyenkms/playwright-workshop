// HW5-01 — A product's whole life, as a shopper sees it.
// GET /products/<id> is sent with "Cache-Control: max-age=120, public", so the browser may serve the old
// product for 2 minutes, even after a reload or after the product is deleted. Every UI check below therefore
// opens a NEW browser context (empty cache): that is what a shopper arriving now sees.
import { test, expect, unique } from './fixtures';
import { API_URL } from '../../session-4/support/env';

test('a product created, repriced and deleted through the API is what a shopper sees', async ({
  adminApi,
  request,
  newBrand,
  newCategory,
  trackProduct,
  newShopperPage,
}) => {
  const name = `HW Product ${unique()}`;
  let productId = '';

  await test.step('API: create a product with our brand and category', async () => {
    const images = await request.get(`${API_URL}/images`);
    expect(images.status()).toBe(200);
    const [image] = await images.json();

    const created = await adminApi.post('/products', {
      data: {
        name,
        description: 'Homework product',
        price: 9.99,
        category_id: newCategory.id,
        brand_id: newBrand.id,
        product_image_id: image.id,
        is_location_offer: false,
        is_rental: false,
      },
    });
    expect(created.status()).toBe(201);
    const body = await created.json();
    expect(body).toMatchObject({
      id: expect.any(String),
      name,
      price: 9.99,
      brand: { id: newBrand.id, name: newBrand.name },
      category: { id: newCategory.id, name: newCategory.name },
    });
    productId = body.id;
    trackProduct(productId);
  });

  await test.step('UI: the product page shows name, price and brand', async () => {
    const page = await newShopperPage();
    await page.goto(`/product/${productId}`);
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.getByTestId('unit-price')).toHaveText('9.99');
    await expect(page.getByLabel('brand')).toHaveText(newBrand.name);
  });

  await test.step('API: change the price', async () => {
    const updated = await adminApi.patch(`/products/${productId}`, {
      data: { price: 19.99 },
    });
    expect(updated.status()).toBe(200);
    expect(await updated.json()).toMatchObject({ success: true });

    const read = await adminApi.get(`/products/${productId}`);
    expect(read.status()).toBe(200);
    expect(await read.json()).toMatchObject({
      id: productId,
      name,
      price: 19.99,
    });
  });

  await test.step('UI: a shopper arriving now sees the new price', async () => {
    const page = await newShopperPage();
    await page.goto(`/product/${productId}`);
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.getByTestId('unit-price')).toHaveText('19.99');
  });

  await test.step('API: delete the product', async () => {
    const deleted = await adminApi.delete(`/products/${productId}`);
    expect(deleted.status()).toBe(204);

    const read = await adminApi.get(`/products/${productId}`);
    expect(read.status()).toBe(404);
    expect(await read.json()).toMatchObject({ message: 'Requested item not found' });
  });

  await test.step('UI: a shopper arriving now no longer sees the product', async () => {
    const page = await newShopperPage();
    const lookup = page.waitForResponse(
      (res) => res.url().includes(`/products/${productId}`) && !res.url().includes('related'),
    );
    await page.goto(`/product/${productId}`);
    expect((await lookup).status()).toBe(404);
    await expect(page.getByRole('heading', { name })).toHaveCount(0);
    await expect(page.getByText(name)).toHaveCount(0);
  });
});
