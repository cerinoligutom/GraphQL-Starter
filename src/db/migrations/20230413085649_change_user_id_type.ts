import type { Kysely } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable('users')
    .alterColumn('id', (col) => col.setDataType('varchar(36)'))
    .execute();
}
