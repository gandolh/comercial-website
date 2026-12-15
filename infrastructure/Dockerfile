FROM node:26.15.0-alpine AS deps
WORKDIR /app
COPY backend/package.json backend/package-lock.json backend/tsconfig.base.json ./
COPY backend/app/package.json ./app/
RUN npm ci

FROM deps AS builder
COPY backend/app ./app
RUN npm run build

FROM node:26.15.0-alpine AS proddeps
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
COPY backend/app/package.json ./app/
RUN npm ci --omit=dev
# Drop better-sqlite3's source and the prebuilds for operating systems this
# image can never be (its glibc ones too; both musl bindings stay, so an arm64
# build still works). A BLACKLIST of foreign platforms on purpose: argon2
# ships its prebuilds as files under linux-x64/, and a whitelist of names
# would delete the musl one too.
RUN cd node_modules \
 && rm -rf better-sqlite3/deps better-sqlite3/src \
 && rm -rf better-sqlite3/prebuilds/darwin-* better-sqlite3/prebuilds/win32-* better-sqlite3/prebuilds/linux-* \
 && rm -rf argon2/prebuilds/darwin-* argon2/prebuilds/win32-* argon2/prebuilds/freebsd-*

FROM node:26.15.0-alpine AS prod
LABEL org.opencontainers.image.title="piataro" \
      org.opencontainers.image.description="Mercatus API: a demo marketplace for digital files"
WORKDIR /app
COPY --from=proddeps /app/node_modules ./node_modules
COPY backend/package.json ./
COPY backend/app/package.json ./app/
COPY --from=builder /app/app/dist ./app/dist
COPY backend/app/vendor ./app/vendor
COPY backend/migrations ./migrations
COPY backend/seed/samples ./seed/samples
RUN find ./app/dist \( -name '*.test.*' -o -name 'test-app.*' -o -name 'seed-dev*' \) -delete
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8807 \
    LOG_LEVEL=info \
    DATABASE_PATH=/data/mercatus.db \
    UPLOADS_DIR=/data/uploads \
    ASSETS_DIR=/data/assets
VOLUME /data
EXPOSE 8807
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["node", "app/dist/server.js"]
