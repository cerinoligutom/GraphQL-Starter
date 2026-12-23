import { userByIdLoader } from '#modules/user/graphql/dataloaders';
import { userService } from '#modules/user/services/user.service.ts';
import { expect, test, vi } from 'vitest';

// Replaces the service so the test doesn't need a database.
vi.mock('#modules/user/services/user.service.ts', () => ({ userService: { findByIds: vi.fn() } }));

test('returns the users in the requested order with a single query', async () => {
  // Databases don't return the rows in the order of the IDs in the query. The loader only looks at the IDs.
  vi.mocked(userService.findByIds).mockResolvedValue([{ id: 'b' }, { id: 'a' }] as never);
  const loader = userByIdLoader({ userId: null });

  const users = await Promise.all([loader.load('a'), loader.load('missing'), loader.load('b')]);

  expect(users).toEqual([{ id: 'a' }, null, { id: 'b' }]);
  expect(userService.findByIds).toHaveBeenCalledExactlyOnceWith(['a', 'missing', 'b']);
});
