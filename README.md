# TypeScript Node Express + Apollo GraphQL Starter

A boilerplate for TypeScript + Node Express + Apollo GraphQL APIs.

## Table of Contents

- [Features](#features)
- [Setup](#setup)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
  - [Imports](#imports)
  - [Native TypeScript](#native-typescript)
- [Sample Environment File](#sample-environment-file)
- [Recommended Workflow](#recommended-workflow)
- [Database Migrations and Seeding](#database-migrations-and-seeding)
- [Session Management with Supertokens](#session-management-with-supertokens)
- [Testing](#testing)
- [Naming Convention](#naming-convention)
- [Deployment](#deployment)
- [Pro Tips](#pro-tips)
- [Contributing](#contributing)
- [Known Dependency Issues](#known-dependency-issues)
- [License](#license)

## Features

- ESM (ECMAScript Modules) support
- Runs TypeScript directly with Node. No build step and no transpilers. See [Native TypeScript](#native-typescript).
- Login with Email and Password
- Session Management (Access Token + Rotating Refresh Tokens) with [SuperTokens](https://supertokens.com/).
  - [SuperTokens](https://supertokens.com/) is only used for [Session Management](https://supertokens.com/docs/post-authentication/session-management/introduction) with this setup but it can do more than that. If you need a different kind of Authentication (e.g. Social Login, Passwordless), read more on the SuperTokens docs on how to setup one easily.
- Node Express REST endpoint examples
- Apollo GraphQL as middleware for Node Express
- Centralized error handling
  - See `src/errors/base.error.ts` and `src/errors/error-handler/index.ts`.
  - For GraphQL, see `formatError` in `src/graphql/index.ts`. It's used for both HTTP and WebSocket.
  - For REST, see `src/middlewares/error.middleware.ts`.
- Automatic type code generation for GraphQL resolvers with GraphQL Code Generator
- Facebook Dataloader for caching and batching
- Unit and integration tests with [Vitest](https://vitest.dev/). See [Testing](#testing).
- PostgreSQL Database
- pgAdmin for managing the PostgreSQL Database
- Redis for Caching and GraphQL Subscription
- RedisCommander for managing the Redis Database
- Pre-commit hook for linting and auto formatting files with Husky, Lint-Staged, Oxlint and Oxfmt
- Zod for schema validations
- GraphQL Subscription example. WebSocket connections only accept subscriptions, so send queries and mutations over HTTP.
- Docker Compose for the services used in development
- Multi-stage Docker build for production
- Kysely for query building and database migrations

### Important notes

- If your project has authorization needs and your frontend also uses JavaScript/TypeScript, I recommend using [CASL](https://casl.js.org/). If you want to spin your own but not sure how, here's a [good article](https://css-tricks.com/handling-user-permissions-in-javascript/) to get the ideas down. If you want a language-agnostic solution, there is [Permify](https://www.permify.co/).

## Setup

![architecture](./diagrams.drawio.svg)

If the nature of your app isn't CRUDy (for a lack of a better word), you probably need domain models and a good amount of layering + mappers. Here's a [good article on the topic](https://blog.ploeh.dk/2012/02/09/IsLayeringWorththeMapping/). Otherwise, proceed.

## Prerequisites

- macOS or Linux. Windows isn't supported, and neither is WSL.
- [Docker](https://www.docker.com/)
- [NodeJS](https://nodejs.org/) v26 (LTS)
- [pnpm](https://pnpm.io/)
- [supertokens-website](https://www.npmjs.com/package/supertokens-website) on your frontend app.
  - For the client-side session management.
  - Read more [here](https://supertokens.com/docs/post-authentication/session-management/security#cookie-consent) for more info about the specific cookies being used by `SuperTokens`.
  - If you don't use JS for your frontend app, you'll have to make the HTTP requests that `supertokens-website` heavy lifts yourself, such as [refreshing the session when it expires](https://app.swaggerhub.com/apis/supertokens/FDI).

## Getting Started

```bash
# Install the dependencies
pnpm install

# Start PostgreSQL, Redis, SuperTokens and the admin UIs in the background
docker compose up -d

# Create the tables and seed them. Only needed the first time.
pnpm db:migrate
pnpm db:seed

# Start the app
pnpm start
```

The app runs directly on your machine and restarts by itself when you change something in `src`. Press `Ctrl+C` to stop it. There's nothing to configure as the default environment variables already point to the services.

The services keep running in the background until you run `docker compose down`. Your data stays in `docker-volumes`.

### Port conflicts

`docker compose up -d` fails with `port is already allocated` if something else on your machine uses the same port, such as the Redis of another project. Fix this before you continue, otherwise the app and the migrations will use the other project's Redis or database.

Set another port in a `.env` file, along with the URL that the app connects to. For example:

```dotenv
REDIS_PORT=6380
REDIS_CONNECTION_URL=redis://localhost:6380
```

See the `ports` in `docker-compose.yml` for the names of the other variables. The port of the app itself is `PORT`.

---

Once everything is running, you should be able to access:

### GraphQL Endpoint

[http://localhost:8080/graphql](http://localhost:8080/graphql)

### pgAdmin endpoint

[http://localhost:8888/](http://localhost:8888/)

Login to the pgAdmin page using the credentials below:

| Field    | Value       |
| -------- | ----------- |
| email    | dev@app.com |
| password | password    |

If first time setting up:

- Right click on the `Servers` then create a new server.
- In the `General` tab, give this server connection a name.
- Switch over to the `Connection` tab.
- Fill in the fields below.

| Field             | Value    | Notes                                                                            |
| ----------------- | -------- | -------------------------------------------------------------------------------- |
| Host name/address | db       | Service name in `docker-compose.yml` file for our Database service is named `db` |
| Username          | postgres | Default username is `postgres`                                                   |
| Password          | password | As defined in the `docker-compose.yml` config                                    |

### Redis Commander endpoint

[http://localhost:8889](http://localhost:8889/)

### Node Express REST Health Check endpoint

[http://localhost:8080/api/v1/maintenance/health-check](http://localhost:8080/api/v1/maintenance/health-check)

## Project Structure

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
| **tests/unit**/`<module-name>`/\*                     | Unit tests. See [Testing](#testing).                                                        |
| **tests/integration**/`<module-name>`/\*              | Integration tests. See [Testing](#testing).                                                 |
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

**Note:** This project structure makes use of **barrel files**, those **index.ts** you see on most of the folders. Make sure not to forget to export your newly created files to their respective **barrel files (index.ts)** if applicable!

### Imports

Anything under `src` can be imported with the `#` prefix. Folders resolve to their barrel file while files need their extension.

```ts
import { db } from '#db'; // src/db/index.ts
import { BaseError } from '#errors/base.error.ts'; // src/errors/base.error.ts
import { loginHandler } from './handlers/login.handler.ts'; // Relative imports work too
```

This is a native Node feature called [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) so it works everywhere without any extra tooling. See the `imports` field in `package.json`.

### Native TypeScript

Node runs the `.ts` files directly by [stripping the types](https://nodejs.org/api/typescript.html#type-stripping), both in development and in production. `tsc` is only used for type checking. There are two things to keep in mind:

- Syntax that needs to be transpiled such as `enum`, `namespace` and constructor parameter properties can't be used. TypeScript will report an error if you do. For enums, use a `const` object instead. See `src/shared/constants/sort-direction.enum.ts` for an example.
- Types have to be imported with `import type`. Oxlint can fix this for you.

## Sample Environment File

The app reads the environment variables from a `.env` file in the root folder of the project, if there is one. These are the default values during development, so you only need to add the ones that you want to change:

```dotenv
# Make sure to set this to "production" in production environments
NODE_ENV=development

# If you want to change the app port
PORT=8080

# DB Connection URLs
POSTGRES_CONNECTION_URL=postgresql://postgres:password@localhost:5432/db
REDIS_CONNECTION_URL=redis://localhost:6379

# SuperTokens
SUPERTOKENS_CONNECTION_URL=http://localhost:3567
SUPERTOKENS_API_KEY=graphql-starter-supertokens-api-key
SUPERTOKENS_APP_NAME=GraphQL Starter
SUPERTOKENS_API_DOMAIN=http://localhost
SUPERTOKENS_WEBSITE_DOMAIN=http://localhost
```

In production, there are no default values except for `PORT`, so you have to set the others. See the files inside `src/config/*` that use `process.env`.

## Recommended Workflow

### Create a database migration

If your feature requires modifications to the database, create a migration:

```bash
pnpm db:create-migration create_pets_table
```

This creates a file in `src/db/migrations`. Write your changes in there. See the existing migrations for examples and the [Kysely docs](https://kysely.dev/docs/migrations) if you're unfamiliar with it. Then run it with:

```bash
pnpm db:migrate
```

This also generates the corresponding typescript types for your tables which are usable with Kysely right away for your database queries.

### (Optional) Update the seed script

If you want to seed data, update the seed file at `scripts/seed-db.ts` accordingly.

### Create/Update the corresponding Zod schema for your database model

Based on your database model changes, make sure to reflect your schema changes as well in the `src/db/schema/index.ts` file.

### Create a folder for your Feature Module

1. Create one under the `src/modules/<module_name>` directory.

### Create a Use Case (and/or Services)

1. Create a use case TS file under your module.
   - Should be under `src/modules/<module_name>/use-cases/<use_case_name>.use-case.ts`
2. Create a Zod schema for your DTO.
3. Infer the DTO type based on the Zod schema for your use case.
4. Check for auth requirements if applicable.
5. Validate DTO.
6. Write your business logic for the use case.
   - If some operations warrants creating a service, don't hesitate to create one.
7. Make sure to return an object-like data on your use case functions so that you can easily extend the results if needed.
   - Unless it's a write operation and is idempotent in nature, then you might not need to return anything.

**Important:**

- Your Interface Layer shouldn't do any DB Operations directly.
- Use cases should never call another use case. There will be tight coupling if you do that. In the case you decide to change a parameter or behavior on the child use case, the dependent use case would've to adjust accordingly. Instead, create a service that both use cases can use.
- If you foresee an operation that you think will be reused whether by the same or other modules, put it in a service and let this service be called by the module that wants to use it.

### GraphQL - Create the type definitions for your entity

1. Create a GraphQL file (`.graphql`) under a graphql folder of your module: `src/modules/<module_name>/graphql/`.
   - The folder structure convention is important. This particular path is being used by GraphQL Code Generator and `graphql-tools/load-files` to locate your type definitions.
1. Define your GraphQL SDL.
1. Think in graphs.
   - Your schema doesn't necessarily have to be a reflection of your database schema.

### GraphQL - Create a factory for your entity type

1. If not yet present, create a new folder named `factories` under `src/modules/<module_name>/`.
1. Create a factory file under that folder.
   - Recommended file name should be in the format: `<entity-name>.factory.ts`
1. Create the main factory function inside the file:

   - Recommended function name should be in the format: `createGQL<graphql-object-type-name>`
   - Make sure to specify the return type of this function to the equivalent GraphQL Object Type generated by GraphQL Code Generator.
   - Example:

     ```ts
     function createGQLUser(user: Selectable<User>): GQL_User {
       // ...
     }
     ```

### GraphQL - Create your resolvers

1. If not yet present, create a new folder named `resolvers` under `src/modules/<module_name>/graphql/`.
1. Create an `index.ts` file under the folder.
   - **Note:** This is important as `src/graphql/schema.ts` uses the `index` barrels (TS files) to load the resolvers.
1. Create the `query/mutation/subscription` resolver file under the folder.
1. Implement. Refer to the resolvers under `user` for examples.

**Tip:** Keep your resolvers thin by making the business logic layer (use cases) do the actual work and calling those in the resolvers.

If you have enums defined in your GraphQL Schema, most likely you have your own internal values which means you'll have to resolve these enums to match your internal values which, most of the time, are internal enums you use in the app. Simply define the enums under the `src/graphql/enums` directory and make sure to export it on the `index` barrel.

This is also true to scalars at `src/graphql/scalars`.

### REST - Define routes

1. If not yet present, create a new folder named `routes` under `src/modules/<module_name>/`.
1. Create an `index.ts` file inside that folder.
   - **Note:** This file will contain all your route definitions (router) for that module.
   - **Important:** Do not forget to import this router on `create-app.ts`.
1. Define the router. See existing index files for examples.

### REST - Define route handlers

1. If not yet present, create a new folder named `handlers` under `src/modules/<module_name>/routes/`.
1. Create a route handler file under that folder.
   - Recommended file name should be in the format: `<action-name>.handler.ts`. For example, `get-user.handler.ts`.
1. Implement. Refer to the route handlers under `user` for examples.
1. Add this route handler to your router.
   - Errors thrown by async handlers are automatically passed to the error middleware.

### Write tests

Test your use case through the REST endpoint or GraphQL query that uses it, with an integration test. Use unit tests for logic that doesn't need the database. See [Testing](#testing).

### Check your code

```bash
pnpm lint      # Add --fix to fix what can be fixed automatically
pnpm format    # Formats all files. Add --check to only check them.
pnpm tsc-check # Checks the types
```

CI runs the same checks. While you work, `pnpm start` also shows type errors and the pre-commit hook lints and formats the files that you commit.

**Note:** Linting and type checking need the generated GraphQL types. If you haven't run `pnpm start` yet, run `pnpm generate:gql-types` first.

## Database Migrations and Seeding

Migrations are handled by Kysely. Refer to the [docs](https://kysely.dev/docs/migrations) on how to work with this.

### To create a migration

```bash
pnpm db:create-migration <name_of_the_migration>
```

This creates an empty migration in `src/db/migrations`. There's no schema file to compare against, so you write the changes yourself.

### To run migrations

```bash
pnpm db:migrate
```

This will run the migrations that haven't been run yet and update the generated types in `src/db/types.ts`. If a migration fails, none of them are applied.

Some things to keep in mind:

- Editing a migration that has already been applied does nothing. While you're still working on it, run `pnpm db:reset` to start over. If others already ran it, create a new migration instead.
- Migrations run in alphabetical order of their file names and new ones have to come last. If a migration with a later timestamp got merged before yours, rename your file.
- If you see a "corrupted migrations" error after switching branches, your database has a migration that the current branch doesn't. Run `pnpm db:reset`.

**Important:** If you're not using the services from `docker-compose.yml`, you need to configure the connection strings of the database servers (e.g. Redis, PostgreSQL) via the environment variables.

### To seed the database

```bash
pnpm db:seed
```

**Important:** Make sure to write idempotent seed scripts!

To delete everything in the database, run all migrations again then seed it:

```bash
pnpm db:reset
```

## Session Management with Supertokens

This boilerplate makes use of [SuperTokens](https://supertokens.com/) to handle sessions (with cookies) because security is very hard. The folks from Supertokens know really well what they're doing and it'd be in your best interest to know how this topic should be handled properly. Here are some relevant resources:

- [Stop using JWT for sessions](https://web.archive.org/web/20260927025314/http://cryto.net/~joepie91/blog/2016/06/19/stop-using-jwt-for-sessions-part-2-why-your-solution-doesnt-work/)
- [The best way to securely manage user sessions](https://supertokens.com/blog/the-best-way-to-securely-manage-user-sessions)
- [Detecting session hijacking using rotating refresh tokens - OSW 2020](https://www.youtube.com/watch?v=6Vzit514kZY&list=PLE5w09cAseKTIFCImkqFbSeYMHPzW7M_f&index=18)

That said, see [SuperTokens docs for specifics](https://supertokens.com/docs/post-authentication/session-management/introduction).

### Unauthenticated requests

When trying this boilerplate and heading to the playground right away to test some GraphQL queries, you'll probably get an Unauthenticated Error. Something like the one below for example when querying `users`:

```json
{
  "errors": [
    {
      "message": "Unauthenticated. Please try logging in again.",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": ["users"],
      "extensions": {
        "code": "UNAUTHENTICATED",
        "data": {
          "$errorId": "801aecca-b19f-410c-9a7e-e9724b6f0e9f"
        }
      }
    }
  ],
  "data": null
}
```

This is because you're trying to request a resource that requires authentication (and in turn, you'll need a session). See this [issue](https://github.com/cerinoligutom/GraphQL-Starter/issues/27#issuecomment-1065886375) for implementation details of this boilerplate. Basically, the idea is you need the session cookies to be attached on your requests and this can be done after logging in successfully.

You can hit the `/api/v1/auth/login/superadmin` endpoint to login as superadmin and get a session cookie to make requests on the playground. Your access token might expire after some time so you'll need to refresh it. Under normal circumstances, the frontend SDK of Supertokens will handle this for you but since we're working purely on the backend side for this boilerplate, you'll have to clear the cookies manually and then hit the endpoint again.

If sessions with cookies is not an option for you, Supertokens also supports header-based sessions (basically token-based). See [this link](https://supertokens.com/docs/post-authentication/session-management/switch-between-cookies-and-header-authentication) for specifics. In the scenario that you're not using any of the Frontend SDK of Supertokens, then refer [here](https://supertokens.com/docs/quickstart?ui=custom#without-the-frontend-sdk).

**Note:** If you're not using the services from `docker-compose.yml` or prefer using Supertokens' Managed Service, make sure to configure the environment variables. See `src/config/supertokens.ts`.

## Testing

```bash
pnpm test             # Runs all tests
pnpm test login       # Runs the test files with "login" in their path
pnpm test:unit        # Works without Docker
pnpm test:integration
pnpm test:watch       # Reruns the affected tests when you change something
```

### Unit tests

These are in `tests/unit` with one folder per module. Name the file after the one it tests. For example, `tests/unit/user/user.factory.test.ts` tests `user.factory.ts` of the `user` module.

### Integration tests

These are in `tests/integration`, also with one folder per module. They start the app on a random port and send requests to it. There are two helpers:

- `startApp()` starts the app and returns functions to send REST and GraphQL requests, and to log in.
- `createUser()` adds a user directly to the database.

The tests have their own database, Redis and SuperTokens (the `test-*` services in `docker-compose.yml`), so your development data is safe. They're started automatically and keep running afterwards, which makes the next run faster. This stops them together with the development services:

```bash
docker compose --profile test down
```

Every test file starts with empty tables, and files run at the same time. Tests in the same file share the database, so create the data you need inside of each test and only check that data. Redis is shared by all files.

## Naming Convention

### For files and folders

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

## Deployment

### **SuperTokens Core**

Read more on the SuperTokens [docs based on your infrastructure](https://supertokens.com/docs/deployment/self-host-supertokens).

Make sure to configure the [database setup](https://supertokens.com/docs/deployment/self-host-supertokens#4-set-up-the-database).

**Important:** SuperTokens creates its tables in the `public` schema by default. If it shares a database with your app, set `POSTGRESQL_TABLE_SCHEMA` like in `docker-compose.yml` to keep them separate.

### **Database Migrations**

Run the migrations before you start the new version of your app. They're already included in the production image and need the same environment variables as the app:

```bash
docker run --rm --env-file <env_file> graphql-starter:latest node src/db/migrate.ts
```

If you're not using Docker, run `node src/db/migrate.ts` on your server instead.

You can run this on every deployment. If there's nothing to migrate, it does nothing. If a migration fails, none of them are applied and it exits with an error so you can stop the deployment.

### **Node App**

There are a few ways to go about this and can vary based on your setup.

### Docker Way

Simply build the image from your local machine (or let your CI tool do it) with the command below.

```bash
# The dot on the end is important.
docker build -f <docker_file> -t <image_name>[:<image_tag>] .

# Example:
docker build -f Dockerfile -t graphql-starter:latest .
```

Then push the image you just built from your local machine (or from your CI tool) to your docker image repository (e.g. Docker Hub, AWS ECR, GitHub Container Registry).

```bash
docker push <typically_a_url_to_your_docker_image_repository>
```

Let your host server pull this image and run it from there.

**Note:** Typically, the `tag` for the image you built should match the `url` to your docker image repository. Refer to your image repository provider for specific details.

**Extra:** If you want to test the image you just built with your local setup, add it to `docker-compose.yml`. It runs in production mode so it won't start without these environment variables:

```yaml
services:
  api:
    # Set it to the image you just built
    image: graphql-starter:latest
    ports:
      - '8080:8080'
    environment:
      POSTGRES_CONNECTION_URL: postgresql://postgres:password@db:5432/db
      REDIS_CONNECTION_URL: redis://redis:6379
      SUPERTOKENS_CONNECTION_URL: http://supertokens:3567
      SUPERTOKENS_API_KEY: graphql-starter-supertokens-api-key
      SUPERTOKENS_APP_NAME: GraphQL Starter
      SUPERTOKENS_API_DOMAIN: http://localhost
      SUPERTOKENS_WEBSITE_DOMAIN: http://localhost
```

### Without Docker

There's no build step so you only need to copy these to your server or cloud provider:

- `src`
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `.husky/install.mjs`

Then install the production dependencies and start the app with `NODE_ENV` set to `production`:

```bash
export NODE_ENV=production

pnpm install --prod --frozen-lockfile
pnpm start:prod
```

## Pro Tips

- When resolver types are generated by GraphQL Code Generator, the type of the 1st parameter of a **field resolver** is the parent type by default. This is not always true because at runtime, what the parent resolver returns is the actual type/object that will arrive in the field resolver 1st (parent) parameter. In cases like this, you'd need to type assert the parent. See `full-name.query.ts`.

  - Another example for this is let's say we have a `pets` table and a pet has an `ownerId` but in your GraphQL Schema, what you expose is `owner` and not `ownerId`. You won't have access to the `ownerId` in your resolver because GraphQL Code Generator generates what you defined in the schema. You'll have then to type assert in your resolver the type you know you returned.

- If you want to rename a field in your GraphQL Schema:

  - **DO NOT** rename first on the GraphQL schema file (`*.graphql`).
    - Because if you do, the files that references the to-be-renamed field will break and TypeScript will fail to compile.
    - GraphQL Code Generator only generates what's defined in the schema and overwrites the generated file so the old name that was previously being referenced is now missing.
  - What you **SHOULD DO** instead is:
    - Rename first the field in the generated graphql type definition file by GraphQL Code Generator at `src/generated/graphql/index.ts` then apply the new name in the GraphQL schema file.
      - Saves your time and sanity.

- When trying to auto import a GraphQL resolver to its respective index barrel (`index.ts` file), you might notice you're not getting code completion when typing the resolver name in the `export default` object. This is normal because your IDE thinks you're typing the key/property name (remember key-value pair).

- Generated custom scalars by GraphQL Code Generator are given a type of `unknown`, so TypeScript won't let you do much with their values. If you can help it, give it a type/interface then map it to GraphQL Code Generator. You can [read more here](https://the-guild.dev/graphql/codegen/plugins/typescript/typescript#scalars). But basically:

  1. You define the type/interface in the corresponding scalar file and export it.
  2. Then map it to GraphQL Code Generator by adding it to the `scalars` config in `codegen.yml` such that it points to its corresponding scalar file.
     - Format is: `<Scalar_Name_in_GQL_Schema>: '<path_to_custom_type>#<name_of_type>'`
     - Example: `JSON: '\#graphql/scalars/JSON.scalar.ts#JSONValue'`. The first `#` is part of the path so it needs to be escaped.

- If you want to boost your knowledge about GraphQL, I highly recommend reading the e-book: [Production Ready GraphQL](https://book.productionreadygraphql.com/) by Marc-Andre Giroux.

- If you have a use case for File Uploads, I recommend reading [Apollo's blog post](https://www.apollographql.com/blog/backend/file-uploads/file-upload-best-practices/) for options. There used to be a simple example in this boilerplate but has been removed. See [Issue #42](https://github.com/cerinoligutom/GraphQL-Starter/issues/42) and the associated pull request to see relevant code.

## Contributing

If something is unclear, confusing, or needs to be refactored, please let me know. Pull requests are always welcome but do consider the opinionated nature of this project. Please open an issue before submitting a pull request.

## Known dependency issues

It might not look good to list it here but I think it's important for you to be aware of the issues currently being worked on (and hopefully get a fix from their respective authors/maintainers soon) as you'd still end up with these issues if you were to implement these yourself and use the same dependencies.

- **ioredis v6** - `graphql-redis-subscriptions` only lists v5 as supported. See the `overrides` in `pnpm-workspace.yaml`.
- **oxlint-tsgolint v7.1** - Its x64 build for Linux [doesn't run on Alpine](https://github.com/oxc-project/tsgolint/issues/1625) and [crashes on older CPUs](https://github.com/oxc-project/tsgolint/issues/1627).
- **TypeScript v7** - `kysely-codegen` [doesn't support it yet](https://github.com/RobinBlomberg/kysely-codegen/issues/327). This only matters if you use its `overrides` or `typeMapping` options, because the generated types will then miss imports. To fix that, let it use v6 in `pnpm-workspace.yaml`:

  ```yaml
  packageExtensions:
    kysely-codegen:
      dependencies:
        typescript: ^6.0.3
  ```

## License

MIT License

Copyright (c) 2019-Present Cerino O. Ligutom III

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
