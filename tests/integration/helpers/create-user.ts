import { db } from '#db';
import type { User } from '#db/types.ts';
import { bcryptUtil } from '#utils';
import type { Insertable } from 'kysely';
import { randomUUID } from 'node:crypto';

/**
 * Adds a user directly to the database. The returned `password` is the plain one so you can log in with it.
 */
export async function createUser(values: Partial<Insertable<User>> = {}) {
  const password = 'password';

  const user = await db
    .insertInto('users')
    .values({
      id: randomUUID(),
      email: `${randomUUID()}@app.com`,
      firstName: 'Juan',
      lastName: 'dela Cruz',
      // Hashing with the default number of rounds takes about a second.
      hashedPassword: await bcryptUtil.generateHash(password, 4),
      updatedAt: new Date(),
      ...values,
    })
    .returningAll()
    .executeTakeFirstOrThrow();

  return { ...user, password };
}
