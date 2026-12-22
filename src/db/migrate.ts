/**
 * Runs the migrations in `src/db/migrations` that haven't been run yet. This is also what you run in production.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { FileMigrationProvider, Migrator } from 'kysely/migration';
import { db } from '#db';

const migrator = new Migrator({
  db,
  provider: new FileMigrationProvider({
    fs,
    path,
    migrationFolder: path.join(import.meta.dirname, 'migrations'),
  }),
});

const { error, results } = await migrator.migrateToLatest();
await db.destroy();

if (error) {
  // All pending migrations run in a single transaction, so a failure also undoes the ones that ran before it.
  const failed = results?.find((result) => result.status === 'Error');
  console.error(failed ? `"${failed.migrationName}" failed. No migrations were applied.` : 'No migrations were applied.');
  console.error(error);
  process.exit(1);
}

results?.forEach((result) => console.info(`Applied ${result.migrationName}`));
console.info('The database is up to date.');
