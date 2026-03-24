# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy application code
COPY . .

# Build the React/Next.js application
RUN npm run build

# Runtime stage
FROM nginx:alpine

# Install curl for health checks
RUN apk add --no-cache curl

WORKDIR /usr/share/nginx/html

# Copy nginx configuration
COPY infrastructure/nginx/default.conf /etc/nginx/conf.d/default.conf

# Copy built application from builder
COPY --from=builder /app/dist ./
COPY --from=builder /app/build ./
COPY --from=builder /app/.next ./.next 2>/dev/null || true
COPY --from=builder /app/public ./public 2>/dev/null || true

# Create non-root user for nginx
RUN addgroup -g 1001 -S web && \
    adduser -S web -u 1001 && \
    chown -R web:web /usr/share/nginx/html && \
    chown -R web:web /var/cache/nginx && \
    chown -R web:web /var/log/nginx && \
    chown -R web:web /etc/nginx/conf.d

USER web

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:80/health || exit 1

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
