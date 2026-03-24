# Multi-stage build for dSuperOps Agent

# Stage 1: Builder
FROM golang:1.22-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git ca-certificates tzdata

WORKDIR /build

# Copy go mod files
COPY go.mod go.sum ./

# Download dependencies
RUN go mod download

# Copy source code
COPY . .

# Build the agent
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o agent .

# Stage 2: Runtime
FROM alpine:latest

# Install runtime dependencies
RUN apk add --no-cache ca-certificates tzdata bash python3 curl

# Create app directory
WORKDIR /app

# Copy binary from builder
COPY --from=builder /build/agent .

# Create queue directory
RUN mkdir -p /app/queue

# Create non-root user
RUN addgroup -g 1000 dsuperops && \
    adduser -D -u 1000 -G dsuperops dsuperops && \
    chown -R dsuperops:dsuperops /app

USER dsuperops

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

# Run the agent
ENTRYPOINT ["./agent"]
CMD ["--config", "/etc/dsuperops/agent-config.json"]
