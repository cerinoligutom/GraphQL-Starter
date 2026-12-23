import { randomUUID } from 'node:crypto';
import { db } from '#db';
import { userService } from '#modules/user/services/user.service.ts';
import { expect, test, vi } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { graphql, login } = await startApp();

test('requires a session', async () => {
  const response = await graphql('{ pets { id } }');

  expect(response).toMatchObject({ data: null, errors: [{ extensions: { code: 'UNAUTHENTICATED' } }] });
});

test('returns a page of pets, oldest first, and gets their owners with a single query', async () => {
  const ana = await createUser({ firstName: 'Ana' });
  const ben = await createUser({ firstName: 'Ben' });
  const createPet = (name: string, ownerId: string, createdAt: string) => ({
    id: randomUUID(),
    name,
    ownerId,
    createdAt: new Date(createdAt),
    updatedAt: new Date(),
  });
  await db
    .insertInto('pets')
    .values([
      createPet('Tagpi', ana.id, '2000-01-04'),
      createPet('Bantay', ana.id, '2000-01-02'),
      createPet('Muning', ben.id, '2000-01-03'),
      createPet('Putol', ben.id, '2000-01-01'),
    ])
    .execute();
  const findByIds = vi.spyOn(userService, 'findByIds');

  const response = await graphql('{ pets(offset: 1, limit: 3) { name owner { fullName } } }', { headers: await login(ana) });

  expect(response).toEqual({
    data: {
      pets: [
        { name: 'Bantay', owner: { fullName: 'Ana dela Cruz' } },
        { name: 'Muning', owner: { fullName: 'Ben dela Cruz' } },
        { name: 'Tagpi', owner: { fullName: 'Ana dela Cruz' } },
      ],
    },
  });
  expect(findByIds).toHaveBeenCalledExactlyOnceWith([ana.id, ben.id]);
});
