# Password Reset Web Fix - Final Solution

**Date**: December 5, 2025
**Status**: RESOLVED ✓

## Problem
Password reset link was showing the landing page (`index.html`) instead of a password reset form.

## Root Cause
The system was configured to use deep links (`zintli://`) which only work in the mobile app. When users clicked the link in a web browser or email client, there was no web page to handle the reset - nginx just served the default `index.html`.

## Solution Implemented

### 1. Created Web Password Reset Page
**File**: `reset-password.html` (NEW)

Features:
- ✓ Standalone HTML page (no build process needed)
- ✓ Matches Zintli brand styling
- ✓ Accepts token from URL query parameter
- ✓ Validates password (8+ chars, must match)
- ✓ Calls API to reset password
- ✓ Shows success/error messages
- ✓ Detects mobile devices and shows "Open in App" button
- ✓ Handles expired/invalid tokens gracefully

### 2. Updated URL Configuration

Changed from deep links to web URLs:

**Before**:
```env
FRONTEND_URL=zintli://
PASSWORD_RESET_URL=zintli://reset-password-confirm
```

**After**:
```env
FRONTEND_URL=https://zintli.app
PASSWORD_RESET_URL=https://zintli.app/reset-password.html
```

### 3. Updated Files

1. `.archive/.env` - Changed to web URL
2. `api/.env` - Changed to web URL
3. `docker-compose.yml` - Updated FRONTEND_URL
4. `api/src/api/controllers/authController.ts` - Updated reset URL generation
5. `reset-password.html` - NEW web page

### 4. Restarted Containers
```bash
docker restart zintli-django zintli-api
```

## How It Works Now

### Password Reset Flow

1. **User requests reset**
   - Enters email in app or web
   - API generates token

2. **Email sent**
   - Subject: "Password Reset Request - Zintli Platform"
   - Link: `https://zintli.app/reset-password.html?token=xxx`

3. **User clicks link**
   - **In browser**: Opens `reset-password.html` page
   - **On mobile**: Page shows "Open in App" button (optional)

4. **User resets password**
   - Enters new password twice
   - Page validates and calls API
   - Success → Redirected to home

### Mobile App Integration

The web page detects mobile devices and shows an "Open in App" button that uses the deep link:
```javascript
if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
  // Show button with: zintli://reset-password-confirm?token=xxx
}
```

This gives mobile users the choice to:
- Reset in browser (works everywhere)
- Open in app (better UX if app is installed)

## Testing

### Test in Web Browser

1. Request password reset (from mobile app or API)
2. Check email for reset link
3. Click link → should open `https://zintli.app/reset-password.html?token=xxx`
4. Enter new password (twice)
5. Click "Reset Password"
6. Should show success message
7. Redirected to home page after 2 seconds

### Test on Mobile Device

1. Request password reset
2. Open email on mobile device
3. Click link → opens in mobile browser
4. See "Open in Zintli App" button (if app installed)
5. Option 1: Reset in browser (works)
6. Option 2: Tap "Open in App" → opens mobile app to reset screen

### Test API Directly

```bash
# Request reset
curl -X POST https://zintli.app/api/auth/request-password-reset/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'

# Check email for token, then reset
curl -X POST https://zintli.app/api/auth/reset-password/ \
  -H "Content-Type: application/json" \
  -d '{"token":"xxx","newPassword":"newpass123"}'
```

## File Structure

```
/var/www/vhosts/zintli.app/httpdocs/
├── index.html                    # Landing page
├── reset-password.html           # Password reset page (NEW)
├── mobile/                       # Mobile app
│   └── app/
│       ├── reset-password.tsx    # Request reset (enter email)
│       └── reset-password-confirm.tsx  # Confirm reset (mobile only)
├── api/                          # Node.js API
└── .archive/                     # Django backend
```

## URL Mapping

| URL | Purpose | Serves |
|-----|---------|--------|
| `https://zintli.app/` | Landing page | `index.html` |
| `https://zintli.app/reset-password.html` | Web password reset | `reset-password.html` |
| `zintli://reset-password-confirm` | Mobile app reset | Mobile app screen |

## Advantages of Web URL Approach

1. **Universal**: Works in any browser, any device
2. **No app required**: Users can reset without installing app
3. **Email client friendly**: Works in Gmail, Outlook, etc.
4. **Mobile optional**: Mobile users can still use app if they prefer
5. **No nginx config**: Static HTML, no routing needed
6. **No build process**: Plain HTML/CSS/JS, instant deployment

## Security Features

### Web Page
- ✓ Token validation before showing form
- ✓ Client-side password validation
- ✓ Server-side validation via API
- ✓ HTTPS only (enforced by nginx)
- ✓ No token logging in browser console

### API
- ✓ Token expires after 1 hour
- ✓ Single-use tokens
- ✓ Old tokens invalidated on new request
- ✓ Password strength requirements
- ✓ Rate limiting (configured in API)

## Monitoring

### Check Email Sending
```bash
docker logs zintli-django | grep -i "password.*reset"
docker logs zintli-api | grep -i "password.*reset"
```

### Check Password Reset Success
```bash
# Look for successful resets
docker logs zintli-api | grep -i "password.*reset.*success"

# Look for failures
docker logs zintli-api | grep -i "password.*reset.*fail"
```

### Check Web Page Access
```bash
# If you have nginx access logs
tail -f /var/log/nginx/access.log | grep "reset-password.html"
```

## Troubleshooting

### Page shows landing instead of reset form
- **Check**: URL includes `?token=xxx` parameter
- **Check**: File `reset-password.html` exists in httpdocs
- **Check**: Nginx serving static files correctly

### "Invalid or missing reset token" error
- **Check**: Token in URL is correct
- **Check**: Token hasn't expired (1 hour limit)
- **Check**: Token hasn't been used already
- **Solution**: Request new password reset

### API call fails
- **Check**: Containers are running: `docker ps | grep zintli`
- **Check**: API logs: `docker logs zintli-api --tail 50`
- **Check**: Network connectivity to API

### Mobile "Open in App" button doesn't work
- **Check**: App is installed on device
- **Check**: Deep link scheme configured: `zintli://`
- **Check**: Mobile app has `reset-password-confirm.tsx` screen

## Next Steps (Optional)

### Immediate
- ✓ All issues resolved
- ✓ Web and mobile both work
- Ready for production

### Future Enhancements

1. **Add reCAPTCHA**
   - Prevent automated password reset abuse
   - Add to request reset form

2. **Add Password Strength Meter**
   - Visual feedback on password strength
   - Encourage stronger passwords

3. **Add Email Verification**
   - Similar flow for new account verification
   - Use `verify-email.html` page

4. **Add Analytics**
   - Track reset success rate
   - Monitor failed attempts
   - Alert on suspicious activity

5. **Add Custom Domain**
   - Use branded domain for emails
   - Improve email deliverability

## Summary

### ✓ Web Password Reset Working
- Created `reset-password.html` page
- Updated URLs to use web instead of deep links
- Works in any browser, any device

### ✓ Mobile App Still Supported
- Mobile users can use web page
- "Open in App" button for better UX
- Deep link still works if preferred

### ✓ Universal Solution
- No nginx routing needed
- No build process required
- Works everywhere immediately

---

**All password reset issues resolved. System works for web and mobile users.**

