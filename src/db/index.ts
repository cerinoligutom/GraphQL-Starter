import pg from 'pg';
import { Kysely, PostgresDialect } from 'kysely';
import type { DB } from './types.ts';
import { env } from '#config/environment.ts';

// You might have a more advanced config for your project.
// Set the pool accordingly. See https://node-postgres.com/apis/pool
const pool = new pg.Pool({
  connectionString: env.POSTGRES_CONNECTION_URL,
});

// Connections can break at any time, e.g. when Postgres restarts. The pool replaces them by itself, but without these
// listeners, the error would crash the app.
pool.on('connect', (client) => {
  client.on('error', (error) => {
    console.error('Lost a connection to the database:', error.message);
  });
});
// Repeats the errors of the connections that weren't in use, so there's nothing left to do.
pool.on('error', () => {});

export const db = new Kysely<DB>({
  dialect: new PostgresDialect({ pool }),
});
