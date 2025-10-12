# Email Logging - Quick Start

## View Email Logs NOW

```bash
./VIEW_EMAIL_LOGS.sh
```

OR

```bash
docker-compose logs -f backend | grep "📧"
```

## Test Email NOW

```bash
docker-compose exec backend python test_email.py
```

Follow prompts to send test email.

## What You'll See

### When email is sent:
```
📧 ========== EMAIL SEND START ==========
📧 SMTP Host: ikomex.nl
📧 To: user@example.com
✅ SUCCESS: 1 email(s) sent successfully
```

### When email fails:
```
❌ EMAIL SEND FAILED
❌ Error: Authentication failed
❌ ISSUE: Check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD
```

## Files Created

1. `LoggingSMTPBackend.py` - Enhanced SMTP backend with logging
2. `VIEW_EMAIL_LOGS.sh` - Watch logs in real-time
3. `test_email.py` - Interactive email test
4. `SMTP_LOGGING_GUIDE.md` - Complete documentation

## Current Configuration

```env
EMAIL_BACKEND=cookbook.helper.LoggingSMTPBackend.LoggingSMTPBackend
EMAIL_HOST=ikomex.nl
EMAIL_PORT=587
EMAIL_HOST_USER=zintli@ikomex.nl
EMAIL_HOST_PASSWORD=x0q3?nY76
```

## Containers Restarted

✅ Configuration is active

---

**Ready to use!** Just run `./VIEW_EMAIL_LOGS.sh` and trigger an email action.

