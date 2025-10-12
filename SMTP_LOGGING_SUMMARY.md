# SMTP Logging - Summary

## What Was Done

Enhanced email logging for better SMTP debugging.

## Files Modified

1. **NEW**: `zintli/cookbook/helper/LoggingSMTPBackend.py` - Custom SMTP backend with detailed logging
2. **UPDATED**: `zintli/cookbook/helper/AllAuthCustomAdapter.py` - Added logging to AllAuth email sender
3. **UPDATED**: `zintli/recipes/settings.py` - Added email-specific loggers
4. **UPDATED**: `.env` - Changed EMAIL_BACKEND to use logging backend
5. **NEW**: `VIEW_EMAIL_LOGS.sh` - Quick script to view email logs
6. **NEW**: `SMTP_LOGGING_GUIDE.md` - Comprehensive guide

## Quick Commands

### Watch Email Logs in Real-Time
```bash
./VIEW_EMAIL_LOGS.sh
```

OR

```bash
docker-compose logs -f backend | grep "📧"
```

### View Recent Email Activity
```bash
docker-compose logs --tail=100 web | grep -i "email"
```

### Test Email Sending
```bash
docker-compose exec backend python manage.py shell
```

Then:
```python
from django.core.mail import send_mail
send_mail('Test', 'Works!', 'zintli@ikomex.nl', ['your@email.com'])
```

## What You'll See

Every email attempt now shows:
- 📧 Server connection details
- 📧 Email recipient and subject
- ✅ Success confirmation
- ❌ Detailed error messages

Example:
```
📧 ========== EMAIL SEND START ==========
📧 Attempting to send 1 email(s)
📧 SMTP Host: ikomex.nl
📧 SMTP Port: 587
📧   To: user@example.com
📧   Subject: Welcome to Zintli
✅ SUCCESS: 1 email(s) sent successfully
```

## Troubleshooting

**Not seeing any logs?**
- Containers restarted? `docker-compose restart`
- Try triggering an email (password reset, create user)
- Check if LOG_LEVEL=INFO in .env

**See error logs?**
- Read the error message - it includes hints
- Common issues: wrong password, wrong host, port blocked

---

**Status**: Enhanced logging active ✅
**Container**: Restarted ✅
**Ready for**: Email debugging

