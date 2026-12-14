# ============================
# DEPENDENCIES
# ============================
FROM node:22-alpine AS deps

RUN apk add --no-cache libc6-compat

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# ============================
# BUILD
# ============================
FROM node:22-alpine AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_TOKEN_KEY
ARG NEXT_PUBLIC_AUTH_ENDPOINT
ARG NEXT_PUBLIC_ANALYTICS_ID
ARG NEXT_PUBLIC_ANALYTICS_URL
ARG NEXT_PUBLIC_MAX_UPLOAD_SIZE

ENV NEXT_PUBLIC_TOKEN_KEY=${NEXT_PUBLIC_TOKEN_KEY}
ENV NEXT_PUBLIC_AUTH_ENDPOINT=${NEXT_PUBLIC_AUTH_ENDPOINT}
ENV NEXT_PUBLIC_ANALYTICS_ID=${NEXT_PUBLIC_ANALYTICS_ID}
ENV NEXT_PUBLIC_ANALYTICS_URL=${NEXT_PUBLIC_ANALYTICS_URL}
ENV NEXT_PUBLIC_MAX_UPLOAD_SIZE=${NEXT_PUBLIC_MAX_UPLOAD_SIZE}

# Show the actual Next.js build output if compilation fails.
RUN npm run build

# Ensure standalone output exists for the runtime stage.
RUN test -f .next/standalone/server.js

# ============================
# PRODUCTION RUNTIME
# ============================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
