# Marra — bitta image: server (api/worker) + statik Mini App va admin (nginx).
# Build:  docker build -f infra/Dockerfile -t marra .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
# npm yuklamalari keshi deploylar orasida saqlanadi (BuildKit cache mount): lockfile o'zgarsa ham paketlar qayta yuklanmaydi
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --prefer-offline --no-audit --no-fund
COPY . .
RUN npm run build -w @marra/server && npm run build -w @marra/web && npm run build -w @marra/admin

FROM node:22-alpine AS server
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --workspace @marra/server --include-workspace-root=false --prefer-offline --no-audit --no-fund && npm i --no-save --prefer-offline --no-audit --no-fund prisma@6.19.3
COPY --from=build /app/apps/server/dist apps/server/dist
COPY --from=build /app/apps/server/prisma apps/server/prisma
COPY --from=build /app/packages/shared packages/shared
RUN cd apps/server && npx prisma generate
WORKDIR /app/apps/server
USER node
# SERVICE = api | worker
CMD ["sh", "-c", "node dist/${SERVICE:-api}.js"]

FROM nginx:1.27-alpine AS web
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY --from=build /app/apps/admin/dist /usr/share/nginx/html/admin
COPY infra/nginx.conf /etc/nginx/templates/default.conf.template
# DOMAIN/DOMAINS/OLD_DOMAINS → server_name va eski domen yo'naltirishlari (har ishga tushishda, nginx'dan oldin)
COPY infra/nginx-domains.sh /docker-entrypoint.d/40-marra-domains.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-marra-domains.sh && chmod 755 /docker-entrypoint.d/40-marra-domains.sh
