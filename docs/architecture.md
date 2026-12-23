# Architecture

This starter is a standalone GraphQL API that shows an opinionated way to structure an app around GraphQL's features. It also has a small REST API that uses the same business logic.

This page explains how everything works together. For the rules that the code follows, see [Conventions](conventions.md). For the steps to build something, see [Adding a feature](adding-a-feature.md).

- [Layers](#layers)
- [What happens during a request](#what-happens-during-a-request)
- [Modules](#modules)
- [GraphQL](#graphql)
- [Errors](#errors)
- [Sessions](#sessions)
- [Starting and stopping](#starting-and-stopping)
- [Decisions](#decisions)
- [Project structure](#project-structure)

## Layers

![architecture](./diagrams.drawio.svg)

- **Interface Layer:** The GraphQL resolvers and the REST route handlers. They pass the input of a request to a use case as a DTO and turn the result into a response. A factory does the latter, so there's only one place that decides what a user looks like in the API.
- **Business Logic:** The use cases and services. A use case is one thing that a client can do, such as logging in or getting a list of users. A service has operations that are needed in more than one place.
- **Data Access / Persistence Layer:** Kysely for PostgreSQL (`src/db`) and the Redis clients (`src/redis`).

A layer only calls the ones below it:

- Your Interface Layer shouldn't do any DB operations directly.
- A use case doesn't know whether GraphQL or REST called it. That's why `getUsersUseCase` works for both the `users` query and `GET /api/v1/users`.
- Use cases should never call another use case. There will be tight coupling if you do that. If you change a parameter or the behavior of one, the others have to adjust accordingly. Instead, create a service that both use cases can use.
- If you foresee that an operation will be reused, whether by the same or other modules, put it in a service.

If the nature of your app isn't CRUDy (for a lack of a better word), you probably need domain models and a good amount of layering + mappers. Here's a [good article on the topic](https://blog.ploeh.dk/2012/02/09/IsLayeringWorththeMapping/).

## What happens during a request

Take the query `{ users { id fullName } }` as an example:

1. The middlewares in `src/create-app.ts` run first. SuperTokens looks for a session, then `create-context.middleware.ts` sets `req.context` to the request, the response and the ID of the user. Without a session, the request still continues but `userId` is `null`.
2. Apollo Server adds a new set of DataLoaders to the context, checks the query against the schema and calls `usersResolver`.
3. The resolver calls `getUsersUseCase` with the arguments of the query and the context.
4. The use case checks that the user is logged in, validates the DTO, gets the users from the database and returns them.
5. The resolver turns every user into a GraphQL type with `userFactory.createGQLUser()`.
6. GraphQL calls `fullNameResolver` for every user because the query asks for `fullName`.

`GET /api/v1/users` works the same way. `getUsersHandler` calls the same use case and creates the response with `userFactory.toFullResponse()`.

## Modules

Every feature has its own folder in `src/modules`. It only has the folders that it needs:

| Folder      | What's in it                                                                               |
| ----------- | ------------------------------------------------------------------------------------------ |
| `constants` | Constants of the module, such as the values of an enum.                                    |
| `factories` | Functions that turn a database row into a GraphQL type or a REST response.                 |
| `graphql`   | The type definitions (`.graphql`), along with the `resolvers`, `dataloaders` and `pubsub`. |
| `helpers`   | Small functions, such as `checkAuthentication()` in the `auth` module.                     |
| `responses` | Zod schemas of the REST responses.                                                         |
| `routes`    | The router and its `handlers`.                                                             |
| `services`  | Operations that are needed in more than one place.                                         |
| `use-cases` | What a client can do. One file each.                                                       |

The `_` module is reserved. It has what the schema needs to work, such as the root types and the scalars, and some samples to try out.

The `pet` module is a small example of a feature. It shows how to use a [DataLoader](#dataloaders). If you don't need it, you can delete it together with its tests.

`src/graphql/schema.ts` finds the type definitions and resolvers of all modules by itself. These are the only things that you have to add somewhere:

- REST routers in `src/create-app.ts`
- DataLoaders in `src/graphql/init-loaders.ts`
- Enums and custom scalars of the GraphQL schema in `src/graphql/enums` and `src/graphql/scalars`

## GraphQL

### Schema

The schema comes first and the code follows. You define the types in `.graphql` files and every module adds its own queries, mutations and subscriptions with `extend type Query` and so on. When the app starts, `src/graphql/schema.ts` merges everything into one schema.

### Generated types

GraphQL Code Generator turns the schema into TypeScript types in `src/generated/graphql`. Their names start with `GQL_`, so you can tell `GQL_User`, which is what clients see, from `User`, which is a row in the database.

`pnpm start` updates the types whenever you change a `.graphql` file. To do it once, run `pnpm generate:gql-types`.

### Resolvers

Resolvers connect the schema to the use cases. Each one has its own file, and the `index.ts` of the folder puts them together.

The functions of a factory have the generated type as their return type. If you change the schema, TypeScript only complains about the factory and not about every resolver that uses it.

Fields with their own resolver, such as `fullName`, are `null` in the factory. GraphQL only calls the resolver if the query asks for the field.

### DataLoaders

If every item in a list needs something from another table, getting them one by one means one more query per item. A [DataLoader](https://github.com/graphql/dataloader) collects the IDs first and then gets everything with a single query. It also remembers what it already loaded, so every request gets its own DataLoaders. Resolvers can use them with `ctx.loaders`. For example, `owner.query.ts` gets the owner of a pet this way.

### Enums and scalars

An enum has two sides. Clients see the names in the schema, such as `ASC`, while the app uses its own values, such as `asc`. The enums that are exported from `src/graphql/enums` tell GraphQL which value belongs to which name.

The scalars in `src/graphql/scalars` do the same for values. For example, `DateTime` is a string for clients and a `Date` in the app.

### Subscriptions

Clients connect to the same `/graphql` path over WebSocket with [graphql-ws](https://the-guild.dev/graphql/ws). They can only use it for subscriptions, because queries and mutations need the context of an HTTP request. For example, to set the cookies when logging in.

Events go through Redis (`src/graphql/pubsub.ts`), so clients also receive the ones from other instances of the app. Modules have their own functions to publish an event, so that TypeScript can check the payload. See `src/modules/_/graphql/pubsub` for an example. Normally, you call them in your business logic.

The context of a subscription only has the `userId`. It comes from the `sessionHandle` that the client sends when it connects. See `src/graphql/index.ts`.

### Limits

A query can be up to 10 levels deep. See `validationRules` in `src/graphql/index.ts`, which are used for both HTTP and WebSocket. In production, clients can't use introspection to read the schema.

## Errors

Every error that you throw yourself extends `BaseError`. It has a code for the client and a status for REST:

| Class                  | Code                    | Status | When                                                 |
| ---------------------- | ----------------------- | ------ | ---------------------------------------------------- |
| `BadInputError`        | `BAD_INPUT`             | 422    | The input is invalid. Tells the client which fields. |
| `UnauthenticatedError` | `UNAUTHENTICATED`       | 401    | The user has to log in.                              |
| `UnauthorizedError`    | `UNAUTHORIZED`          | 403    | The user is logged in but not allowed to do this.    |
| `NotFoundError`        | `NOT_FOUND`             | 404    | It doesn't exist.                                    |
| `DatabaseError`        | `DATABASE_ERROR`        | 500    | PostgreSQL reported an error.                        |
| `InternalServerError`  | `INTERNAL_SERVER_ERROR` | 500    | Everything else.                                     |

Errors are only handled at the edges of the app, which are `formatError` in `src/graphql/index.ts` for GraphQL and `src/middlewares/error.middleware.ts` for REST. Both call `handleError()`, which does three things:

1. It turns errors from other libraries into a `BaseError`. The functions in `src/errors/error-handler` take care of the known ones and the rest becomes an `InternalServerError`.
2. It logs the ones with a status of 500 and above.
3. In production, it removes the stack trace and the details of database errors.

Every `BaseError` has an ID. Clients receive it as `$errorId` and it's also in the log, so if someone reports a server error, you can look it up.

Errors from GraphQL itself, such as a typo in a query, keep the code that Apollo Server gives them.

## Sessions

SuperTokens only takes care of the sessions. Registering, logging in and storing the passwords is up to the `auth` module. See [Session Management with Supertokens](../README.md#session-management-with-supertokens) for how to use them.

Use cases that need a user call `checkAuthentication()`. Nothing checks what a user is allowed to do yet. There are only tables for the roles. See the [important notes](../README.md#important-notes) for some options.

## Starting and stopping

`createApp()` in `src/create-app.ts` sets up the app without starting it. `src/app.ts` starts it on the configured port and the integration tests start it on a random one.

On `SIGTERM` or `SIGINT`, the app stops accepting requests, closes the WebSocket connections and gives open requests up to 10 seconds to finish. Then it disconnects from Redis and the database, and exits.

## Decisions

### No build step

Node runs the TypeScript files directly by [stripping the types](https://nodejs.org/api/typescript.html#type-stripping), so production runs the same files that you work on. There's no compiled code that could be outdated and the line numbers in a stack trace are always right.

The code isn't bundled into a single file either:

- That would mostly make the app start faster. It's worth it on serverless platforms, where an app starts again and again. This one starts once and keeps running.
- Bundlers only follow the `import` statements. The type definitions, resolvers and migrations are found by their path, so they'd be missing from the bundle. The same goes for every other [file that the app reads](conventions.md#files-that-the-app-reads).

If you want to run your app on a serverless platform, this is the first thing to reconsider.

### Imports with `#`

This is a [feature of Node](https://nodejs.org/api/packages.html#subpath-imports), and TypeScript and the editors know it too. Aliases such as `@/` only exist in `tsconfig.json`. Node can't run them, so another tool would have to replace them first, which is a build step.

### Only the database types are in git

You need a running database with all the migrations to generate `src/db/types.ts`, so it's in git. The GraphQL types only need the `.graphql` files, so everyone generates their own. They're also not in the production image because Node doesn't need any types to run the app.

## Project structure

| Name                                                  | Description                                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **src/config**/\*                                     | Any app level environment configs should go here.                                           |
| **src/db**/schema/index.ts                            | Zod Database schemas goes here.                                                             |
| **src/db**/types.ts                                   | Types generated from the database. Updated by `pnpm db:migrate`.                            |
| **src/db**/migrations/\*                              | Database migrations.                                                                        |
| **src/db**/migrate.ts                                 | Runs the database migrations. Used in both development and production.                      |
| **src/errors**/`<error-name>`.error.ts                | Custom Errors.                                                                              |
| **src/generated**/\*\*/\*.ts                          | Generated files.                                                                            |
| **src/graphql**/scalars/`<scalar-name>`.scalar.ts     | Custom Scalars and their resolvers.                                                         |
| **src/graphql**/enums/index.ts                        | GraphQL Enum resolvers and internal values.                                                 |
| **src/graphql**/index.ts                              | Apollo GraphQL setup.                                                                       |
| **src/graphql**/schema.ts                             | GraphQL Schema/Resolver builder script.                                                     |
| **src/graphql**/init-loaders.ts                       | Collect all dataloaders here.                                                               |
| **src/graphql**/pubsub.ts                             | Initialize pubsub engine here.                                                              |
| **src/middlewares**/`<middleware-name>`.middleware.ts | Node Express Middleware files.                                                              |
| **src/modules**/`<module-name>`/\*                    | Your feature modules.                                                                       |
| **src/modules**/\_/\*                                 | Reserved module. Contains root schema for graphql to work along with some sample resolvers. |
| **src/redis**/index.ts                                | Default Redis client is initialized here along with some helpers.                           |
| **src/shared**/                                       | Anything that's shared (generic) throughout the app should be placed here.                  |
| **src/supertokens**/\*                                | SuperTokens is initialized here along with its session recipe.                              |
| **src/utils**/`<utility-name>`.util.ts                | Utility files.                                                                              |
| **src/app.ts**                                        | Starts the app.                                                                             |
| **src/create-app.ts**                                 | Sets up the middlewares, routers and Apollo GraphQL.                                        |
| **tests/unit**/`<module-name>`/\*                     | Unit tests. See [Testing](../README.md#testing).                                            |
| **tests/integration**/`<module-name>`/\*              | Integration tests. See [Testing](../README.md#testing).                                     |
| docs/\*                                               | How this project works and the rules that the code follows.                                 |
| AGENTS.md                                             | The short version of the docs for coding agents.                                            |
| .dockerignore                                         | Folder and files ignored by Docker.                                                         |
| .husky/pre-commit                                     | Git hook that runs Lint-Staged before every commit.                                         |
| .gitattributes                                        | Makes git store and check out all text files with LF line endings.                          |
| .gitignore                                            | Folder and files that should be ignored by git.                                             |
| .lintstagedrc                                         | Lint-Staged config. Run commands against staged git files.                                  |
| .oxfmtrc.json                                         | Oxfmt config. An opinionated code formatter.                                                |
| .vscode/\*                                            | VS Code settings, recommended extensions and a launch config to debug the running app.      |
| .zed/settings.json                                    | Zed settings. Needs the [Oxc extension](https://zed.dev/extensions/oxc) to lint and format. |
| codegen.yml                                           | GraphQL Code Generator config file.                                                         |
| docker-compose.yml                                    | The services used in development and by the tests. e.g. PostgreSQL and Redis.               |
| Dockerfile                                            | `Production` Docker config file.                                                            |
| oxlint.config.ts                                      | Linter rules are defined here.                                                              |
| pnpm-workspace.yaml                                   | pnpm settings. e.g. which dependencies are allowed to run install scripts.                  |
| scripts/\*                                            | Commands used only during development. See `scripts` in `package.json`.                     |
| scripts/watch-graphql.ts                              | Regenerates the GraphQL types when a `.graphql` file changes. Part of `pnpm start`.         |
| tsconfig.json                                         | Contains typescript config for this project.                                                |
| vitest.config.ts                                      | Test runner config.                                                                         |
