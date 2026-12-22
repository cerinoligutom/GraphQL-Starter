/**
 * Deletes everything in the `public` schema. SuperTokens has its own schema in the same database so its tables stay.
 */

import { createInterface } from 'node:readline/promises';
import { env } from '#config/environment.ts';
import { db } from '#db';

const { host, pathname } = new URL(env.POSTGRES_CONNECTION_URL);

const readline = createInterface({ input: process.stdin, output: process.stdout });
const answer = await readline.question(`All data in the "public" schema of ${host}${pathname} will be lost. Continue? (y/N) `);
readline.close();

if (answer.toLowerCase() !== 'y') {
  console.info('Nothing was deleted.');
  process.exit(1);
}

await db.transaction().execute(async (trx) => {
  await trx.schema.dropSchema('public').cascade().execute();
  await trx.schema.createSchema('public').execute();
});

await db.destroy();
