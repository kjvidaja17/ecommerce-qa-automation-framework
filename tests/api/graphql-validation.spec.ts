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
