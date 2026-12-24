import { Pool, type QueryResultRow } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST ?? 'localhost',
  port: Number(process.env.PGPORT ?? 5433),
  user: process.env.PGUSER ?? 'saleor',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE ?? 'saleor',
  options: '-c default_transaction_read_only=on',
  max: 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
) {
  return pool.query<T>(text, values);
}

let closePromise: Promise<void> | undefined;

export function closeDatabase(): Promise<void> {
  closePromise ??= pool.end();
  return closePromise;
}
