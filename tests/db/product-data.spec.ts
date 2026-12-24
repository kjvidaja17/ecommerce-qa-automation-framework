import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';
import { closeDatabase, query } from '../../src/db/database-client';

interface ProductVariantsData {
  product: {
    name: string;
    slug: string;
    productVariants: {
      edges: Array<{
        node: {
          id: string;
          name: string;
          sku: string;
        };
      }>;
    };
  } | null;
}

interface DatabaseProductVariant {
  product_name: string;
  product_slug: string;
  variant_id: number;
  variant_name: string;
  sku: string;
  channel_slug: string;
  channel_currency: string;
  price_amount: string;
  listing_currency: string;
  is_available_for_purchase: boolean;
}

function decodeSaleorId(id: string): number {
  const decoded = Buffer.from(id, 'base64').toString('utf8');
  const numericId = decoded.split(':').pop();

  if (!numericId || !/^\d+$/.test(numericId)) {
    throw new Error(`Unexpected Saleor variant ID: ${id}`);
  }

  return Number(numericId);
}

test('DB-001 - Saleor API product and variants match PostgreSQL channel data', async ({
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
                    sku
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

    const databaseResult = await query<DatabaseProductVariant>(
      `
        SELECT
          p.name AS product_name,
          p.slug AS product_slug,
          v.id AS variant_id,
          v.name AS variant_name,
          v.sku,
          c.slug AS channel_slug,
          c.currency_code AS channel_currency,
          l.price_amount,
          l.currency AS listing_currency,
          l.is_available_for_purchase
        FROM product_product p
        INNER JOIN product_productvariant v
          ON v.product_id = p.id
        INNER JOIN product_productvariantchannellisting l
          ON l.variant_id = v.id
        INNER JOIN channel_channel c
          ON c.id = l.channel_id
        WHERE p.slug = $1
          AND c.slug = $2
        ORDER BY v.id
      `,
      ['ascii-tee', 'default-channel'],
    );

    expect(databaseResult.rows).toHaveLength(5);

    const databaseProduct = databaseResult.rows[0];

    expect(product.name).toBe(databaseProduct.product_name);
    expect(product.slug).toBe(databaseProduct.product_slug);

    const apiVariants = product.productVariants.edges
      .map(({ node }) => ({
        id: decodeSaleorId(node.id),
        name: node.name,
        sku: node.sku,
      }))
      .sort((a, b) => a.id - b.id);

    const databaseVariants = databaseResult.rows.map((variant) => ({
      id: variant.variant_id,
      name: variant.variant_name,
      sku: variant.sku,
    }));

    expect(apiVariants).toEqual(databaseVariants);
    expect(apiVariants).toHaveLength(5);

    for (const variant of databaseResult.rows) {
      expect(variant.channel_slug).toBe('default-channel');
      expect(variant.listing_currency).toBe(variant.channel_currency);
      expect(Number(variant.price_amount)).toBeGreaterThan(0);
      expect(variant.is_available_for_purchase).toBe(true);
    }
  } finally {
    await apiRequest.dispose();
    await closeDatabase();
  }
});
