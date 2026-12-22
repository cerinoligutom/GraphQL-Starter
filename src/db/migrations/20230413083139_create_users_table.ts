import type { Kysely } from 'kysely';
import { sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('users')
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('firstName', 'varchar(100)', (col) => col.notNull())
    .addColumn('middleName', 'varchar(100)')
    .addColumn('lastName', 'varchar(100)', (col) => col.notNull())
    .addColumn('email', 'varchar(320)', (col) => col.notNull())
    .addColumn('hashedPassword', 'text', (col) => col.notNull())
    .addColumn('createdAt', 'timestamptz(3)', (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    // The database doesn't update this by itself. Always set it when inserting or updating a record.
    .addColumn('updatedAt', 'timestamptz(3)', (col) => col.notNull())
    .execute();

  await db.schema.createIndex('users_email_key').on('users').column('email').unique().execute();
}
