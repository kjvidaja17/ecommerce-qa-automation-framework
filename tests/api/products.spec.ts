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
interface ProductDetailsData {
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
  } | null;
}

test('API-003 - retrieves product details by slug', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductDetailsData>(request, {
      query: `
        query ProductDetails($slug: String!, $channel: String!) {
          product(slug: $slug, channel: $channel) {
            id
            name
            slug
            description
          }
        }
      `,
      variables: {
        slug: 'apple-juice',
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);

  const product = body.data?.product;

  expect(product).not.toBeNull();

  if (!product) {
    throw new Error('Expected Apple Juice product was not returned.');
  }

  expect(product.id.trim()).not.toBe('');
  expect(product.name).toBe('Apple Juice');
  expect(product.slug).toBe('apple-juice');
  expect(product.description).toBeTruthy();
});

interface NonexistentProductData {
  product: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

test('API-005 - returns null for a nonexistent product', async ({
  request,
}) => {
  const nonexistentSlug = 'api005-nonexistent-product-7f9c2d';

  const { httpResponse, body } =
    await executeGraphQL<NonexistentProductData>(request, {
      query: `
        query NonexistentProduct($slug: String!, $channel: String!) {
          product(slug: $slug, channel: $channel) {
            id
            name
            slug
          }
        }
      `,
      variables: {
        slug: nonexistentSlug,
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();
  expect(body.data?.product).toBeNull();
});

test('API-008 - returns an empty product collection for an invalid channel', async ({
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
        channel: 'invalid-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();
  expect(body.data?.products.edges).toEqual([]);
});
