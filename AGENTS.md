# AGENTS.md

This is a standalone GraphQL API with Node, Express, Apollo Server, Kysely (PostgreSQL), Redis and SuperTokens. It's a starter that shows an opinionated way to structure an app around GraphQL's features. Others copy from it, so keep the code simple and consistent with what's already there.

## Docs

Read what fits your task before you change something:

- [docs/conventions.md](docs/conventions.md): The rules for all code. Always read this before you write any.
- [docs/architecture.md](docs/architecture.md): The layers, what happens during a request, how the GraphQL parts work together and the reasons behind some decisions.
- [docs/adding-a-feature.md](docs/adding-a-feature.md): The steps for a new feature, from the migration to the tests.
- [README.md](README.md): Setup, environment variables, migrations, sessions, tests and deployment.

If your change makes one of them outdated, update it in the same pull request.

## Commands

```bash
pnpm install
pnpm generate:gql-types # Run this before the first lint and type check, and after changing a `.graphql` file

pnpm lint --fix
pnpm format
pnpm tsc-check
pnpm test:unit          # Works without Docker
pnpm test               # All tests. Starts the services that it needs with Docker.
pnpm test users         # Only the test files with "users" in their path
```

To run the app, follow [Getting Started](README.md#getting-started). If a port is already taken, set another one in `.env` instead of stopping what's using it.

## Rules that are easy to miss

- Node runs the TypeScript files directly, also in production. Don't add a build step, a bundler or aliases such as `@/`.
- Imports need the file extension, even relative ones. The exception is a folder with a barrel file, such as `#db`.
- No `enum`, `namespace` or constructor parameter properties. Import types with `import type`.
- If code in `src` reads a file, build its path from `import.meta.dirname`. Never use `process.cwd()` or a relative path, because the app has to work no matter which folder it's started from. Keep the file in `src` and write an integration test for that code.
- Resolvers and route handlers call one use case and never query the database. Use cases never call each other. Put what they share in a service.
- Only the files in `src/config` read `process.env`.
- The type definitions and resolvers of a module are found automatically. REST routers have to be added in `src/create-app.ts` and DataLoaders in `src/graphql/init-loaders.ts`.
- Don't edit `src/generated` or `src/db/types.ts`. Commands generate them.
- Don't edit a migration that's already in `main`. Create a new one.
- `pnpm db:reset` deletes all data in the database. Ask before you run it.

## Before you finish

- Run `pnpm lint`, `pnpm format`, `pnpm tsc-check` and `pnpm test`. CI checks the same things.
- Write or update the tests of what you changed. See [Testing](README.md#testing).
- Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/) in lowercase.
