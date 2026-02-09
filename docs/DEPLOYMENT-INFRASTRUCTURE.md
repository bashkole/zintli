# Infrastructure Deployment Guide

This document describes the infrastructure setup for zintli.app to ensure proper connectivity between the mobile app, Nginx reverse proxy, and backend services.

## Overview

After changing from localhost to the production domain (`https://zintli.app`), the following components need to be configured:

1. **Nginx Reverse Proxy** - Routes requests to backend services
2. **UFW Firewall** - Allows necessary ports for HTTP/HTTPS and backend services
3. **Backend CORS** - Allows requests from the production domain

## Architecture

```
Clients (https://zintli.app)
    ↓
Nginx (ports 80/443)
    ├── /          → Web admin SPA (static from web/dist)
    ├── /api/      → FastAPI Backend (port 8018)
    └── /health    → FastAPI Backend (port 8018)
```

## Configuration Files

### Nginx Configuration

**Location:** `config/nginx/zintli.app.conf`

The Nginx configuration includes:
- HTTP to HTTPS redirect
- SSL/TLS (Let's Encrypt; use `config/certbot/zintli.app.sh`)
- Proxy for `/api/` and `/health` to FastAPI backend (port 8000)
- Static serving of web admin SPA from `web/dist` (build with `cd web && npm run build`)
- `/.well-known/acme-challenge/` for certbot

### Firewall Configuration

**Script:** `scripts/configure-firewall.sh`

Configures UFW to allow:
- Port 80 (HTTP)
- Port 443 (HTTPS)
- Port 8018 (FastAPI backend) - localhost only
- Port 22 (SSH)

### Backend CORS Configuration

**Location:** `api/src/config/config.ts`

CORS is configured to allow:
- Production: `https://zintli.app`, `https://www.zintli.app`
- Development: `http://localhost:3000`, `http://localhost:3001`

Set via `CORS_ORIGINS` environment variable or defaults based on `NODE_ENV`.

## Deployment Steps

### Quick Deployment

Run the complete deployment script:

```bash
sudo bash scripts/deploy-infrastructure.sh
```

This script will:
1. Configure UFW firewall rules
2. Deploy Nginx configuration
3. Verify services are running
4. Test backend connectivity

### Manual Deployment

#### Step 1: Configure Firewall

```bash
sudo bash scripts/configure-firewall.sh
```

This will:
- Allow HTTP (port 80) and HTTPS (port 443)
- Allow localhost access to ports 3000 and 18080
- Enable UFW if not already enabled

#### Step 2: Deploy Nginx Configuration

```bash
sudo bash scripts/deploy-nginx.sh
```

This will:
- Copy Nginx config to `/etc/nginx/sites-available/zintli.app`
- Create symlink in `/etc/nginx/sites-enabled/`
- Test Nginx configuration
- Reload Nginx

#### Step 3: Update Backend CORS

Ensure FastAPI allows the production origin. Set in the backend environment (e.g. Docker or systemd):

```bash
CORS_ORIGINS=https://zintli.app,https://www.zintli.app
```

#### Step 4: Build Web Admin and Run Backend

```bash
# Build web admin (output in web/dist)
cd web && npm run build

# Run FastAPI backend (e.g. port 8000)
# docker-compose up backend   OR   uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Verification

### Test Nginx Configuration

```bash
sudo nginx -t
```

### Check Nginx Status

```bash
sudo systemctl status nginx
```

### Test Endpoints

```bash
# Test FastAPI health
curl -I https://zintli.app/health

# Test FastAPI auth (expect 422 without body)
curl -I -X POST https://zintli.app/api/v1/auth/login
```

### Check Firewall Status

```bash
sudo ufw status numbered
```

### Check Logs

```bash
# Nginx error log
sudo tail -f /var/log/nginx/zintli.app.error.log

# Nginx access log
sudo tail -f /var/log/nginx/zintli.app.access.log
```

## Troubleshooting

### Connection Refused

1. **Check if backend services are running:**
   ```bash
   curl http://127.0.0.1:8018/health
   curl http://127.0.0.1:8018/api/v1/auth/me
   ```

2. **Check UFW rules:**
   ```bash
   sudo ufw status numbered
   ```

3. **Check Nginx proxy configuration:**
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

### CORS Errors

1. **Verify CORS_ORIGINS in backend .env:**
   ```bash
   grep CORS_ORIGINS api/.env
   ```

2. **Check backend logs for CORS errors**

3. **Ensure NODE_ENV is set correctly:**
   ```bash
   echo $NODE_ENV
   ```

### 502 Bad Gateway

This usually means Nginx can't reach the backend service:

1. **Check if backend is running:**
   ```bash
   curl http://127.0.0.1:3000/health
   ```

2. **Check backend logs**

3. **Verify port numbers in Nginx config match backend ports**

### SSL Certificate Issues

If SSL certificates are missing or expired:

```bash
# Check certificate status
sudo certbot certificates

# Renew certificates
sudo certbot renew
```

## Security Notes

- Ports 3000 and 18080 are restricted to localhost only in UFW
- External access is only through Nginx on ports 80/443
- SSL/TLS is enforced via HTTPS redirect
- Security headers are configured in Nginx (HSTS, X-Frame-Options, etc.)

## Maintenance

### Update Nginx Configuration

1. Edit `config/nginx/zintli.app.conf`
2. Run `sudo bash scripts/deploy-nginx.sh`

### Update Firewall Rules

1. Edit `scripts/configure-firewall.sh` if needed
2. Run `sudo bash scripts/configure-firewall.sh`

### Monitor Logs

Regularly check:
- `/var/log/nginx/zintli.app.error.log`
- `/var/log/nginx/zintli.app.access.log`
- Backend service logs

## Related Files

- `config/nginx/zintli.app.conf` - Nginx configuration
- `scripts/configure-firewall.sh` - UFW firewall setup
- `scripts/deploy-nginx.sh` - Nginx deployment
- `scripts/deploy-infrastructure.sh` - Complete deployment
- `api/src/config/config.ts` - Backend CORS configuration
- `api/.env.example` - Environment variable template

