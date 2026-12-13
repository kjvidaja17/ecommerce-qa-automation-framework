import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';

interface Product {
  id: string;
  name: string;
  slug: string;
}

interface ProductCollectionData {
  products: {
    edges: Array<{
      node: Product;
    }>;
  };
}

test('API-002 - retrieves product collection for default channel', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query ProductCollection($channel: String!) {
          products(first: 10, channel: $channel) {
            edges {
              node {
                id
                name
                slug
              }
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products.length).toBeGreaterThan(0);
  expect(products.length).toBeLessThanOrEqual(10);

  for (const product of products) {
    expect(product.id.trim()).not.toBe('');
    expect(product.name.trim()).not.toBe('');
    expect(product.slug.trim()).not.toBe('');
  }

  const productIds = products.map((product) => product.id);

  expect(new Set(productIds).size).toBe(productIds.length);
});
