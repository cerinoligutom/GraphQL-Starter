import type { Kysely } from 'kysely';
import { sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('pets')
    .addColumn('id', 'varchar(36)', (col) => col.primaryKey())
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('ownerId', 'varchar(36)', (col) => col.notNull().references('users.id').onDelete('restrict').onUpdate('cascade'))
    .addColumn('createdAt', 'timestamptz(3)', (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    // The database doesn't update this by itself. Always set it when inserting or updating a record.
    .addColumn('updatedAt', 'timestamptz(3)', (col) => col.notNull())
    .execute();
}
