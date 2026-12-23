import { db } from '#db';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test } from 'vitest';
import { startApp } from './helpers/start-app.ts';

const { request } = await startApp();

/** Throws if the script fails. */
const seed = () => execFileSync(process.execPath, [path.join(import.meta.dirname, '../../scripts/seed-db.ts')], { stdio: 'pipe' });

test('seeds the superadmin and can be run more than once', async () => {
  seed();
  seed();

  const superadmins = await db.selectFrom('users').selectAll().where('email', '=', 'superadmin@app.com').execute();
  expect(superadmins).toHaveLength(1);

  const response = await request('/api/v1/auth/login/superadmin');
  expect(response.status).toBe(200);
  expect(await response.text()).toBe('superadmin logged in');
});
