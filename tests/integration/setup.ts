import { tmpdir } from 'node:os';
import pg from 'pg';

/**
 * Runs before every integration test file and before the file imports the app. The app connects to the database as soon
 * as it's imported, so this is the last chance to tell it which one to use.
 *
 * Every worker has its own database, which is recreated for each test file. That way, every file starts with empty tables
 * and files can run at the same time.
 */
const { TEST_POSTGRES_URL, TEST_DATABASE_TEMPLATE, VITEST_POOL_ID } = process.env;
const database = `${TEST_DATABASE_TEMPLATE}_${VITEST_POOL_ID}`;

const client = new pg.Client(`${TEST_POSTGRES_URL}/postgres`);
await client.connect();
await client.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${database} TEMPLATE ${TEST_DATABASE_TEMPLATE}`);
await client.end();

process.env.POSTGRES_CONNECTION_URL = `${TEST_POSTGRES_URL}/${database}`;

// The app has to work no matter which folder it's started from, so the tests run in a different one. If the app can't find
// a file here, build its path from `import.meta.dirname`. See "Files that the app reads" in `docs/conventions.md`.
process.chdir(tmpdir());
