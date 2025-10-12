# 🔐 Login Credentials & Instructions

## Current Working Credentials

**Username:** `admin`  
**Email:** `admin@zintli.app`  
**Password:** `N37w()rk1n6#`

---

## 📱 How to Login (Mobile App)

### Step 1: Completely Close and Restart App
**IMPORTANT:** Don't just minimize - fully close the app to clear cache!

**iOS:**
1. Swipe up from bottom (or double-click home)
2. Swipe app away to close
3. Reopen app from home screen

**Android:**
1. Recent apps button
2. Swipe app away to close
3. Reopen app from app drawer

### Step 2: Login
You can use **either** username OR email:

**Option A: Login with Username**
```
Username: admin
Password: N37w()rk1n6#
```

**Option B: Login with Email** 
```
Email: admin@zintli.app
Password: N37w()rk1n6#
```

**Note:** You can also enter just `admin` in the email field - the backend will recognize it as a username and look it up.

---

## ✅ Expected Behavior

### After Entering Credentials

**Console logs you should see:**
```
Login attempt: admin
🌐 API Request: POST http://217.154.113.94:18080/api/auth/login/
📦 Request body: {"email":"admin","password":"..."}
✅ API Success: POST http://217.154.113.94:18080/api/auth/login/
✅ Status: 200
✅ Login successful
✅ DRF Token saved to AsyncStorage
🔑 Token (first 20): 559b4562b9e84c7b93...
```

### If Login Succeeds
- Automatically navigates to main tabs screen
- Token saved for future API calls
- Can create organizations, suppliers, ingredients

### If Login Still Fails
Check console logs for the exact error. If you see:

**"Invalid credentials"**
- Password might be incorrect
- Try password reset (see below)

**"Authentication credentials were not provided"**
- Backend issue, contact support

**"Network error"**
- Check internet connection
- Verify backend is running

---

## 🔄 Password Reset (If Needed)

If password is not working, reset it via Django shell:

```bash
cd /var/www/vhosts/zintli.app/httpdocs
docker-compose exec backend sh -c "source /opt/recipes/venv/bin/activate && python manage.py changepassword admin"
```

Or via shell script:
```bash
docker-compose exec -T backend sh -c "source /opt/recipes/venv/bin/activate && python manage.py shell" << 'EOF'
from django.contrib.auth.models import User
admin = User.objects.get(username='admin')
admin.set_password('YOUR_NEW_PASSWORD')
admin.save()
print("✅ Password reset successfully")
EOF
```

---

## 🧪 Backend Verification (Working Correctly)

I've verified the backend is working:

```bash
$ curl -X POST http://217.154.113.94:18080/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"admin","password":"N37w()rk1n6#"}'

Response: 200 OK
{
  "token": "559b4562b9e84c7b93e5a7d435119a78f866cfdb",
  "user": {
    "id": 1,
    "email": "admin@zintli.app",
    "username": "admin",
    "first_name": "",
    "last_name": ""
  }
}
```

✅ Backend is working perfectly!

---

## 📊 Current Database State

**User Account:**
- ID: 1
- Username: `admin`
- Email: `admin@zintli.app`
- Active: ✅ Yes
- Staff: ✅ Yes
- Superuser: ✅ Yes
- Password: Reset to `N37w()rk1n6#`

**DRF Token:**
- Key: `559b4562b9e84c7b93e5a7d435119a78f866cfdb`
- User: admin (ID: 1)
- Created: 2025-10-12 13:08:55 UTC
- Status: ✅ Valid

---

## 🔧 Troubleshooting Steps

### If Mobile Login Fails:

1. **Close app completely** (not just minimize!)
2. **Clear app cache:**
   - iOS: Settings → App → Clear Cache
   - Android: Settings → Apps → App → Clear Cache
3. **Reopen app**
4. **Try login with username:** `admin` + password
5. **Try login with email:** `admin@zintli.app` + password

### Check Console Logs

Should see:
```
⚠️ Old authentication version detected, clearing storage...
(after login:)
✅ DRF Token saved to AsyncStorage
```

If you see old OAuth2 tokens still cached, the app needs to be fully restarted.

---

## 📧 SMTP Password Reset Not Working?

The SMTP password reset is a separate system from login. If that's also broken, it might be SMTP configuration issue. Check:

```bash
# View SMTP settings
docker-compose exec backend sh -c "source /opt/recipes/venv/bin/activate && python manage.py shell" << 'EOF'
from django.conf import settings
print(f"EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
print(f"EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
EOF
```

But for now, you can use the direct password reset command I provided above.

---

## ✅ Current Status

- ✅ Backend working (verified with curl)
- ✅ Password reset for admin user
- ✅ DRF Token authentication enabled
- ✅ Mobile auth endpoint responding correctly
- ⚠️ Mobile app needs to be restarted to clear cache

**ACTION: Close app completely and restart, then try login!**

---

**Updated:** October 12, 2025  
**Verified Working:** Backend login endpoint tested via curl  
**Credentials:** admin / N37w()rk1n6#  
**Token:** 559b4562b9e84c7b93e5a7d435119a78f866cfdb

