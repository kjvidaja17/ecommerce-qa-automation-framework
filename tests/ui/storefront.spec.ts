import { expect, test } from '@playwright/test';

test('UI-001 - loads the storefront homepage', async ({ page }) => {
  const response = await page.goto('/en/default-channel');

  expect(response).not.toBeNull();
  expect(response?.status()).toBe(200);

  await expect(page).toHaveTitle('Saleor Store | Saleor Store');

  await expect(
    page.getByRole('heading', {
      name: 'Discover our collection',
      level: 1,
    }),
  ).toBeVisible();
});
test('UI-002 - displays featured products on the storefront homepage', async ({
  page,
}) => {
  const response = await page.goto('/en/default-channel');

  expect(response?.status()).toBe(200);

  await expect(
    page.getByRole('heading', { name: 'Featured products' }),
  ).toBeVisible();

  for (const productName of [
    'Monospace Tee',
    'Mighty Mug',
    'Cubes Fountain Tee',
  ]) {
    await expect(
      page.getByRole('heading', {
        name: productName,
        exact: true,
      }),
    ).toBeVisible();
  }
});
test('UI-003 - navigates from featured product to product details', async ({
  page,
}) => {
  await page.goto('/en/default-channel');

  await page.getByRole('link', {
    name: 'Monospace Tee',
    exact: true,
  }).first().click();

  await expect(page).toHaveURL(/\/products\/ascii-tee$/);

  await expect(page).toHaveTitle('Monospace Tee | Saleor Store');

  await expect(
    page.getByRole('heading', {
      name: 'Monospace Tee',
      level: 1,
    }),
  ).toBeVisible();

  await expect(
    page.locator('main').getByText(/^\$\d+\.\d{2}(?:\s*-\s*\$\d+\.\d{2})?$/).first(),
  ).toBeVisible();
});
