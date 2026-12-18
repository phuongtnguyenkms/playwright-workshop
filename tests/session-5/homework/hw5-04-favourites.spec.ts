// HW5-04 — Favourites, both directions.
import { test, expect, inStockProducts } from './fixtures';

test('favourites added through the API show in the UI, and a UI removal is saved', async ({
  customerPage: page,
  customerApi,
  request,
}) => {
  const [kept, removed] = await inStockProducts(request, 2);
  const favouriteIds: Record<string, string> = {};

  await test.step('API: add two products to favourites', async () => {
    for (const product of [kept, removed]) {
      const res = await customerApi.post('/favorites', {
        data: { product_id: product.id },
      });
      expect(res.status()).toBe(201);
      const body = await res.json();
      expect(body).toMatchObject({
        id: expect.any(String),
        product_id: product.id,
      });
      favouriteIds[product.id] = body.id;
    }
  });

  await test.step('UI: My favorites lists both', async () => {
    await page.goto('/account/favorites');
    await expect(page.getByTestId(`favorite-${favouriteIds[kept.id]}`)).toContainText(kept.name);
    await expect(page.getByTestId(`favorite-${favouriteIds[removed.id]}`)).toContainText(removed.name);
  });

  await test.step('UI: remove one of them', async () => {
    const deleted = page.waitForResponse(
      (res) => res.url().includes('/favorites/') && res.request().method() === 'DELETE',
    );
    await page.getByTestId(`favorite-${favouriteIds[removed.id]}`).getByTestId('delete').click();
    expect((await deleted).status()).toBe(204);
    await expect(page.getByTestId(`favorite-${favouriteIds[removed.id]}`)).toHaveCount(0);
  });

  await test.step('API: only the kept favourite is left', async () => {
    const res = await customerApi.get('/favorites');
    expect(res.status()).toBe(200);
    const list = await res.json();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: favouriteIds[kept.id],
      product_id: kept.id,
      product: { name: kept.name },
    });
  });
});
