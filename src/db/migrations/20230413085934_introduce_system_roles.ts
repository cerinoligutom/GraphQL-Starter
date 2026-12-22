import type { Kysely } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('system_roles')
    .addColumn('id', 'varchar(36)', (col) => col.primaryKey())
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('description', 'text')
    .execute();

  await db.schema.createIndex('system_roles_name_key').on('system_roles').column('name').unique().execute();

  await db.schema
    .createTable('user_system_roles')
    .addColumn('userId', 'varchar(36)', (col) => col.notNull().references('users.id').onDelete('restrict').onUpdate('cascade'))
    .addColumn('systemRoleId', 'varchar(36)', (col) => col.notNull().references('system_roles.id').onDelete('restrict').onUpdate('cascade'))
    .addPrimaryKeyConstraint('user_system_roles_pkey', ['userId', 'systemRoleId'])
    .execute();
}
