import { db } from '#db';
import { SystemRoleID } from '#shared/constants';
import { bcryptUtil } from '#utils';
import { randomUUID } from 'node:crypto';

async function seed() {
  // Follow https://github.com/kysely-org/kysely/issues/257 for fine-grained transaction API.
  // For now, everything will be inside `execute()`.

  await db
    .transaction()
    .setIsolationLevel('serializable')
    .execute(async (trx) => {
      console.info('Seeding System Roles...');
      const superadminSystemRole = await trx
        .insertInto('system_roles')
        .values({
          id: SystemRoleID.SUPER_ADMINISTRATOR,
          name: 'Super Administrator',
          description: 'The chosen ones',
        })
        .onConflict(
          // https://kysely-org.github.io/kysely/classes/InsertQueryBuilder.html#onConflict
          (oc) => oc.column('id').doNothing(),
        )
        .returningAll()
        .executeTakeFirst();

      console.info('Seeding Users...');
      const superadmin = await trx
        .insertInto('users')
        .values({
          id: randomUUID(),
          email: 'superadmin@app.com',
          hashedPassword: await bcryptUtil.generateHash('password'),
          firstName: 'Superadmin',
          lastName: 'SA',
          updatedAt: new Date(),
        })
        .onConflict((oc) => oc.column('email').doNothing())
        .returningAll()
        .executeTakeFirst();

      if (superadmin && superadminSystemRole) {
        console.info('Seeding Super Admin Role for seeded Super Admin User...');
        await trx
          .insertInto('user_system_roles')
          .values({
            userId: superadmin.id,
            systemRoleId: superadminSystemRole.id,
          })
          .onConflict((oc) => oc.columns(['userId', 'systemRoleId']).doNothing())
          .execute();
      }

      console.info('Seeding Pets...');
      // The user from above isn't returned if it already existed.
      const owner = await trx.selectFrom('users').select('id').where('email', '=', 'superadmin@app.com').executeTakeFirstOrThrow();
      await trx
        .insertInto('pets')
        .values([
          { id: '101f4762-ba59-4bda-a6a0-61e06c688248', name: 'Bantay', ownerId: owner.id, updatedAt: new Date() },
          { id: 'c6468e5a-0246-48c8-8cd3-1af26de7ff01', name: 'Muning', ownerId: owner.id, updatedAt: new Date() },
        ])
        .onConflict((oc) => oc.column('id').doNothing())
        .execute();
    });
}

try {
  await seed();
} finally {
  await db.destroy();
}
