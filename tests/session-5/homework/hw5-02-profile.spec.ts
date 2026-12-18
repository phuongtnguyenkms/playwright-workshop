// HW5-02 — Profile changes travel both ways: UI → server, then server → UI.
import { test, expect } from './fixtures';

test('profile edits in the UI are saved, and a city set through the API shows in the UI', async ({
  customerPage: page,
  customerApi,
  newCustomer,
}) => {
  await page.goto('/account/profile');
  await expect(page.getByTestId('first-name')).toHaveValue(newCustomer.first_name);

  await test.step('UI: change first name and phone', async () => {
    await page.getByTestId('first-name').fill('Changed');
    await page.getByTestId('phone').fill('0987654321');
    const saved = page.waitForResponse((res) => /\/users\/[^/]+$/.test(res.url()) && res.request().method() !== 'GET');
    await page.getByTestId('update-profile-submit').click();
    expect((await saved).status()).toBe(200);
  });

  let me: { id: string; address: Record<string, string> };

  await test.step('API: the server has the first name and phone from the UI', async () => {
    const res = await customerApi.get('/users/me');
    expect(res.status()).toBe(200);
    me = await res.json();
    expect(me).toMatchObject({
      first_name: 'Changed',
      last_name: newCustomer.last_name,
      email: newCustomer.email,
      phone: '0987654321',
    });
  });

  await test.step('API: change the city', async () => {
    // PATCH replaces the whole address object, so send every field back with the new city.
    const patched = await customerApi.patch(`/users/${me.id}`, {
      data: { address: { ...me.address, city: 'Shelbyville' } },
    });
    expect(patched.status()).toBe(200);
    expect(await patched.json()).toMatchObject({ success: true });

    const res = await customerApi.get('/users/me');
    expect((await res.json()).address).toMatchObject({
      city: 'Shelbyville',
      street: me.address.street,
    });
  });

  await test.step('UI: the Profile page shows the new city', async () => {
    await page.reload();
    await expect(page.getByTestId('city')).toHaveValue('Shelbyville');
    await expect(page.getByTestId('first-name')).toHaveValue('Changed');
  });
});
