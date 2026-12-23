import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

test('the app does not start in production if an environment variable is missing', () => {
  const { status, stderr } = spawnSync(process.execPath, [resolve('src/app.ts')], {
    // The app reads `.env` from the current directory. This one doesn't have it.
    cwd: import.meta.dirname,
    env: { NODE_ENV: 'production', REDIS_CONNECTION_URL: 'redis://localhost' },
    encoding: 'utf8',
    // Stops the app in case it does start. Otherwise, this test would wait forever.
    timeout: 10_000,
  });

  expect(status).toBe(1);
  expect(stderr).toContain('POSTGRES_CONNECTION_URL');
  expect(stderr).not.toContain('REDIS_CONNECTION_URL');
});
