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

test('UI-004 - displays products in the featured collection', async ({
  page,
}) => {
  const response = await page.goto(
    '/en/default-channel/collections/featured-products',
  );

  expect(response).not.toBeNull();
  expect(response?.status()).toBe(200);

  for (const productPath of [
    '/en/default-channel/products/ascii-tee',
    '/en/default-channel/products/mighty-mug',
    '/en/default-channel/products/cubes-fountain-tee',
  ]) {
    await expect(
      page.locator(`a[href="${productPath}"]`).first(),
    ).toBeVisible();
  }
});

test('UI-005 - displays products on the product listing page', async ({
  page,
}) => {
  const response = await page.goto('/en/default-channel/products');

  expect(response).not.toBeNull();
  expect(response?.status()).toBe(200);

  const productPaths = [
    'apple-juice',
    'ascii-tee',
    'balance-trail-720',
    'banana-juice',
    'battle-tested-at-brands-like-lush',
    'bean-juice',
    'blue-plimsolls',
    'blue-polygon-shirt',
    'carrot-juice',
    'cubes-fountain-tee',
    'dark-polygon-tee',
    'darko-polo',
  ];

  for (const slug of productPaths) {
    await expect(
      page.locator(`a[href="/en/default-channel/products/${slug}"]`).first(),
    ).toBeVisible();
  }
});

test('UI-006 - validates multiple product detail pages', async ({ page }) => {
  const products = [
    { slug: 'mighty-mug', name: 'Mighty Mug' },
    { slug: 'cubes-fountain-tee', name: 'Cubes Fountain Tee' },
  ];

  for (const product of products) {
    const response = await page.goto(
      `/en/default-channel/products/${product.slug}`,
    );

    expect(response?.status()).toBe(200);

    await expect(page).toHaveTitle(`${product.name} | Saleor Store`);

    await expect(
      page.getByRole('heading', {
        name: product.name,
        level: 1,
      }),
    ).toBeVisible();

    await expect(
      page.locator('main').getByText(/^\$\d+\.\d{2}(?:\s*-\s*\$\d+\.\d{2})?$/).first(),
    ).toBeVisible();
  }
});

test('UI-007 - adds a product to the cart and updates its quantity', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/mighty-mug');

  await page.getByRole('button', { name: 'Add to bag' }).click();

  const cartButton = page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  });

  await expect(cartButton).toBeVisible();

  await cartButton.click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await expect(page.getByText('(1 item)', { exact: true })).toBeVisible();

  const cartItem = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Mighty Mug' }),
  });
  const priceLocator = cartItem.getByText(/^\$\d+\.\d{2}$/).first();

  await expect(priceLocator).toBeVisible();

  const initialPriceText = await priceLocator.textContent();
  const initialPrice = Number(initialPriceText?.replace("$", ""));

  expect(initialPrice).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Increase quantity' }).click();

  await expect(page.getByText('(2 items)', { exact: true })).toBeVisible();

  await expect(priceLocator).toHaveText(
    `$${(initialPrice * 2).toFixed(2)}`,
  );
});

test('UI-008 - decreases cart quantity and restores the original line price', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/mighty-mug');

  await page.getByRole('button', { name: 'Add to bag' }).click();

  await page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  }).click();

  const cartItem = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Mighty Mug' }),
  });

  const priceLocator = cartItem.getByText(/^\$\d+\.\d{2}$/).first();
  const initialPriceText = await priceLocator.textContent();
  const initialPrice = Number(initialPriceText?.replace('$', ''));

  expect(initialPrice).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Increase quantity' }).click();

  await expect(page.getByText('(2 items)', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Decrease quantity' }).click();

  await expect(page.getByText('(1 item)', { exact: true })).toBeVisible();
  await expect(priceLocator).toHaveText(`$${initialPrice.toFixed(2)}`);
});

test('UI-009 - removes a product and displays the empty cart state', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/mighty-mug');

  await page.getByRole('button', { name: 'Add to bag' }).click();

  await page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  }).click();

  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('button', {
    name: 'Remove Mighty Mug',
  }).click();

  await expect(
    page.getByText('Your bag is empty', { exact: true }),
  ).toBeVisible();
});

test('UI-010 - requires an email address during guest checkout', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/mighty-mug');

  await page.getByRole('button', { name: 'Add to bag' }).click();

  await page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  }).click();

  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('link', { name: /checkout/i }).click();

  const emailInput = page.locator('input[type="email"]');

  await expect(emailInput).toBeVisible();

  await page.getByRole('button', {
    name: /continue to (shipping|payment)/i,
  }).click();

  await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#email-error')).toBeVisible();
});

test('UI-011 - rejects an invalid email address during guest checkout', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/mighty-mug');

  await page.getByRole('button', { name: 'Add to bag' }).click();

  await page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  }).click();

  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('link', { name: /checkout/i }).click();

  const emailInput = page.locator('input[type="email"]');

  await expect(emailInput).toBeVisible();
  await emailInput.fill('invalid-email');

  await page.getByRole('button', {
    name: /continue to (shipping|payment)/i,
  }).click();

  await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#email-error')).toBeVisible();
});

test('UI-012 - selects a product size and updates the variant URL', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/ascii-tee');

  const sizeM = page.getByRole('button', {
    name: 'Size M',
    exact: true,
  });

  await expect(sizeM).toBeVisible();
  await sizeM.click();

  await expect(sizeM).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/[?&]size=m(?:&|$)/);
  await expect(page).toHaveURL(/[?&]variant=[^&]+/);
});

test('UI-013 - adds the selected product variant to the cart', async ({
  page,
}) => {
  await page.goto('/en/default-channel/products/ascii-tee');

  const sizeM = page.getByRole('button', {
    name: 'Size M',
    exact: true,
  });

  await sizeM.click();

  await expect(sizeM).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/[?&]variant=[^&]+/);

  await page.getByRole('button', { name: 'Add to bag' }).click();

  await page.getByRole('button', {
    name: /1 item in cart, view bag/i,
  }).click();

  await expect(page.getByRole('dialog')).toBeVisible();

  const cartItem = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Monospace Tee' }),
  });

  await expect(cartItem).toBeVisible();
});
