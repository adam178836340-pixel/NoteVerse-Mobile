# NoteVerse Deployment Guide

## Environment Variables

### Required Secrets (GitHub Settings → Secrets)

#### Staging Environment
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Authentication secret key
- `REDIS_URL` - Redis connection string (optional)

#### Production Environment
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Authentication secret key
- `REDIS_URL` - Redis connection string (optional)

### Automatic Secrets (Built-in)
- `GITHUB_TOKEN` - Automatically provided for registry access

## Deployment Flow

### Staging Deployment
```bash
git push origin staging
```
- Triggers automatic deployment to staging environment
- URL: https://staging.noteverse.app

### Production Deployment
```bash
git push origin main
```
- Triggers automatic deployment to production environment
- URL: https://noteverse.app

## Docker Image Registry

Images are pushed to GitHub Container Registry:
- Registry: `ghcr.io`
- Image: `ghcr.io/[username]/noteverse`

### Image Tags
- `main` - Latest production build
- `staging` - Latest staging build
- `main-[sha]` - Specific production commit
- `staging-[sha]` - Specific staging commit
- `v*` - Semantic version tags

## Health Checks

Both staging and production deployments include automatic health checks:
1. Wait for deployment to complete
2. Verify service availability
3. Report deployment status

## Manual Deployment

Trigger manual deployment via GitHub Actions:
1. Go to Actions → Deploy workflow
2. Click "Run workflow"
3. Select branch (main/staging)
4. Click "Run workflow"

## Rollback

To rollback to a previous version:
```bash
# Find the commit SHA you want to rollback to
git log --oneline

# Create a new tag or push the specific commit
git push origin <commit-sha>:refs/heads/staging
```

## Monitoring

Check deployment status:
- GitHub Actions: Repository → Actions tab
- Staging: https://staging.noteverse.app/health
- Production: https://noteverse.app/health
