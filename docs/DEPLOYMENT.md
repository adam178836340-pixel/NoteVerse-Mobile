# NoteVerse Deployment Guide

Complete guide for deploying NoteVerse backend API to production.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Docker Deployment](#docker-deployment)
4. [Manual Deployment](#manual-deployment)
5. [Database Migration](#database-migration)
6. [Health Checks](#health-checks)
7. [Monitoring](#monitoring)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- Node.js 20+ (for manual deployment)
- Docker & Docker Compose (for containerized deployment)
- PostgreSQL 16+ (for production database)

### Required Tools
```bash
# Install Node.js (if not using Docker)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Install Docker (macOS)
brew install docker docker-compose

# Install Docker (Ubuntu)
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
```

---

## Environment Configuration

### 1. Development Environment (SQLite)

Create `.env` file:

```bash
# Database Configuration
DATABASE_PROVIDER="sqlite"
DATABASE_URL="file:./dev.db"

# JWT Secret
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN="http://localhost:5173"
```

### 2. Production Environment (PostgreSQL)

Create `.env.production` file:

```bash
# Database Configuration
DATABASE_PROVIDER="postgresql"
DATABASE_URL="postgresql://username:password@host:5432/noteverse?schema=public"

# JWT Secret (MUST CHANGE!)
JWT_SECRET="<generate-strong-random-secret>"
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3001
NODE_ENV=production

# CORS Configuration
CORS_ORIGIN="https://your-frontend-domain.com"
```

### Generate Secure JWT Secret

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Using OpenSSL
openssl rand -hex 64
```

---

## Docker Deployment

### Quick Start with Docker Compose

**1. Start all services (API + PostgreSQL)**

```bash
cd server
docker-compose up -d
```

This will:
- Start PostgreSQL database on port 5432
- Start NoteVerse API on port 3001
- Run database migrations automatically
- Set up health checks

**2. View logs**

```bash
# All services
docker-compose logs -f

# API only
docker-compose logs -f app

# PostgreSQL only
docker-compose logs -f postgres
```

**3. Stop services**

```bash
docker-compose down

# Remove volumes (WARNING: deletes all data)
docker-compose down -v
```

### Custom Docker Compose Configuration

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  app:
    build:
      context: .
      dockerfile: Dockerfile
    restart: always
    depends_on:
      - postgres
    environment:
      DATABASE_PROVIDER: postgresql
      DATABASE_URL: ${DATABASE_URL}
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
      CORS_ORIGIN: ${CORS_ORIGIN}
    ports:
      - "3001:3001"

volumes:
  postgres_data:
```

Run with:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

---

## Manual Deployment

### 1. Install Dependencies

```bash
cd server
npm ci --only=production
```

### 2. Build TypeScript

```bash
npm run build
```

This compiles TypeScript to `dist/` directory.

### 3. Run Database Migrations

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate deploy
```

### 4. Start Server

```bash
# Production mode
NODE_ENV=production node dist/index.js

# With PM2 (recommended)
npm install -g pm2
pm2 start dist/index.js --name noteverse-api
pm2 save
pm2 startup
```

---

## Database Migration

### Development Database (SQLite → PostgreSQL)

**1. Export data from SQLite**

```bash
# Install sqlite3 CLI
npm install -g sqlite3

# Export to SQL
sqlite3 dev.db .dump > backup.sql
```

**2. Update environment**

```bash
# Change .env
DATABASE_PROVIDER="postgresql"
DATABASE_URL="postgresql://user:password@localhost:5432/noteverse"
```

**3. Run migrations**

```bash
npx prisma migrate deploy
```

### Production Migration Strategy

**Zero-downtime migration:**

1. Set up new PostgreSQL database
2. Run migrations on new database
3. Sync data from old database
4. Switch DATABASE_URL atomically
5. Restart API servers

```bash
# Step 1: Deploy new schema
DATABASE_URL="postgresql://..." npx prisma migrate deploy

# Step 2: Copy data (use pg_dump/pg_restore)
# Step 3: Switch environment variable
# Step 4: Rolling restart
```

---

## Health Checks

### Endpoint: `GET /health`

**Healthy Response (200 OK):**
```json
{
  "status": "ok",
  "message": "NoteVerse API is running",
  "timestamp": "2026-02-06T12:00:00.000Z",
  "database": "connected",
  "environment": "production",
  "version": "1.0.0"
}
```

**Unhealthy Response (503 Service Unavailable):**
```json
{
  "status": "error",
  "message": "Database connection failed",
  "timestamp": "2026-02-06T12:00:00.000Z",
  "database": "disconnected",
  "environment": "production"
}
```

### Health Check Scripts

```bash
#!/bin/bash
# healthcheck.sh

RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/health)

if [ $RESPONSE -eq 200 ]; then
  echo "✅ Service is healthy"
  exit 0
else
  echo "❌ Service is unhealthy (HTTP $RESPONSE)"
  exit 1
fi
```

---

## Monitoring

### Application Logs

**Morgan logging formats:**

- **Development**: `morgan('dev')` - colorful, concise
- **Production**: `morgan('combined')` - Apache combined log format

**Log locations:**

```bash
# Docker logs
docker-compose logs -f app

# PM2 logs
pm2 logs noteverse-api

# systemd logs
journalctl -u noteverse-api -f
```

### Metrics to Monitor

1. **HTTP Metrics**
   - Request rate (req/sec)
   - Response time (avg, p95, p99)
   - Error rate (4xx, 5xx)

2. **Database Metrics**
   - Connection pool usage
   - Query performance
   - Active connections

3. **System Metrics**
   - CPU usage
   - Memory usage
   - Disk I/O

### Recommended Tools

- **Application Monitoring**: New Relic, Datadog, Sentry
- **Log Aggregation**: ELK Stack, Loki, CloudWatch
- **Uptime Monitoring**: UptimeRobot, Pingdom, StatusCake

---

## Cloud Deployment Options

### 1. Railway.app

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Deploy
railway up
```

**Environment Variables:**
- Set DATABASE_URL to Railway PostgreSQL
- Set JWT_SECRET
- Set CORS_ORIGIN

### 2. Fly.io

```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Login
fly auth login

# Launch app
fly launch

# Deploy
fly deploy
```

Create `fly.toml`:
```toml
app = "noteverse-api"

[build]
  dockerfile = "Dockerfile"

[[services]]
  http_checks = []
  internal_port = 3001
  protocol = "tcp"

  [[services.ports]]
    force_https = true
    handlers = ["http"]
    port = 80

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443

  [[services.tcp_checks]]
    grace_period = "1s"
    interval = "15s"
    restart_limit = 0
    timeout = "2s"
```

### 3. Render.com

1. Connect GitHub repository
2. Create **Web Service**
3. Build Command: `npm install && npm run build && npx prisma generate`
4. Start Command: `npx prisma migrate deploy && node dist/index.js`
5. Add PostgreSQL database
6. Set environment variables

### 4. DigitalOcean App Platform

```yaml
# app.yaml
name: noteverse-api
services:
  - name: api
    github:
      repo: your-username/noteverse
      branch: main
      deploy_on_push: true
    build_command: npm install && npm run build
    run_command: npx prisma migrate deploy && node dist/index.js
    environment_slug: node-js
    envs:
      - key: DATABASE_URL
        scope: RUN_AND_BUILD_TIME
        value: ${noteverse-db.DATABASE_URL}
      - key: JWT_SECRET
        scope: RUN_TIME
        type: SECRET

databases:
  - name: noteverse-db
    engine: PG
    version: "16"
```

---

## Troubleshooting

### Common Issues

**1. Database connection failed**

```bash
# Check DATABASE_URL format
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check PostgreSQL is running
docker-compose ps postgres
```

**2. Prisma migration errors**

```bash
# Reset database (DEV ONLY!)
npx prisma migrate reset

# Force deploy migrations
npx prisma migrate deploy --force

# Check migration status
npx prisma migrate status
```

**3. CORS errors**

```bash
# Check CORS_ORIGIN matches frontend
echo $CORS_ORIGIN

# Update .env
CORS_ORIGIN="https://your-frontend.com"
```

**4. JWT authentication failing**

```bash
# Ensure JWT_SECRET is set
echo $JWT_SECRET

# Check token expiration
# Default: 7 days (JWT_EXPIRES_IN=7d)
```

**5. Port already in use**

```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>

# Change port
PORT=3002 npm start
```

### Debug Mode

```bash
# Enable verbose logging
DEBUG=* npm start

# Database query logging
DATABASE_LOGGING=true npm start
```

---

## Security Checklist

### Pre-deployment

- [ ] Change JWT_SECRET to strong random value
- [ ] Use HTTPS in production (never HTTP)
- [ ] Set CORS_ORIGIN to specific domain (not *)
- [ ] Enable rate limiting (express-rate-limit)
- [ ] Use helmet.js for security headers
- [ ] Validate all user inputs
- [ ] Use parameterized queries (Prisma handles this)
- [ ] Keep dependencies updated (`npm audit`)
- [ ] Use environment variables for secrets
- [ ] Enable PostgreSQL SSL in production

### Post-deployment

- [ ] Monitor error logs daily
- [ ] Set up automated backups
- [ ] Test disaster recovery plan
- [ ] Configure log rotation
- [ ] Set up alerting for errors
- [ ] Regular security audits

---

## Backup & Recovery

### Database Backup

```bash
# Manual backup
pg_dump $DATABASE_URL > backup-$(date +%Y%m%d).sql

# Restore backup
psql $DATABASE_URL < backup-20260206.sql

# Automated daily backups (cron)
0 2 * * * pg_dump $DATABASE_URL > /backups/noteverse-$(date +\%Y\%m\%d).sql
```

### Docker Volume Backup

```bash
# Backup PostgreSQL volume
docker run --rm -v noteverse_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres-backup.tar.gz -C /data .

# Restore
docker run --rm -v noteverse_postgres_data:/data -v $(pwd):/backup alpine tar xzf /backup/postgres-backup.tar.gz -C /data
```

---

## Performance Optimization

### Database Indexing

```prisma
// prisma/schema.prisma
model Note {
  @@index([userId])        // Existing
  @@index([createdAt])     // Add for sorting
  @@index([updatedAt])     // Add for sync queries
}
```

### Connection Pooling

```typescript
// src/utils/prisma.ts
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  pool: {
    min: 2,
    max: 10,
    idleTimeoutMillis: 30000,
  },
});
```

### Caching (Redis)

```bash
# Add Redis to docker-compose.yml
redis:
  image: redis:7-alpine
  ports:
    - "6379:6379"
```

---

## Scaling

### Horizontal Scaling

1. **Load Balancer** (Nginx/AWS ALB)
2. **Multiple API instances**
3. **Shared PostgreSQL database**
4. **Session management** (Redis)

```nginx
# nginx.conf
upstream noteverse_backend {
  server api1:3001;
  server api2:3001;
  server api3:3001;
}

server {
  listen 80;
  location / {
    proxy_pass http://noteverse_backend;
  }
}
```

### Vertical Scaling

- Increase container memory/CPU
- Optimize database queries
- Add database read replicas
- Use CDN for static assets

---

## Support & Resources

- **Documentation**: https://github.com/noteverse/docs
- **Issues**: https://github.com/noteverse/issues
- **API Reference**: `/docs/API.md`
- **Prisma Docs**: https://www.prisma.io/docs

---

**Last Updated**: 2026-02-06
**Version**: 1.0.0
**Maintainer**: NoteVerse Team
