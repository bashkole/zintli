# SMTP Quick Start Guide

## Current Status
SMTP is configured in `.env` but needs a real password to work.

## Fastest Fix (Choose One)

### Option 1: Development Mode (5 seconds)
Edit `.env` file, line 76:
```env
# Comment out the SMTP backend:
# EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend

# Uncomment the console backend:
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
```
Restart: `docker-compose restart`

**Result**: Emails logged to console, not sent. Good for development.

---

### Option 2: Gmail (5 minutes)
1. Go to: https://myaccount.google.com/apppasswords
2. Generate app password (16 characters)
3. Edit `.env` file:
```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=your.email@gmail.com
EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx
DEFAULT_FROM_EMAIL=Zintli <your.email@gmail.com>
```
4. Restart: `docker-compose restart`

**Result**: Real emails sent via Gmail.

---

### Option 3: SendGrid (10 minutes - Recommended for Production)
1. Sign up: https://sendgrid.com/ (free tier: 100 emails/day)
2. Create API Key
3. Edit `.env` file:
```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=your-sendgrid-api-key
DEFAULT_FROM_EMAIL=Zintli <noreply@yourdomain.com>
```
4. Restart: `docker-compose restart`

**Result**: Professional email delivery with tracking.

---

## Test Email

After configuration:
```bash
docker-compose exec web python manage.py shell
```

Run:
```python
from django.core.mail import send_mail
send_mail('Test', 'It works!', 'from@example.com', ['your-email@example.com'])
```

---

## Troubleshooting

**Emails not arriving?**
1. Check spam/junk folder
2. Check console logs: `docker-compose logs web | grep -i email`
3. Verify credentials in `.env` file
4. For Gmail: ensure "Less secure app access" is off and you're using app password

**Still not working?**
Use console backend (Option 1) for now.

---

See `.env.smtp.example` for more SMTP provider options.

