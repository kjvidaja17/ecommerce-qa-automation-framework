import { expect, test } from '@playwright/test';
import { query } from '../../src/db/database-client';

test('connects to the Saleor database using a read-only session', async () => {
  const result = await query<{
    database: string;
    user: string;
    read_only: string;
  }>(`
    SELECT
      current_database() AS database,
      current_user AS user,
      current_setting('transaction_read_only') AS read_only
  `);

  expect(result.rows).toHaveLength(1);
  expect(result.rows[0].database).toBe('saleor');
  expect(result.rows[0].user).toBe('saleor');
  expect(result.rows[0].read_only).toBe('on');
});
