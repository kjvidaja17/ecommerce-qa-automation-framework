import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';

test('API-001 - retrieves Saleor shop information', async ({ request }) => {
  const { httpResponse, body } = await executeGraphQL<{
    shop: {
      name: string;
    };
  }>(request, {
    query: `
      query ShopName {
        shop {
          name
        }
      }
    `,
  });

  expect(httpResponse.status()).toBe(200);
  expect(body.errors ?? []).toHaveLength(0);
  expect(body.data?.shop.name).toBe('Saleor e-commerce');
});
