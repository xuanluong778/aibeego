ARG SOURCE_IMAGE=aibeego9999-build:20261203-92e05e9
FROM aibeego-qa-deps:local AS build
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile --prefer-offline
RUN pnpm exec prisma generate --schema=packages/database/prisma/schema.prisma
RUN pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/database build
RUN pnpm --filter @marketingspa/api build
RUN pnpm test:work-management-rbac && pnpm test:work-management-collab

FROM build AS api-package
RUN pnpm deploy --filter @marketingspa/api --prod /prod/api
RUN set -eu; src="$(find /app/node_modules/.pnpm -path '*/node_modules/.prisma/client/index.js' | head -1)"; dest="$(find /prod/api/node_modules/.pnpm -type d -path '*/node_modules/.prisma/client' | head -1)"; test -n "$src"; test -n "$dest"; rm -rf "$dest"; cp -a "$(dirname "$src")" "$dest"
RUN rm -rf /prod/api/src /prod/api/test

FROM node:20-alpine AS api
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000
COPY --from=api-package /prod/api/ ./
COPY --from=build /app/packages/database/prisma ./prisma
COPY --from=build /app/apps/web/public/chatbot ./public/chatbot
EXPOSE 4000
CMD ["node", "dist/main.js"]

# The worker source currently has pre-existing compile errors. Preserve the
# exact compiled worker artifact used by the running local application.
FROM aibeego9999-worker-base:20261203-92e05e9 AS worker
LABEL org.opencontainers.image.description="Working local worker runtime snapshot"

FROM ${SOURCE_IMAGE} AS web-build
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 DOCKER_BUILD=true LP_RELEASE_BUILD=1 SKIP_PM2_WEB_RELOAD=1
ENV NODE_OPTIONS=--max-old-space-size=4096
ENV NEXT_PUBLIC_APP_URL=http://160.22.122.33:9999 NEXT_PUBLIC_API_URL=http://160.22.122.33:9999 NEXT_PUBLIC_WS_URL=ws://160.22.122.33:9999
ENV API_INTERNAL_URL=http://api:4000
RUN pnpm --filter @marketingspa/web build

FROM node:20-alpine AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public
USER nextjs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]

FROM node:20-alpine AS migration
RUN apk add --no-cache openssl libc6-compat && npm install --prefix /tools prisma@6.19.3 --omit=dev
WORKDIR /app
COPY --from=build /app/packages/database/prisma ./prisma
ENV NODE_ENV=production
CMD ["node", "/tools/node_modules/prisma/build/index.js", "migrate", "deploy", "--schema=prisma/schema.prisma"]
