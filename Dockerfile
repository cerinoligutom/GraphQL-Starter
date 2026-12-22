# https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md

FROM node:26-alpine AS base

ENV NODE_ENV=production

WORKDIR /usr/src/app

### Dependencies Stage ###

FROM base AS dependencies

# The exact version is dictated by the `packageManager` field in package.json. pnpm switches to it by itself.
RUN npm install -g pnpm@12

COPY .husky/install.mjs .husky/install.mjs
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

### Final Stage ###

FROM base AS app

EXPOSE 8080

# There's no build step. Node runs the TypeScript files directly.
COPY --from=dependencies /usr/src/app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

# https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md#non-root-user
USER node

CMD ["node", "src/app.ts"]
