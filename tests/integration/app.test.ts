import { createApp } from '#create-app.ts';
import { db } from '#db';
import { redisClient } from '#redis';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { expect, test, vi } from 'vitest';

test('starts, and shuts down when it receives SIGTERM', async () => {
  const app = spawn(process.execPath, [path.join(import.meta.dirname, '../../src/app.ts')], {
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const closed = once(app, 'close');

  const output: string[] = [];
  for await (const line of createInterface(app.stdout)) {
    output.push(line);

    if (line.startsWith('Server is now up')) {
      app.kill('SIGTERM');
    }
  }
  const [exitCode] = await closed;

  expect(output).toContain('SIGTERM received, server is starting cleanup');
  expect(exitCode).toBe(0);
});

// The test above can't notice a connection that stays open, because everything gets closed anyway when the process exits.
test('stop() closes the HTTP server and all connections', async () => {
  const { httpServer, stop } = await createApp();
  await once(httpServer.listen(0), 'listening');

  const { port } = httpServer.address() as AddressInfo;
  const webSocket = new WebSocket(`ws://localhost:${port}/graphql`, 'graphql-transport-ws');
  await once(webSocket, 'open');
  const closed = once(webSocket, 'close');
  // Kysely only connects to the database with the first query. Before that, `db.destroy()` has nothing to close.
  await db.selectFrom('users').execute();

  await stop();

  expect(httpServer.listening).toBe(false);
  // 1001 means that the server is going away.
  expect(await closed).toEqual([expect.objectContaining({ code: 1001 })]);
  // Redis closes its connection shortly after `disconnect()` returns.
  await vi.waitFor(() => expect(redisClient.status).toBe('end'));
  await expect(db.selectFrom('users').execute()).rejects.toThrow('driver has already been destroyed');
});
