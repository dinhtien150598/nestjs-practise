# Multi-stage build for the NestJS 12 ESM monorepo (pnpm + rspack).
#
# Build one app:   docker build -f docker/Dockerfile --build-arg APP=api -t nestjs-practise:api .
# Run:             docker run -p 3000:3000 --env-file .env nestjs-practise:api
#
# Notes:
# - rspack externalizes node_modules (webpack-node-externals, importType:
#   module) — the runtime image therefore needs node_modules + dist.
# - The .proto assets are copied by `nest build` into dist (see nest-cli.json).

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.build.json nest-cli.json prisma.config.ts ./
COPY apps ./apps
COPY libs ./libs
COPY proto ./proto
RUN pnpm install --frozen-lockfile
# Prisma client must exist before the type-checking build.
RUN pnpm exec prisma generate
RUN pnpm build

FROM base AS runtime
ARG APP=api
ENV NODE_ENV=production
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
CMD ["node", "dist/apps/api/main.js"]
