# syntax=docker/dockerfile:1

# ---------- Build stage ----------
FROM oven/bun:1.4.4 AS build
WORKDIR /app

COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

COPY . .
RUN bun run test
# Build a standalone Node.js server (Nitro node-server preset) into .output/
ENV NITRO_PRESET=node-server
RUN bun run build && test -f .output/server/index.mjs

# ---------- Runtime stage ----------
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

COPY --from=build /app/.output ./.output

EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
