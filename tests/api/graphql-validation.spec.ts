import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';

test('API-004 - rejects an unknown GraphQL field', async ({ request }) => {
  const invalidField = 'fieldThatDoesNotExistForAPI004';

  const { httpResponse, body } = await executeGraphQL<never>(
    request,
    {
      query: `
        query InvalidShopField {
          shop {
            name
            fieldThatDoesNotExistForAPI004
          }
        }
      `,
    },
  );

  expect(httpResponse.status()).toBe(400);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);

  expect(body.errors?.[0]?.message).toContain(
    `Cannot query field "${invalidField}" on type "Shop".`,
  );

  expect(body.data).toBeUndefined();
});

test('API-006 - rejects a missing required GraphQL variable', async ({
  request,
}) => {
  const { httpResponse, body } = await executeGraphQL<never>(
    request,
    {
      query: `
        query ProductDetails($slug: String!, $channel: String!) {
          product(slug: $slug, channel: $channel) {
            id
            name
            slug
          }
        }
      `,
      variables: {
        slug: 'apple-juice',
        // Intentionally omit the required channel variable.
      },
    },
  );

  expect(httpResponse.status()).toBe(400);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);

  expect(body.errors?.[0]?.message).toBe(
    'Variable "$channel" of required type "String!" was not provided.',
  );

  expect(body.data ?? null).toBeNull();
});

test('API-007 - rejects null for a required GraphQL variable', async ({
  request,
}) => {
  const { httpResponse, body } = await executeGraphQL<never>(
    request,
    {
      query: `
        query ProductDetails($slug: String!, $channel: String!) {
          product(slug: $slug, channel: $channel) {
            id
            name
            slug
          }
        }
      `,
      variables: {
        slug: 'apple-juice',
        channel: null,
      },
    },
  );

  expect(httpResponse.status()).toBe(400);
  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);

  expect(body.errors?.[0]?.message).toBe(
    'Variable "$channel" of required type "String!" was not provided.',
  );

  expect(body.data ?? null).toBeNull();
});

interface InvalidProductPaginationData {
  products: null;
}

test('API-010 - rejects a negative product pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidPagination($channel: String!, $first: Int!) {
          products(first: $first, channel: $channel) {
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
        first: -1,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Argument `first` must be a non-negative integer.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-011 - rejects a zero product pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query ZeroPagination($channel: String!, $first: Int!) {
          products(first: $first, channel: $channel) {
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
        first: 0,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'You must provide a `first` or `last` value to properly paginate the `products` connection.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-012 - rejects a product pagination limit exceeding the maximum', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query LargePagination($channel: String!, $first: Int!) {
          products(first: $first, channel: $channel) {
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
        first: 1000,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Requesting 1000 records on the `products` connection exceeds the `first` limit of 100 records.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-014 - rejects a negative backward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidBackwardPagination($channel: String!, $last: Int!) {
          products(last: $last, channel: $channel) {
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
        last: -1,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Argument `last` must be a non-negative integer.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-015 - rejects a zero backward pagination limit', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query ZeroBackwardPagination($channel: String!, $last: Int!) {
          products(last: $last, channel: $channel) {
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
        last: 0,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'You must provide a `first` or `last` value to properly paginate the `products` connection.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-016 - rejects a backward pagination limit exceeding the maximum', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query LargeBackwardPagination($channel: String!, $last: Int!) {
          products(last: $last, channel: $channel) {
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
        last: 1000,
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Requesting 1000 records on the `products` connection exceeds the `last` limit of 100 records.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-017 - rejects an invalid forward pagination cursor', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidCursor(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: 'invalid-cursor',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-018 - rejects an invalid backward pagination cursor', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidBackwardCursor(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        last: 5,
        before: 'invalid-cursor',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-019 - rejects a Base64 cursor with an invalid payload', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query MalformedCursor(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: 'aW52YWxpZC1jdXJzb3I=',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-020 - rejects a Base64 cursor with an invalid JSON structure', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidCursorStructure(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: 'eyJpbnZhbGlkIjoiY3Vyc29yIn0=',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-021 - rejects an incomplete JSON array cursor', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query IncompleteCursor(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: 'WyJpbnZhbGlkIl0=',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});

test('API-022 - rejects a cursor with too many array elements', async ({
  request,
}) => {
  const { httpResponse, body } =
    await executeGraphQL<InvalidProductPaginationData>(request, {
      query: `
        query InvalidCursorLength(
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
          }
        }
      `,
      variables: {
        channel: 'default-channel',
        first: 5,
        after: 'WyJhcHBsZS1qdWljZSIsIjE1MiIsImV4dHJhIl0=',
      },
    });

  expect(httpResponse.status()).toBe(200);

  expect(body.errors).toBeDefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toBe(
    'Received cursor is invalid.',
  );

  expect(body.data?.products).toBeNull();
});
