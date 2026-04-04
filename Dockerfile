# =============================================
# CertiPrep Dockerfile - Production Build
# Exposes on port 3000 with Nginx reverse proxy
# =============================================

# 1️⃣ Base Image
FROM node:18-alpine AS base
WORKDIR /app

# 2️⃣ Dependencies Stage
FROM base AS deps
RUN apk add --no-cache openssl libc6-compat

# Copy package files
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# 3️⃣ Build Stage
FROM base AS builder
RUN apk add --no-cache openssl libc6-compat

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build Next.js in standalone mode
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 4️⃣ Production Runner Stage
FROM nginx:alpine AS runner
WORKDIR /app

# Install Node.js runtime
RUN apk add --no-cache nodejs npm openssl

# Copy Next.js standalone build
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Copy public folder (ads.txt, robots.txt, favicon, etc.)
COPY --from=builder /app/public ./public

# Copy Prisma schema for runtime
COPY --from=builder /app/prisma ./prisma

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Create startup script that runs both Node.js and Nginx
RUN cat > /start.sh << 'EOF'
#!/bin/sh
echo "Starting CertiPrep..."
echo "Public files:"
ls -la /app/public/
echo ""
echo "Starting Node.js server on port 3001..."
cd /app && PORT=3001 node server.js &
sleep 2
echo "Starting Nginx on port 3000..."
nginx -g "daemon off;"
EOF

RUN chmod +x /start.sh

# Environment variables
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

# Expose port 3000 (Nginx)
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Start both services
CMD ["/start.sh"]
