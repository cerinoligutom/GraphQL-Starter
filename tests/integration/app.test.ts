import { createApp } from '#create-app.ts';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { createInterface } from 'node:readline';
import { expect, test } from 'vitest';

test('starts, and shuts down when it receives SIGTERM', async () => {
  const app = spawn(process.execPath, ['src/app.ts'], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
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
test('stop() closes the HTTP server and open WebSockets', async () => {
  const { httpServer, stop } = await createApp();
  await once(httpServer.listen(0), 'listening');

  const { port } = httpServer.address() as AddressInfo;
  const webSocket = new WebSocket(`ws://localhost:${port}/graphql`, 'graphql-transport-ws');
  await once(webSocket, 'open');
  const closed = once(webSocket, 'close');

  await stop();

  expect(httpServer.listening).toBe(false);
  // 1001 means that the server is going away.
  expect(await closed).toEqual([expect.objectContaining({ code: 1001 })]);
});
