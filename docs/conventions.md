# Conventions

These are the rules that the code follows. Tools check some of them, such as `pnpm lint`, `pnpm tsc-check` and the tests. The rest is up to you.

- [Imports](#imports)
- [Native TypeScript](#native-typescript)
- [Files that the app reads](#files-that-the-app-reads)
- [File names](#file-names)
- [Barrel files](#barrel-files)
- [Environment variables](#environment-variables)
- [Use cases](#use-cases)
- [Errors](#errors)
- [GraphQL](#graphql)
- [Database](#database)
- [Commit messages](#commit-messages)

## Imports

Anything under `src` can be imported with the `#` prefix. Folders resolve to their barrel file while files need their extension.

```ts
import { db } from '#db'; // src/db/index.ts
import { BaseError } from '#errors/base.error.ts'; // src/errors/base.error.ts
import { loginHandler } from './handlers/login.handler.ts'; // Relative imports work too
```

Use `#` for everything outside of your module. Within a module, relative imports are fine.

This is a native Node feature called [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) so it works everywhere without any extra tooling. See the `imports` field in `package.json`.

## Native TypeScript

Node runs the `.ts` files directly by [stripping the types](https://nodejs.org/api/typescript.html#type-stripping), both in development and in production. `tsc` is only used for type checking. There are two things to keep in mind:

- Syntax that needs to be transpiled such as `enum`, `namespace` and constructor parameter properties can't be used. TypeScript will report an error if you do. For enums, use a `const` object instead. See `src/shared/constants/sort-direction.enum.ts` for an example.
- Types have to be imported with `import type`. Oxlint can fix this for you.

## Files that the app reads

The app has to work no matter which folder it's started from. If your code reads a file, such as a template for an email, build its path from the folder of your code:

```ts
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const template = await readFile(path.join(import.meta.dirname, '../templates/welcome.html'), 'utf8');
```

Don't use a relative path like `./src/modules/user/templates/welcome.html` or `process.cwd()`. Node looks these up in the folder that the app is started from, so the file is only found if that happens to be the project folder. The same goes for paths that you pass to a library, such as `express.static()`.

To catch wrong paths, the integration tests don't run in the project folder. If a test can't find a file that's clearly there, this is why. It only works for code that a test runs, so write one if your code reads a file. See `tests/integration/setup.ts`.

Two more things:

- Keep the files in `src`, because the production image doesn't include the other folders.
- You can import JSON files, so you don't need a path for them: `import countries from './countries.json' with { type: 'json' };`

Scripts in `scripts` are an exception because pnpm always starts them in the project folder.

## File names

Generally, use `kebab-case`.

In most cases, we include the file `functionality` in its file name in the format:

`<file-name>.<functionality>.<extension>`

For example:

- get-users`.use-case`.ts
- sort-direction`.enum`.ts
- user`.factory`.ts
- bcrypt`.util`.ts

TypeScript `Interface` and `Type` file names should match their definition name.

For example:

| Interface/Type name   | File name                |
| --------------------- | ------------------------ |
| `IAccessTokenPayload` | `IAccessTokenPayload`.ts |
| `IContext`            | `IContext`.ts            |
| `ErrorHandler`        | `ErrorHandler`.ts        |

## Barrel files

This project makes use of **barrel files**, those `index.ts` files you see on most of the folders. If there's one, don't forget to export your new files from it. Folders without one, such as `use-cases`, are imported by file.

## Environment variables

- Only the files in `src/config` read `process.env`. Everything else imports the values from there. For example, `env` from `#config/environment.ts`.
- Add new ones to the Zod schema, so that the app tells you right away if a value is missing or invalid.
- If the default value is only meant for development, use `requiredInProduction()`. The app then doesn't start in production until someone sets it.
- Add them to the [sample environment file](../README.md#sample-environment-file) too.

## Use cases

- One use case per file. It takes a DTO and the context, and returns an object so that you can extend it later.
- Check first if the user is logged in, then validate the DTO with `createSchemaValidator()`. See `get-user.use-case.ts` for an example.
- Never call another use case. See [Layers](architecture.md#layers) for why and what to do instead.

## Errors

- Throw one of the [classes](architecture.md#errors) in `src/errors`. If none of them fits, add one that extends `BaseError`.
- Don't create error responses yourself. Just throw, and the edges of the app take care of it.
- If a library throws an error that clients should know about, add a function for it to `src/errors/error-handler`. Return `null` for every error that you don't know.

## GraphQL

- One resolver per file, with its kind in the name. For example, `users.query.ts` or `_dummy.subscription.ts`. Add it to the `index.ts` of the folder.
- Set the return type of a factory function to the generated type. That way, TypeScript tells you when it no longer matches the schema.
- If a field gets something from another table, use a DataLoader in its resolver. See `owner.query.ts` for an example.
- Export every enum of the schema from `src/graphql/enums`. The generated types won't compile without it.
- Only import types from `#generated/graphql`. The files don't exist in production.

## Database

- `src/db/types.ts` is generated by `pnpm db:migrate`, so don't edit it yourself.
- Don't edit a migration that others already ran. [Create a new one](../README.md#database-migrations-and-seeding) instead.
- If you change a table, also update its Zod schema in `src/db/schema/index.ts`.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/) in lowercase. For example, `fix: give the list of users a fixed order`.
