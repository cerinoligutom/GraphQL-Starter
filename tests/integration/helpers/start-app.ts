import { createApp } from '#create-app.ts';
import type { AddressInfo } from 'node:net';
import { afterAll, expect } from 'vitest';

type RequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  /** Objects are sent as JSON, strings are sent as they are. */
  body?: object | string;
};

/**
 * Starts the app on a random port. It's stopped when all tests in the file are done.
 */
export async function startApp() {
  const { httpServer, stop } = await createApp();
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  afterAll(stop);

  const { port } = httpServer.address() as AddressInfo;

  const request = (path: string, { method = 'GET', headers, body }: RequestOptions = {}) =>
    fetch(`http://localhost:${port}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'object' ? JSON.stringify(body) : body,
    });

  const graphql = async (query: string, { variables, headers }: { variables?: object; headers?: Record<string, string> } = {}) => {
    const response = await request('/graphql', { method: 'POST', headers, body: { query, variables } });
    return response.json();
  };

  /** Logs in and returns the headers that authenticate the next requests. */
  const login = async ({ email, password }: { email: string; password: string }) => {
    const response = await request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'st-auth-mode': 'cookie' },
      body: { email, password },
    });
    expect(response.status).toBe(200);

    const cookies = response.headers.getSetCookie().map((cookie) => cookie.split(';')[0]);

    return { cookie: cookies.join('; ') };
  };

  return { request, graphql, login, webSocketUrl: `ws://localhost:${port}/graphql` };
}
