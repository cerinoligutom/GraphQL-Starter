import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Only print the logs of tests that fail.
    silent: 'passed-only',

    // The app finds these files by itself, so Vitest doesn't know which tests use them. In watch mode, changing one
    // runs all tests again.
    forceRerunTriggers: [...configDefaults.forceRerunTriggers, '**/src/modules/**/graphql/**'],

    experimental: {
      // Lets Node load the files, the same way it runs the app. Vitest would normally load them with Vite, but then parts
      // of the app get their own copy of `graphql` and the errors in GraphQL responses lose their error codes.
      viteModuleRunner: false,
    },

    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
          env: {
            // Makes sure that a unit test can't use your development services by accident.
            POSTGRES_CONNECTION_URL: 'postgresql://not-available-in-unit-tests',
            REDIS_CONNECTION_URL: 'redis://not-available-in-unit-tests',
            SUPERTOKENS_CONNECTION_URL: 'http://not-available-in-unit-tests',
          },
        },
      },
    ],
  },
});
