FROM aibeego9999-build:20261203-92e05e9 AS build
WORKDIR /app
ENV NODE_ENV=development CI=true SKIP_PM2_WEB_RELOAD=1 NEXT_TELEMETRY_DISABLED=1
RUN node -e "const fs=require('fs');for(const p of ['apps/api/src','apps/web/src','apps/worker/src','packages/shared/src','packages/database/src','apps/web/public'])fs.rmSync('/app/'+p,{recursive:true,force:true})"
COPY . .
RUN apk add --no-cache ripgrep
RUN pnpm install --frozen-lockfile --prefer-offline
RUN node -e "const fs=require('fs');for(const p of ['apps/api/dist','apps/web/.next','packages/shared/dist','packages/database/dist'])fs.rmSync(p,{recursive:true,force:true})"
RUN find apps/api packages/shared packages/database -name '*.tsbuildinfo' -delete
RUN pnpm exec prisma generate --schema=packages/database/prisma/schema.prisma
RUN pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/database build && pnpm --filter @marketingspa/api build
RUN node scripts/test-security-priority-1-4.cjs && node scripts/test-security-priority-5-9.cjs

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
COPY --from=build /app/security-release.json ./security-release.json
EXPOSE 4000
CMD ["node", "dist/main.js"]

FROM build AS web-build
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NODE_ENV=production DOCKER_BUILD=true LP_RELEASE_BUILD=1 SKIP_PM2_WEB_RELOAD=1 NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_APP_URL=https://aibeego.com NEXT_PUBLIC_API_URL=https://aibeego.com NEXT_PUBLIC_WS_URL=wss://aibeego.com API_INTERNAL_URL=http://api:4000
ENV NODE_OPTIONS=--max-old-space-size=4096
RUN pnpm --filter @marketingspa/web build

FROM node:20-alpine AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public
COPY --from=build /app/security-release.json ./security-release.json
USER nextjs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
