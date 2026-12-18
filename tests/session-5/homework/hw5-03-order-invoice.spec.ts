// HW5-03 — An order placed in the UI becomes the right invoice on the server.
import { test, expect, inStockProducts } from './fixtures';

test('an order placed in the UI becomes the right invoice', async ({ customerPage: page, customerApi, request }) => {
  const [first, second] = await inStockProducts(request, 2);
  let cartTotal = '';
  let invoiceNumber = '';

  await test.step('UI: add two products to the cart, one of them twice', async () => {
    await page.goto(`/product/${first.id}`);
    await page.getByTestId('increase-quantity').click();
    await expect(page.getByTestId('quantity')).toHaveValue('2');
    await page.getByTestId('add-to-cart').click();
    await expect(page.getByRole('alert')).toBeVisible();

    await page.goto(`/product/${second.id}`);
    await page.getByTestId('add-to-cart').click();
    await expect(page.getByTestId('nav-cart')).toContainText('3');
  });

  await test.step('UI: check out with cash on delivery', async () => {
    await page.getByTestId('nav-cart').click();
    await expect(page.getByTestId('product-title')).toHaveCount(2);
    const total = (first.price * 2 + second.price).toFixed(2);
    await expect(page.getByTestId('cart-total')).toHaveText(`$${total}`);
    cartTotal = total;
    await page.getByTestId('proceed-1').click();

    await page.getByTestId('proceed-2').click();

    // The street and city fill in by themselves once the house number is known.
    await page.getByTestId('house_number').fill('12');
    await expect(page.getByTestId('street')).not.toHaveValue('Test street 1');
    await page.getByTestId('proceed-3').click();

    await page.getByTestId('payment-method').selectOption('cash-on-delivery');
    await page.getByTestId('finish').click();
    await expect(page.getByTestId('payment-success-message')).toBeVisible();
    await page.getByTestId('finish').click();

    const thanks = page.getByText(/Your invoice number is INV-/);
    await expect(thanks).toBeVisible();
    invoiceNumber = /INV-\d+/.exec(await thanks.innerText())![0];
  });

  let invoiceId = '';

  await test.step('API: the customer has exactly one invoice, with the right lines and total', async () => {
    const res = await customerApi.get('/invoices');
    expect(res.status()).toBe(200);
    const { data } = await res.json();
    expect(data).toHaveLength(1);

    const [invoice] = data;
    invoiceId = invoice.id;
    expect(invoice).toMatchObject({
      invoice_number: invoiceNumber,
      total: Number(cartTotal),
      payment: { payment_method: 'cash-on-delivery' },
    });
    expect(invoice.invoicelines).toHaveLength(2);
    expect(invoice.invoicelines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          product_id: first.id,
          quantity: 2,
          unit_price: first.price,
        }),
        expect.objectContaining({
          product_id: second.id,
          quantity: 1,
          unit_price: second.price,
        }),
      ]),
    );
  });

  await test.step('UI: My invoices shows the same invoice', async () => {
    await page.goto('/account/invoices');
    await page.getByRole('row', { name: invoiceNumber }).getByRole('link', { name: 'Details' }).click();
    await expect(page).toHaveURL(new RegExp(`/account/invoices/${invoiceId}$`));
    await expect(page.getByTestId('invoice-number')).toHaveValue(invoiceNumber);
    await expect(page.getByTestId('total')).toHaveValue(`$ ${cartTotal}`);
    await expect(page.getByTestId('payment-method')).toHaveValue('Cash on Delivery');
  });
});
