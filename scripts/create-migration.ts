/**
 * Creates a new migration file. Usage: `pnpm db:create-migration create_pets_table`
 */

import { writeFileSync } from 'node:fs';

const name = process.argv[2];

if (!name || !/^\w+$/.test(name)) {
  console.error('Usage: pnpm db:create-migration <name_of_the_migration>');
  process.exit(1);
}

// Migrations run in alphabetical order, so the file name starts with the current UTC time. e.g. 20230413083139
const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const file = `src/db/migrations/${timestamp}_${name}.ts`;

writeFileSync(
  file,
  `import type { Kysely } from 'kysely';

// https://kysely.dev/docs/migrations
export async function up(db: Kysely<any>): Promise<void> {
  throw new Error('Not implemented');
}
`,
);

console.info(`Created ${file}`);
