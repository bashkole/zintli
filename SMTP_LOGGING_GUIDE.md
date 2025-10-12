# SMTP Email Logging Guide

## Enhanced Logging Now Active

I've added comprehensive email logging to help debug SMTP issues.

## What Was Added

### 1. Custom Email Backend with Logging
**File**: `zintli/cookbook/helper/LoggingSMTPBackend.py`

Logs every email attempt with:
- 📧 SMTP server details (host, port, user)
- 📧 Email details (to, from, subject, body length)
- 📧 Connection status
- ✅ Success confirmation
- ❌ Detailed error messages with common issue hints

### 2. Enhanced AllAuth Adapter Logging
**File**: `zintli/cookbook/helper/AllAuthCustomAdapter.py`

Logs:
- Template being used (password_reset, email_confirmation, etc.)
- Recipient email address
- Rate limiting status
- Success/failure status

### 3. Django Logging Configuration
**File**: `zintli/recipes/settings.py`

Added loggers:
- `zintli.email` - Custom email backend logs
- `django.core.mail` - Django email framework logs

## How to View Email Logs

### Real-Time Logs (Watch as emails are sent)
```bash
docker-compose logs -f web | grep -i "📧\|email"
```

### Recent Email Logs (Last 100 lines)
```bash
docker-compose logs --tail=100 web | grep -i "📧\|email"
```

### All Email Logs Since Last Restart
```bash
docker-compose logs web | grep -i "📧\|email"
```

### Filter by Specific Email Address
```bash
docker-compose logs web | grep -i "manager@example.com"
```

## What You'll See in Logs

### Successful Email Send
```
📧 ========== EMAIL SEND START ==========
📧 Attempting to send 1 email(s)
📧 SMTP Host: ikomex.nl
📧 SMTP Port: 587
📧 SMTP User: zintli@ikomex.nl
📧 USE_TLS: True
📧 From: Zintli App <zintli@ikomex.nl>
📧 --- Email 1/1 ---
📧   To: user@example.com
📧   Subject: Password Reset
📧   From: Zintli App <zintli@ikomex.nl>
📧   Body length: 523 chars
📧 Connecting to SMTP server...
✅ SUCCESS: 1 email(s) sent successfully
📧 ========== EMAIL SEND END ==========
```

### Failed Email Send (Authentication Error)
```
📧 ========== EMAIL SEND START ==========
📧 Attempting to send 1 email(s)
📧 SMTP Host: ikomex.nl
📧 SMTP Port: 587
📧 SMTP User: zintli@ikomex.nl
📧 Connecting to SMTP server...
❌ EMAIL SEND FAILED
❌ Error type: SMTPAuthenticationError
❌ Error message: (535, 'Authentication failed')
❌ SMTP Host: ikomex.nl:587
❌ SMTP User: zintli@ikomex.nl
❌ ISSUE: Authentication failed - check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD
📧 ========== EMAIL SEND END (FAILED) ==========
```

### Rate Limited Email
```
📧 AllAuth send_mail called
📧 Template: account/email/password_reset_key
📧 To: user@example.com
⚠️ Email to user@example.com rate-limited (must wait 360s)
```

### Email Host Not Configured
```
📧 AllAuth send_mail called
📧 Template: account/email/email_confirmation
📧 To: user@example.com
⚠️ EMAIL_HOST not configured - email to user@example.com not sent
```

## Testing Email with Enhanced Logging

### Test 1: Manual Test Email
```bash
docker-compose exec web python manage.py shell
```

Run:
```python
from django.core.mail import send_mail
import logging

logging.basicConfig(level=logging.INFO)

send_mail(
    'Test Email',
    'This is a test message from Zintli',
    'zintli@ikomex.nl',
    ['your-email@example.com'],
    fail_silently=False,
)
```

Watch logs in another terminal:
```bash
docker-compose logs -f web | grep "📧"
```

### Test 2: Password Reset Email
1. Go to login screen in app
2. Click "Forgot Password"
3. Enter email address
4. Watch logs:
```bash
docker-compose logs -f web | grep -i "password_reset\|📧"
```

### Test 3: User Welcome Email
1. Create new user in mobile app
2. Watch logs:
```bash
docker-compose logs -f web | grep -i "welcome\|email_confirmation\|📧"
```

## Common Issues and Log Patterns

### Issue: Emails not arriving
**Look for**: 
```
✅ SUCCESS: 1 email(s) sent successfully
```
**If you see this**: Email was sent! Check spam folder.

**If you see**:
```
❌ EMAIL SEND FAILED
```
**Then**: Read the error message for specific issue.

### Issue: Authentication Errors
**Look for**:
```
❌ ISSUE: Authentication failed - check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD
```
**Fix**: 
1. Verify `EMAIL_HOST_USER=zintli@ikomex.nl` in `.env`
2. Verify `EMAIL_HOST_PASSWORD=x0q3?nY76` in `.env`
3. Test SMTP credentials manually

### Issue: Connection Refused
**Look for**:
```
❌ ISSUE: Connection failed - check EMAIL_HOST and EMAIL_PORT
```
**Fix**:
1. Verify `EMAIL_HOST=ikomex.nl` is accessible
2. Try `telnet ikomex.nl 587` from container
3. Check firewall rules

### Issue: TLS/SSL Errors
**Look for**:
```
❌ ISSUE: TLS/SSL error - check EMAIL_USE_TLS and EMAIL_USE_SSL settings
```
**Fix**:
1. Verify `EMAIL_USE_TLS=1` and `EMAIL_USE_SSL=0`
2. Or try port 465 with `EMAIL_USE_SSL=1` and `EMAIL_USE_TLS=0`

## Quick Troubleshooting Commands

### Check if SMTP server is reachable
```bash
docker-compose exec web bash -c "telnet ikomex.nl 587"
```
Expected: Connection succeeds (press Ctrl+C to exit)

### Test SMTP authentication manually
```bash
docker-compose exec web python manage.py shell
```

```python
import smtplib
server = smtplib.SMTP('ikomex.nl', 587)
server.set_debuglevel(1)
server.starttls()
server.login('zintli@ikomex.nl', 'x0q3?nY76')
print("✅ Authentication successful!")
server.quit()
```

### View all email-related environment variables
```bash
docker-compose exec web env | grep EMAIL
```

### Check Django email configuration
```bash
docker-compose exec web python manage.py shell
```

```python
from django.conf import settings
print(f"EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
print(f"EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
print(f"DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")
```

## Log File Locations

Logs go to Docker stdout. To save to file:

```bash
# Save all logs
docker-compose logs web > web-logs.txt

# Save only email logs
docker-compose logs web | grep -i "📧\|email" > email-logs.txt
```

## What Each Template Means

| Template Prefix | When It's Sent | Purpose |
|----------------|----------------|---------|
| `account/email/email_confirmation` | User signs up | Email verification |
| `account/email/password_reset_key` | User requests password reset | Password reset link |
| `account/email/email_confirmation_signup` | After signup | Welcome + verify email |
| `account/email/password_reset` | Password reset requested | Reset confirmation |

## Expected Log Flow for User Creation

When you create a new user, you should see:

```
📧 AllAuth send_mail called
📧 Template: account/email/email_confirmation_signup
📧 To: newuser@example.com
📧 Context keys: ['user', 'activate_url', 'current_site', 'key']
📧 Sending email to newuser@example.com...
📧 ========== EMAIL SEND START ==========
📧 Attempting to send 1 email(s)
📧 SMTP Host: ikomex.nl
📧 SMTP Port: 587
📧 SMTP User: zintli@ikomex.nl
📧 Connecting to SMTP server...
✅ SUCCESS: 1 email(s) sent successfully
📧 ========== EMAIL SEND END ==========
✅ Email sent successfully to newuser@example.com
```

## Monitoring Emails in Production

### Continuous monitoring
```bash
# In one terminal
docker-compose logs -f web | grep "📧"
```

### Alert on failures
```bash
# Watch for errors
docker-compose logs -f web | grep "❌.*EMAIL"
```

## Reverting to Standard Backend

If you want to go back to standard SMTP without custom logging:

Edit `.env`:
```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
```

Restart:
```bash
docker-compose restart
```

---

## Summary

Enhanced logging now provides:
- ✅ Detailed SMTP connection info
- ✅ Email content preview
- ✅ Success/failure status
- ✅ Error diagnosis hints
- ✅ Rate limiting alerts
- ✅ Configuration validation

**To view logs**: `docker-compose logs -f web | grep "📧"`

---

**Updated**: 2024-12-19
**Status**: Enhanced logging active ✅

