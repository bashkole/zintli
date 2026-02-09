# Password Reset - Final Fix Applied

**Date**: December 5, 2025
**Status**: RESOLVED ✓

## Issue
Password reset link was showing landing page instead of reset form.

**Your URL**: `https://zintli.app/reset-password?token=...` (wrong)
**Correct URL**: `https://zintli.app/reset-password.html?token=...` (fixed)

## Root Cause
Docker environment variables in `docker-compose.yml` weren't being applied correctly. The `environment` section overrides `env_file`, so the PASSWORD_RESET_URL needed to be explicitly set in the environment section.

## Fix Applied

### 1. Updated docker-compose.yml
Added explicit environment variables for Django container:

```yaml
environment:
  # ... existing vars ...
  FRONTEND_BASE_URL: "https://zintli.app"
  PASSWORD_RESET_URL: "https://zintli.app/reset-password.html"
  PASSWORD_RESET_TOKEN_EXPIRY: "3600"
```

### 2. Recreated Django Container
Forced recreation of the Django container to pick up new environment variables.

### 3. Verified Configuration
```bash
docker exec zintli-django sh -c "cd /opt/recipes && /opt/recipes/venv/bin/python manage.py shell -c 'from django.conf import settings; print(\"PASSWORD_RESET_URL:\", settings.PASSWORD_RESET_URL)'"

# Output: PASSWORD_RESET_URL: https://zintli.app/reset-password.html ✓
```

## Action Required

**You need to request a NEW password reset** because the old email was sent with the wrong URL.

### How to Request New Reset

#### Option 1: From Mobile App
1. Open Zintli app
2. Tap "Forgot Password"
3. Enter your email
4. Tap "Send Reset Link"
5. Check your email

#### Option 2: From API (curl)
```bash
curl -X POST https://zintli.app/api/auth/request-password-reset/ \
  -H "Content-Type: application/json" \
  -d '{"email":"your-email@example.com"}'
```

### What to Expect

1. **Email arrives** with subject: "Reset your Zintli password"
2. **Link format**: `https://zintli.app/reset-password.html?token=xxx`
3. **Click link** → Opens password reset page (not landing page)
4. **Enter new password** (twice)
5. **Submit** → Password updated
6. **Redirected** to home page

## Files Modified

1. `docker-compose.yml` - Added PASSWORD_RESET_URL to Django environment
2. `reset-password.html` - Created web password reset page
3. `.archive/.env` - Updated PASSWORD_RESET_URL
4. `api/.env` - Updated FRONTEND_URL
5. `api/src/api/controllers/authController.ts` - Updated URL generation

## Verification

### Check Django Settings
```bash
docker exec zintli-django sh -c "cd /opt/recipes && /opt/recipes/venv/bin/python manage.py shell -c 'from django.conf import settings; print(settings.PASSWORD_RESET_URL)'"
# Should output: https://zintli.app/reset-password.html
```

### Check API Settings
```bash
docker exec zintli-api sh -c "node -e \"require('dotenv').config(); console.log('FRONTEND_URL:', process.env.FRONTEND_URL)\""
# Should output: FRONTEND_URL: https://zintli.app
```

### Test Password Reset Flow
1. Request reset (see above)
2. Check email
3. Verify link has `.html` extension
4. Click link
5. Should see password reset form (not landing page)

## Why the Old Link Doesn't Work

The old link (`/reset-password` without `.html`) triggers nginx's catch-all rule:

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

Since `/reset-password` doesn't exist as a file, nginx serves `index.html` (the landing page).

The new link (`/reset-password.html`) points to an actual file, so nginx serves it correctly.

## Summary

✓ Django container recreated with correct environment variables
✓ PASSWORD_RESET_URL now includes `.html` extension  
✓ New password reset requests will generate correct links
✓ Web page exists at `/reset-password.html`

**Next step**: Request a fresh password reset to get the correct link.

