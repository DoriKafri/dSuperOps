# Deployment Guide - dSuperOps GraphQL API

## Pre-Deployment Checklist

- [ ] Set up PostgreSQL database
- [ ] Run Prisma migrations
- [ ] Generate Prisma client
- [ ] Configure environment variables
- [ ] Build TypeScript (`npm run build`)
- [ ] Run tests (`npm test`)
- [ ] Review security settings
- [ ] Set up monitoring/logging
- [ ] Configure CI/CD pipeline

## Environment Configuration

### Development (.env)

```env
PORT=4000
NODE_ENV=development
JWT_SECRET=dev-secret-key-for-testing
JWT_REFRESH_SECRET=dev-refresh-secret-key
DATABASE_URL=postgresql://user:password@localhost:5432/dSuperOps_dev
INTROSPECTION_ENABLED=true
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
LOG_LEVEL=debug
```

### Production (.env.production)

```env
PORT=4000
NODE_ENV=production
JWT_SECRET=[Generate with: openssl rand -base64 32]
JWT_REFRESH_SECRET=[Generate with: openssl rand -base64 32]
DATABASE_URL=postgresql://produser:prodpassword@prod-db-host:5432/dSuperOps
INTROSPECTION_ENABLED=false
CORS_ORIGIN=https://app.dsuperops.com
LOG_LEVEL=error
```

## Build for Production

```bash
# Install dependencies
npm install --production

# Build TypeScript
npm run build

# Verify build
ls -la dist/

# Test the build
npm start
```

## Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Production image
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

CMD ["npm", "start"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: dsuperops
      POSTGRES_PASSWORD: secure_password
      POSTGRES_DB: dSuperOps
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dsuperops"]
      interval: 10s
      timeout: 5s
      retries: 5

  api:
    build: .
    ports:
      - "4000:4000"
    environment:
      DATABASE_URL: postgresql://dsuperops:secure_password@db:5432/dSuperOps
      NODE_ENV: production
      JWT_SECRET: ${JWT_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

volumes:
  postgres_data:
```

Build and run:

```bash
docker-compose build
docker-compose up -d
```

## Kubernetes Deployment

### deployment.yaml

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: dsuperops-api
  labels:
    app: dsuperops-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: dsuperops-api
  template:
    metadata:
      labels:
        app: dsuperops-api
    spec:
      containers:
      - name: api
        image: dsuperops/api:latest
        ports:
        - containerPort: 4000
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "4000"
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: jwt-secret
        - name: JWT_REFRESH_SECRET
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: jwt-refresh-secret
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: database-url
        livenessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: dsuperops-api-service
spec:
  selector:
    app: dsuperops-api
  ports:
  - protocol: TCP
    port: 4000
    targetPort: 4000
  type: LoadBalancer
---
apiVersion: v1
kind: Secret
metadata:
  name: api-secrets
type: Opaque
stringData:
  jwt-secret: "your-secret-key-here"
  jwt-refresh-secret: "your-refresh-secret-here"
  database-url: "postgresql://user:password@postgres-service:5432/dSuperOps"
```

Deploy:

```bash
kubectl apply -f deployment.yaml
```

## AWS Deployment (ECS)

### task-definition.json

```json
{
  "family": "dsuperops-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "api",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/dsuperops-api:latest",
      "portMappings": [
        {
          "containerPort": 4000,
          "hostPort": 4000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "PORT",
          "value": "4000"
        }
      ],
      "secrets": [
        {
          "name": "JWT_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789:secret:dsuperops/jwt-secret"
        },
        {
          "name": "JWT_REFRESH_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789:secret:dsuperops/jwt-refresh-secret"
        },
        {
          "name": "DATABASE_URL",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789:secret:dsuperops/database-url"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/dsuperops-api",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

## Heroku Deployment

```bash
# Login to Heroku
heroku login

# Create app
heroku create dsuperops-api

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=$(openssl rand -base64 32)
heroku config:set JWT_REFRESH_SECRET=$(openssl rand -base64 32)

# Provision PostgreSQL
heroku addons:create heroku-postgresql:standard-0

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

## Monitoring & Logging

### Application Monitoring

Add to `src/index.ts`:

```typescript
// Prometheus metrics (optional)
import client from 'prom-client';

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});
```

### Error Tracking (Sentry)

```bash
npm install @sentry/node @sentry/tracing
```

```typescript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: NODE_ENV,
  tracesSampleRate: NODE_ENV === 'production' ? 0.1 : 1.0,
});

app.use(Sentry.Handlers.requestHandler());
```

## Security Checklist

- [ ] JWT secrets rotated and stored securely
- [ ] CORS origins configured correctly
- [ ] HTTPS enforced in production
- [ ] Database credentials stored in secrets manager
- [ ] Rate limiting implemented
- [ ] SQL injection prevention verified
- [ ] Authentication required on all mutations
- [ ] Authorization checks on sensitive operations
- [ ] Input validation on all resolvers
- [ ] Introspection disabled in production
- [ ] Security headers configured
- [ ] Database backups configured
- [ ] API key rotation policy defined

## Database Backup

### PostgreSQL Backup

```bash
# Full backup
pg_dump -U user -h localhost dSuperOps > backup.sql

# Compressed backup
pg_dump -U user -h localhost dSuperOps | gzip > backup.sql.gz

# Restore
psql -U user -h localhost dSuperOps < backup.sql
```

### AWS RDS Backup

```bash
# Enable automated backups
aws rds modify-db-instance \
  --db-instance-identifier dsuperops-db \
  --backup-retention-period 30 \
  --apply-immediately

# Create manual snapshot
aws rds create-db-snapshot \
  --db-instance-identifier dsuperops-db \
  --db-snapshot-identifier dsuperops-backup-2026-03-24
```

## Performance Optimization

1. **Database**
   - Add indexes on frequently queried fields
   - Enable query caching
   - Monitor slow queries

2. **API**
   - Enable response caching for queries
   - Implement query complexity analysis
   - Set rate limits by user/IP

3. **Infrastructure**
   - Use CDN for static assets
   - Enable gzip compression
   - Configure connection pooling

## Rollback Plan

If deployment fails:

```bash
# Docker
docker-compose down
docker-compose up -d  # Previous version

# Kubernetes
kubectl rollout undo deployment/dsuperops-api

# ECS
aws ecs update-service --cluster dsuperops --service dsuperops-api --force-new-deployment
```

## Post-Deployment

1. Run smoke tests
2. Monitor error rates
3. Check response times
4. Verify database connectivity
5. Test subscriptions
6. Validate authentication
7. Check CORS configuration
8. Monitor server resources

## Scaling Considerations

- Deploy multiple API instances behind load balancer
- Use Redis for PubSub in production (not in-memory)
- Configure database connection pooling
- Implement caching layer (Redis)
- Monitor database performance
- Use CDN for static content

## Support & Troubleshooting

### Common Issues

**Database Connection Error**
```bash
# Check DATABASE_URL format
postgresql://user:password@host:5432/database

# Verify connection
psql $DATABASE_URL -c "SELECT 1"
```

**JWT Token Errors**
- Verify JWT_SECRET is set
- Check token expiration
- Validate Authorization header format

**WebSocket Connection Issues**
- Check firewall rules
- Verify CORS configuration
- Test with ws CLI: `npm install -g ws && wsc ws://localhost:4000/graphql`
