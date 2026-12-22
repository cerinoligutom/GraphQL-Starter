/**
 * Regenerates the GraphQL types whenever a `.graphql` file changes.
 *
 * GraphQL Code Generator has its own watch mode but it always watches the whole project directory, including
 * `node_modules` and `docker-volumes`.
 */

import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';

let timeout: NodeJS.Timeout;

watch('src/modules', { recursive: true }, (_event, filename) => {
  if (!filename?.endsWith('.graphql')) {
    return;
  }

  // Saving a file can trigger multiple events
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    spawnSync('pnpm', ['generate:gql-types'], { stdio: 'inherit' });
  }, 100);
});
