import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { expect, test, vi } from 'vitest';

test('the app does not start in production if an environment variable is missing', () => {
  const { status, stderr } = spawnSync(process.execPath, ['src/app.ts'], {
    // An empty variable counts as missing. If it was left out, the app could still find it in your `.env` file.
    env: { NODE_ENV: 'production', POSTGRES_CONNECTION_URL: '', REDIS_CONNECTION_URL: 'redis://localhost' },
    encoding: 'utf8',
    // Stops the app in case it does start. Otherwise, this test would wait forever.
    timeout: 10_000,
  });

  expect(status).toBe(1);
  expect(stderr).toContain('POSTGRES_CONNECTION_URL');
  expect(stderr).not.toContain('REDIS_CONNECTION_URL');
});

// Pretends that there is a `.env` file, so the test doesn't depend on yours.
vi.mock('node:fs', () => ({ existsSync: () => true }));

test('reads `.env` from the project folder, no matter which folder the app is started from', async () => {
  const loadEnvFile = vi.spyOn(process, 'loadEnvFile').mockReturnValue();

  await import('#config/environment.ts');

  expect(loadEnvFile).toHaveBeenCalledExactlyOnceWith(path.resolve('.env'));
});
