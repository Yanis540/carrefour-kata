# syntax=docker/dockerfile:1
#
# Build context is `backend/` — the API is a standalone npm project, so the image needs
# nothing from the rest of the repository.

# ---------------------------------------------------------------- builder ---
FROM node:24-alpine AS builder
WORKDIR /app

# Manifests first: this layer stays cached until a dependency actually changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

# ---------------------------------------------------------------- runtime ---
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# `prisma` stays a runtime dependency on purpose: the container applies its own migrations
# at boot (see docker-entrypoint.sh), so it needs the CLI.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
# The generated client — regenerating it here would pull the CLI's build-time dependencies.
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x ./docker-entrypoint.sh && chown -R node:node /app
USER node

EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:4000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
