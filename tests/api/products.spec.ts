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

interface ProductPaginationData {
  products: {
    edges: Array<{
      node: Product;
    }>;
    pageInfo: {
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      startCursor: string | null;
      endCursor: string | null;
    };
  };
}

test('API-009 - paginates product collection using end cursor', async ({
  request,
}) => {
  const query = `
    query ProductPagination(
      $channel: String!
      $first: Int!
      $after: String
    ) {
      products(first: $first, channel: $channel, after: $after) {
        edges {
          node {
            id
            name
            slug
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  `;

  const { httpResponse: firstHttpResponse, body: firstBody } =
    await executeGraphQL<ProductPaginationData>(request, {
      query,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: null,
      },
    });

  expect(firstHttpResponse.status()).toBe(200);
  expect(firstBody.errors ?? []).toHaveLength(0);
  expect(firstBody.data).toBeDefined();

  const firstProducts =
    firstBody.data?.products.edges.map(({ node }) => node) ?? [];
  const firstPageInfo = firstBody.data?.products.pageInfo;

  expect(firstProducts).toHaveLength(5);
  expect(firstPageInfo).toBeDefined();

  if (!firstPageInfo?.endCursor) {
    throw new Error('Expected the first page to include an end cursor.');
  }

  expect(firstPageInfo.hasNextPage).toBe(true);
  expect(firstPageInfo.hasPreviousPage).toBe(false);
  expect(firstPageInfo.startCursor).toBeTruthy();

  const { httpResponse: secondHttpResponse, body: secondBody } =
    await executeGraphQL<ProductPaginationData>(request, {
      query,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: firstPageInfo.endCursor,
      },
    });

  expect(secondHttpResponse.status()).toBe(200);
  expect(secondBody.errors ?? []).toHaveLength(0);
  expect(secondBody.data).toBeDefined();

  const secondProducts =
    secondBody.data?.products.edges.map(({ node }) => node) ?? [];
  const secondPageInfo = secondBody.data?.products.pageInfo;

  expect(secondProducts).toHaveLength(5);
  expect(secondPageInfo).toBeDefined();

  if (!secondPageInfo) {
    throw new Error('Expected pagination metadata for the second page.');
  }

  expect(secondPageInfo.hasPreviousPage).toBe(true);
  expect(secondPageInfo.startCursor).toBeTruthy();
  expect(secondPageInfo.endCursor).toBeTruthy();

  const productIds = [...firstProducts, ...secondProducts].map(
    ({ id }) => id,
  );

  expect(new Set(productIds).size).toBe(productIds.length);
});

test('API-013 - paginates product collection backward using before cursor', async ({
  request,
}) => {
  const query = `
    query BackwardPagination(
      $channel: String!
      $last: Int!
      $before: String
    ) {
      products(last: $last, channel: $channel, before: $before) {
        edges {
          node {
            id
            name
            slug
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  `;

  const { httpResponse: lastHttpResponse, body: lastBody } =
    await executeGraphQL<ProductPaginationData>(request, {
      query,
      variables: {
        channel: 'default-channel',
        last: 5,
        before: null,
      },
    });

  expect(lastHttpResponse.status()).toBe(200);
  expect(lastBody.errors ?? []).toHaveLength(0);
  expect(lastBody.data).toBeDefined();

  const lastProducts =
    lastBody.data?.products.edges.map(({ node }) => node) ?? [];
  const lastPageInfo = lastBody.data?.products.pageInfo;

  expect(lastProducts).toHaveLength(5);
  expect(lastPageInfo).toBeDefined();

  if (!lastPageInfo?.startCursor) {
    throw new Error('Expected the last page to include a start cursor.');
  }

  expect(lastPageInfo.hasNextPage).toBe(false);
  expect(lastPageInfo.hasPreviousPage).toBe(true);
  expect(lastPageInfo.endCursor).toBeTruthy();

  const { httpResponse: previousHttpResponse, body: previousBody } =
    await executeGraphQL<ProductPaginationData>(request, {
      query,
      variables: {
        channel: 'default-channel',
        last: 5,
        before: lastPageInfo.startCursor,
      },
    });

  expect(previousHttpResponse.status()).toBe(200);
  expect(previousBody.errors ?? []).toHaveLength(0);
  expect(previousBody.data).toBeDefined();

  const previousProducts =
    previousBody.data?.products.edges.map(({ node }) => node) ?? [];
  const previousPageInfo = previousBody.data?.products.pageInfo;

  expect(previousProducts).toHaveLength(5);
  expect(previousPageInfo).toBeDefined();

  if (!previousPageInfo) {
    throw new Error('Expected pagination metadata for the previous page.');
  }

  expect(previousPageInfo.hasNextPage).toBe(true);
  expect(previousPageInfo.hasPreviousPage).toBe(true);
  expect(previousPageInfo.startCursor).toBeTruthy();
  expect(previousPageInfo.endCursor).toBeTruthy();

  const productIds = [...previousProducts, ...lastProducts].map(
    ({ id }) => id,
  );

  expect(new Set(productIds).size).toBe(productIds.length);
});

test('API-023 - treats an empty forward pagination cursor as the first page', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query EmptyCursor(
          $channel: String!
          $first: Int!
          $after: String
        ) {
          products(first: $first, channel: $channel, after: $after) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: '',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(5);
  expect(products[0]?.slug).toBe('apple-juice');

  expect(pageInfo).toBeDefined();
  expect(pageInfo?.hasNextPage).toBe(true);
  expect(pageInfo?.hasPreviousPage).toBe(false);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();
});

test('API-024 - treats an empty backward pagination cursor as the last page', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query EmptyBackwardCursor(
          $channel: String!
          $last: Int!
          $before: String
        ) {
          products(last: $last, channel: $channel, before: $before) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        last: 5,
        before: '',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(5);
  expect(products[0]?.slug).toBe('reversed-monotype-tee');

  expect(pageInfo).toBeDefined();
  expect(pageInfo?.hasNextPage).toBe(false);
  expect(pageInfo?.hasPreviousPage).toBe(true);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();
});

test('API-025 - accepts the maximum forward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query MaximumPagination($channel: String!, $first: Int!) {
          products(first: $first, channel: $channel) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 100,
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(29);
  expect(pageInfo).toBeDefined();

  expect(pageInfo?.hasNextPage).toBe(false);
  expect(pageInfo?.hasPreviousPage).toBe(false);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();
});

test('API-026 - accepts the maximum backward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query MaximumBackwardPagination($channel: String!, $last: Int!) {
          products(last: $last, channel: $channel) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        last: 100,
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(29);
  expect(pageInfo).toBeDefined();

  expect(pageInfo?.hasNextPage).toBe(false);
  expect(pageInfo?.hasPreviousPage).toBe(false);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();

  const productIds = products.map(({ id }) => id);

  expect(new Set(productIds).size).toBe(products.length);
});

test('API-027 - accepts the minimum forward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query MinimumForwardPagination($channel: String!, $first: Int!) {
          products(first: $first, channel: $channel) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 1,
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(1);
  expect(products[0]?.slug).toBe('apple-juice');

  expect(pageInfo).toBeDefined();
  expect(pageInfo?.hasNextPage).toBe(true);
  expect(pageInfo?.hasPreviousPage).toBe(false);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();
  expect(pageInfo?.startCursor).toBe(pageInfo?.endCursor);
});

test('API-028 - accepts the minimum backward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductPaginationData>(request, {
      query: `
        query MinimumBackwardPagination($channel: String!, $last: Int!) {
          products(last: $last, channel: $channel) {
            edges {
              node {
                id
                name
                slug
              }
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        last: 1,
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products =
    body.data?.products.edges.map(({ node }) => node) ?? [];
  const pageInfo = body.data?.products.pageInfo;

  expect(products).toHaveLength(1);
  expect(products[0]?.slug).toBe('white-parrot-cusion');

  expect(pageInfo).toBeDefined();
  expect(pageInfo?.hasNextPage).toBe(false);
  expect(pageInfo?.hasPreviousPage).toBe(true);
  expect(pageInfo?.startCursor).toBeTruthy();
  expect(pageInfo?.endCursor).toBeTruthy();
  expect(pageInfo?.startCursor).toBe(pageInfo?.endCursor);
});

test('API-029 - searches products by name', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query SearchProducts($search: String!, $channel: String!) {
          products(first: 10, channel: $channel, search: $search) {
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
        search: 'Apple Juice',
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products).toHaveLength(1);
  expect(products[0]?.name).toBe('Apple Juice');
  expect(products[0]?.slug).toBe('apple-juice');
});

test('API-030 - returns an empty collection when product search has no matches', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query SearchProducts($search: String!, $channel: String!) {
          products(first: 10, channel: $channel, search: $search) {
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
        search: 'api030-no-matching-product-7f9c2d',
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();
  expect(body.data?.products.edges).toEqual([]);
});

test('API-031 - searches products using a partial name', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query SearchProducts($search: String!, $channel: String!) {
          products(first: 10, channel: $channel, search: $search) {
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
        search: 'apple',
        channel: 'default-channel',
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products).toHaveLength(1);
  expect(products[0]?.name).toBe('Apple Juice');
  expect(products[0]?.slug).toBe('apple-juice');
});

test('API-032 - filters products by slug', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProducts($channel: String!, $filter: ProductFilterInput!) {
          products(first: 10, channel: $channel, filter: $filter) {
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
        filter: {
          slugs: ['apple-juice'],
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products).toHaveLength(1);
  expect(products[0]?.name).toBe('Apple Juice');
  expect(products[0]?.slug).toBe('apple-juice');
});

test('API-033 - filters products by multiple slugs', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProducts($channel: String!, $filter: ProductFilterInput!) {
          products(first: 10, channel: $channel, filter: $filter) {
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
        filter: {
          slugs: ['apple-juice', 'white-parrot-cusion'],
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];
  const productSlugs = products.map(({ slug }) => slug).sort();

  expect(products).toHaveLength(2);
  expect(productSlugs).toEqual(['apple-juice', 'white-parrot-cusion']);
});

test('API-034 - filters products by exact name using where', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProductsWhere($channel: String!, $where: ProductWhereInput!) {
          products(first: 10, channel: $channel, where: $where) {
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
        where: {
          name: {
            eq: 'Apple Juice',
          },
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products).toHaveLength(1);
  expect(products[0]?.name).toBe('Apple Juice');
  expect(products[0]?.slug).toBe('apple-juice');
});

test('API-035 - sorts products by name in ascending order', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query SortProducts($channel: String!, $sortBy: ProductOrder!) {
          products(first: 10, channel: $channel, sortBy: $sortBy) {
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
        sortBy: {
          field: 'NAME',
          direction: 'ASC',
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];
  const productNames = products.map(({ name }) => name);

  expect(products).toHaveLength(10);
  expect(productNames).toEqual([
    'Apple Juice',
    'Banana Juice',
    'Battle-tested at brands like Lush',
    'Bean Juice',
    'Blue Polygon Shirt',
    'Carrot Juice',
    'Cubes Fountain Tee',
    'DRY Sunglasses',
    'Dark Polygon Tee',
    'Darko Polo',
  ]);
});

test('API-036 - sorts products by name in descending order', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query SortProducts($channel: String!, $sortBy: ProductOrder!) {
          products(first: 10, channel: $channel, sortBy: $sortBy) {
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
        sortBy: {
          field: 'NAME',
          direction: 'DESC',
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];
  const productNames = products.map(({ name }) => name);

  expect(products).toHaveLength(10);
  expect(productNames).toEqual([
    'White Parrot Cushion',
    'The Dash Cushion',
    'Team Shirt',
    'Reversed Monotype Tee',
    'Plimsolls',
    "Pirate's Beanie",
    "Paul's Balance 420",
    'Own your stack and data',
    'Neck Warmer',
    'Monospace Tee',
  ]);
});

test('API-037 - returns no products when filtering for unavailable products', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterUnavailableProducts(
          $channel: String!
          $filter: ProductFilterInput!
        ) {
          products(first: 50, channel: $channel, filter: $filter) {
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
        filter: {
          isAvailable: false,
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();
  expect(body.data?.products.edges).toEqual([]);
});

test('API-038 - filters products using OR conditions', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProductsWithOr($channel: String!, $where: ProductWhereInput!) {
          products(first: 10, channel: $channel, where: $where) {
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
        where: {
          OR: [
            {
              name: {
                eq: 'Apple Juice',
              },
            },
            {
              name: {
                eq: 'Banana Juice',
              },
            },
          ],
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];
  const productSlugs = products.map(({ slug }) => slug).sort();

  expect(products).toHaveLength(2);
  expect(productSlugs).toEqual(['apple-juice', 'banana-juice']);
});

test('API-039 - filters products using AND conditions', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProductsWithAnd($channel: String!, $where: ProductWhereInput!) {
          products(first: 10, channel: $channel, where: $where) {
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
        where: {
          AND: [
            {
              name: {
                eq: 'Apple Juice',
              },
            },
            {
              slug: {
                eq: 'apple-juice',
              },
            },
          ],
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];

  expect(products).toHaveLength(1);
  expect(products[0]?.name).toBe('Apple Juice');
  expect(products[0]?.slug).toBe('apple-juice');
});

test('API-040 - returns no products when an AND condition does not match', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProductsWithAnd($channel: String!, $where: ProductWhereInput!) {
          products(first: 10, channel: $channel, where: $where) {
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
        where: {
          AND: [
            {
              name: {
                eq: 'Apple Juice',
              },
            },
            {
              slug: {
                eq: 'banana-juice',
              },
            },
          ],
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();
  expect(body.data?.products.edges).toEqual([]);
});

test('API-041 - filters products using the name oneOf operator', async ({ request }) => {
  const { httpResponse, body } =
    await executeGraphQL<ProductCollectionData>(request, {
      query: `
        query FilterProductsByNameOneOf(
          $channel: String!
          $where: ProductWhereInput!
        ) {
          products(first: 10, channel: $channel, where: $where) {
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
        where: {
          name: {
            oneOf: ['Apple Juice', 'Banana Juice'],
          },
        },
      },
    });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data).toBeDefined();

  const products = body.data?.products.edges.map(({ node }) => node) ?? [];
  const productSlugs = products.map(({ slug }) => slug).sort();

  expect(products).toHaveLength(2);
  expect(productSlugs).toEqual(['apple-juice', 'banana-juice']);
});
