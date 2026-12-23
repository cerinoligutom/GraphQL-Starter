import { execFileSync } from 'node:child_process';
import pg from 'pg';

/** Creates the tables, the same way as in production. */
function migrate(connectionUrl: string): void {
  execFileSync(process.execPath, ['src/db/migrate.ts'], {
    env: { ...process.env, POSTGRES_CONNECTION_URL: connectionUrl },
    stdio: 'pipe',
  });
}

/** Docker picks the port that a service is published on. This returns it as `<host>:<port>`. */
function getAddress(service: string, port: number): string {
  return execFileSync('docker', ['compose', 'port', service, String(port)], { encoding: 'utf8' }).trim();
}

function isRunning(processId: number): boolean {
  try {
    // This doesn't stop the process, it only checks if it exists.
    process.kill(processId, 0);
    return true;
  } catch {
    return false;
  }
}

/** Drops the databases of this run and of previous ones that were interrupted, e.g. with Ctrl+C. */
async function dropDatabases(client: pg.Client): Promise<void> {
  const { rows } = await client.query<{ datname: string }>(`SELECT datname FROM pg_database WHERE starts_with(datname, 'test_')`);

  for (const { datname } of rows) {
    const processId = Number(datname.split('_')[1]);

    if (processId === process.pid || !isRunning(processId)) {
      await client.query(`DROP DATABASE IF EXISTS ${datname} WITH (FORCE)`);
    }
  }
}

/**
 * Runs once before all integration tests. It starts the services and creates the database that `setup.ts` copies for
 * every test file. The environment variables that are set here are passed on to the tests.
 */
export default async function globalSetup() {
  // These keep running after the tests so that the next run starts faster.
  execFileSync('docker', ['compose', 'up', '--detach', '--wait', 'test-db', 'test-redis', 'test-supertokens'], { stdio: 'inherit' });

  const postgresUrl = `postgresql://postgres:password@${getAddress('test-db', 5432)}`;
  // With the process ID, the tests can run more than once at the same time, e.g. in your terminal and editor.
  const template = `test_${process.pid}`;

  process.env.REDIS_CONNECTION_URL = `redis://${getAddress('test-redis', 6379)}`;
  process.env.SUPERTOKENS_CONNECTION_URL = `http://${getAddress('test-supertokens', 3567)}`;
  process.env.TEST_POSTGRES_URL = postgresUrl;
  process.env.TEST_DATABASE_TEMPLATE = template;

  const client = new pg.Client(`${postgresUrl}/postgres`);
  await client.connect();
  await dropDatabases(client);
  await client.query(`CREATE DATABASE ${template}`);
  migrate(`${postgresUrl}/${template}`);

  return async function globalTeardown() {
    await dropDatabases(client);
    await client.end();
  };
}
