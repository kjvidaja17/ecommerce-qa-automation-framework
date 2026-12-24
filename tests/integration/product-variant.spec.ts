import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';

interface ProductVariantsData {
  product: {
    name: string;
    slug: string;
    productVariants: {
      edges: Array<{
        node: {
          id: string;
          name: string;
        };
      }>;
    };
  } | null;
}

test('INT-001 - storefront selects the variant returned by Saleor API', async ({
  page,
  playwright,
}) => {
  const apiRequest = await playwright.request.newContext({
    baseURL: process.env.SALEOR_API_URL ?? 'http://localhost:8000',
    extraHTTPHeaders: {
      accept: 'application/json',
    },
  });

  try {
    const { httpResponse, body } =
      await executeGraphQL<ProductVariantsData>(apiRequest, {
        query: `
          query ProductVariants($slug: String!, $channel: String!) {
            product(slug: $slug, channel: $channel) {
              name
              slug
              productVariants(first: 50) {
                edges {
                  node {
                    id
                    name
                  }
                }
              }
            }
          }
        `,
        variables: {
          slug: 'ascii-tee',
          channel: 'default-channel',
        },
      });

    expect(httpResponse.status()).toBe(200);
    expect(body.errors ?? []).toHaveLength(0);
    expect(body.data?.product).not.toBeNull();

    const product = body.data?.product;

    if (!product) {
      throw new Error('Saleor API did not return ascii-tee.');
    }

    const mediumVariant = product.productVariants.edges
      .map(({ node }) => node)
      .find((variant) => variant.name === 'M');

    if (!mediumVariant) {
      throw new Error('Saleor API did not return the Size M variant.');
    }

    await page.goto('/en/default-channel/products/ascii-tee');

    const sizeM = page.getByRole('button', {
      name: 'Size M',
    });

    await sizeM.click();

    await expect(sizeM).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/[?&]variant=[^&]+/);

    const selectedVariantId = new URL(page.url()).searchParams.get(
      'variant',
    );

    expect(selectedVariantId).toBe(mediumVariant.id);
  } finally {
    await apiRequest.dispose();
  }
});
