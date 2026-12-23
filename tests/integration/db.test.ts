import { db } from '#db';
import { sql } from 'kysely';
import pg from 'pg';
import { expect, test, vi } from 'vitest';

// Without the listeners in `src/db/index.ts`, the errors would crash the app. Here, Vitest reports them as unhandled.
test('keeps working when its connections break', async () => {
  const clientQuery = vi.spyOn(pg.Client.prototype, 'query');
  const query = (seconds: number) => sql`SELECT pg_sleep(${seconds})`.execute(db);

  // Opens two connections. One of them is in use again when they break.
  await Promise.all([query(0.1), query(0.1)]);
  const interruptedQuery = query(10);
  await vi.waitFor(() => expect(clientQuery).toHaveBeenCalledTimes(3));

  for (const client of new Set(clientQuery.mock.contexts as pg.Client[])) {
    client.connection.stream.destroy(new Error('read ECONNRESET'));
  }

  await expect(interruptedQuery).rejects.toThrow('read ECONNRESET');
  await query(0);
});
