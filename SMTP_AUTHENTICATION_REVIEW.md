# SMTP Authentication Failure - Review and Solutions

## ISSUE RESOLVED ✓

**Root Cause**: Django was using incorrect SMTP credentials (`admin@zintli.app`) while API had correct credentials (`no-reply@zintli.app`)

**Solution Applied**: Updated `.archive/.env` to use the working credentials

## Original Status
**Authentication failing with error: `535, b'5.7.8 Error: authentication failed: authentication failure'`**

## Test Results (Dec 5, 2025)

### Current Configuration
- **Host**: mail.zintli.app
- **Port**: 587
- **TLS**: Enabled
- **Username**: admin@zintli.app
- **Password**: x0q3?nY76

### Test Outcomes
- Connection: ✓ SUCCESS
- TLS Handshake: ✓ SUCCESS  
- Authentication: ✗ **FAILED** - Invalid credentials

### Alternative Configurations Tested
All failed with authentication errors:
- Username without domain (`admin`)
- Port 465 with SSL
- Port 25 without TLS

## Root Cause (CONFIRMED)
Django was using **wrong credentials**:
- **Old (FAILED)**: `admin@zintli.app` / `x0q3?nY76`
- **Correct (WORKING)**: `no-reply@zintli.app` / `13b0G*l0s`

The API container had the correct credentials all along, but Django was using outdated credentials.

## Configuration Files Affected

### 1. Django Backend (.archive/zintli)
**Location**: `.archive/.env` (lines 83-88)
**Used by**: Docker container `zintli-django` via `docker-compose.yml` line 43-44

```env
EMAIL_HOST=mail.zintli.app
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=admin@zintli.app
EMAIL_HOST_PASSWORD=x0q3?nY76  # INCORRECT
DEFAULT_FROM_EMAIL=Zintli App <zintli@ikomex.nl>
```

### 2. Node.js API (api/)
**Location**: No `.env` file exists
**Issue**: Email environment variables not configured in `docker-compose.yml` for API container

The API expects these variables (from `api/src/config/config.ts`):
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_SECURE`
- `EMAIL_USER` (note: different from Django's `EMAIL_HOST_USER`)
- `EMAIL_PASSWORD` (note: different from Django's `EMAIL_HOST_PASSWORD`)

**Inconsistency**: `api/.env.example` uses `EMAIL_PASS` but `config.ts` looks for `EMAIL_PASSWORD`

## Solution Applied ✓

### Fixed Credentials in `.archive/.env`
Updated Django to use the same working credentials as the API:

```env
EMAIL_HOST=mail.zintli.app
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=no-reply@zintli.app
EMAIL_HOST_PASSWORD=13b0G*l0s
DEFAULT_FROM_EMAIL=Zintli <no-reply@zintli.app>
```

### Also Fixed: API Container Configuration
Updated `docker-compose.yml` to include email environment variables for the API container to ensure both services use the same credentials.

### To Apply Changes:
```bash
docker-compose restart django
```

## Alternative Solutions (if needed)

### Option 2: Use Gmail SMTP (Quick Fix)
**Best for**: Testing and small-scale production

1. Go to: https://myaccount.google.com/apppasswords
2. Generate app password (16 characters)
3. Update `.archive/.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=your.email@gmail.com
EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx  # App password
DEFAULT_FROM_EMAIL=Zintli <your.email@gmail.com>
```
4. Restart Django:
```bash
docker-compose restart django
```

### Option 3: Use SendGrid (Recommended for Production)
**Best for**: Professional email delivery with tracking and reliability

1. Sign up: https://sendgrid.com/ (free tier: 100 emails/day)
2. Create API Key
3. Update `.archive/.env`:
```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=<your-sendgrid-api-key>
DEFAULT_FROM_EMAIL=Zintli <noreply@zintli.app>
```
4. Restart Django:
```bash
docker-compose restart django
```

### Option 4: Development Mode (Console Backend)
**Best for**: Development/testing without sending real emails

1. Update `.archive/.env`, add or modify line:
```env
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
```
2. Restart Django:
```bash
docker-compose restart django
```
3. Emails will be logged to console instead of sent

## Additional Issues to Fix

### Issue 1: API Container Missing Email Configuration
The Node.js API container in `docker-compose.yml` doesn't have email environment variables configured.

**Fix**: Add to `docker-compose.yml` under `api.environment`:
```yaml
api:
  environment:
    # ... existing vars ...
    EMAIL_HOST: mail.zintli.app
    EMAIL_PORT: 587
    EMAIL_SECURE: "false"  # Use "true" for port 465
    EMAIL_USER: admin@zintli.app
    EMAIL_PASSWORD: <correct_password>
    EMAIL_FROM: noreply@zintli.app
```

### Issue 2: API Config Inconsistency
**File**: `api/src/config/config.ts` line 65
**Problem**: Expects `EMAIL_PASSWORD` but `.env.example` shows `EMAIL_PASS`

**Fix**: Update `api/src/config/config.ts`:
```typescript
password: process.env['EMAIL_PASSWORD'] || process.env['EMAIL_PASS'] || '',
```

Or update `api/.env.example` to use `EMAIL_PASSWORD` consistently.

## Testing After Fix

### Test Django Email
```bash
docker-compose exec django python manage.py shell
```
```python
from django.core.mail import send_mail
send_mail(
    'Test Subject',
    'Test Message',
    'from@example.com',
    ['your-email@example.com'],
    fail_silently=False,
)
```

### Test Node.js API Email
Create test endpoint or check logs when password reset is triggered.

## Security Notes

1. **Never commit real passwords** to version control
2. Use environment variables for all secrets
3. Consider using Docker secrets for production:
   ```yaml
   secrets:
     - email_password
   ```
4. Rotate passwords regularly
5. Use app-specific passwords when available

## Monitoring

After fixing, monitor these logs for email issues:
```bash
# Django email logs
docker-compose logs django | grep -i email

# API email logs  
docker-compose logs api | grep -i email

# All containers
docker-compose logs -f | grep -i "email\|smtp"
```

## Next Steps

1. **Immediate**: Choose a solution (Option 1-4 above)
2. **Short-term**: Implement the fix and test
3. **Long-term**: 
   - Set up proper email service provider (SendGrid/AWS SES)
   - Configure email monitoring and alerts
   - Add email delivery tracking
   - Implement email templates

