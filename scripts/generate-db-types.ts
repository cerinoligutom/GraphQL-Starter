/**
 * Generates `src/db/types.ts` from the tables that are currently in the database.
 */

import { generate, PostgresDialect } from 'kysely-codegen';
import { db } from '#db';

await generate({
  db,
  dialect: new PostgresDialect(),
  // SuperTokens has its own schema in the same database. The app never queries it.
  includePattern: 'public.*',
  outFile: 'src/db/types.ts',
  // e.g. The type for the `users` table is `User`
  singularize: true,
});

await db.destroy();
