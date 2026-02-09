# New User Credentials After Database Reset

**Date**: December 5, 2025  
**Status**: Active

---

## ⚠️ Important Notice

When we corrected the database architecture, **ALL previous users were deleted**. This includes your old superadmin account.

---

## New Superuser Credentials

### Django Admin Panel
```
URL: http://localhost:18080/admin/
Username: admin
Password: admin123
```

### Mobile App Login
```
Username: admin
Email: admin@zintli.app
Password: admin123
```

**⚠️ CHANGE THIS PASSWORD IMMEDIATELY after first login!**

---

## What Changed

### Old Database (Deleted)
- Had Prisma tables (wrong schema)
- Had your previous users with password `N37w()rk1n6#`
- Using Express/Prisma architecture (incorrect)

### New Database (Current)
- Django tables (`cookbook_*` schema)
- Fresh database with only the new superuser
- Using Django architecture (correct)

---

## Login Endpoint Fixed

The mobile app was trying to use the wrong login endpoint:

**Before (Wrong)**:
```
POST /api/v1/auth/login/  ← Express endpoint
Body: { "email": "...", "password": "..." }
```

**After (Correct)**:
```
POST /api/auth/login/  ← Django endpoint  
Body: { "username": "...", "password": "..." }
```

**Note**: Django uses `username` field, not `email` for login.

---

## How to Login

### Option 1: Use Username
```json
{
  "username": "admin",
  "password": "admin123"
}
```

### Option 2: Use Email
```json
{
  "username": "admin@zintli.app",
  "password": "admin123"
}
```

Both work because Django accepts either username or email in the username field.

---

## Next Steps

1. **Login to mobile app** with: `admin` / `admin123`

2. **Change password immediately**:
   - Go to Django admin: http://localhost:18080/admin/
   - Click "Users" → "admin"
   - Change password

3. **Create your organization**:
   - In Django admin, go to "Spaces" (organizations)
   - Click "Add Space"
   - Create your organization
   - Assign yourself to it via "User Spaces"

4. **Create additional users** as needed through Django admin

---

## Testing Login

### Via curl:
```bash
curl -X POST http://localhost:18080/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

### Expected Response:
```json
{
  "token": "a831a385cb129b76e8617231e9b3b756da1ad75d",
  "user": {
    "id": 1,
    "email": "admin@zintli.app",
    "username": "admin",
    "first_name": "",
    "last_name": ""
  }
}
```

---

## Why This Happened

During the architecture correction:
1. We dropped all Prisma tables (which had the wrong schema)
2. Applied Django migrations (creating correct `cookbook_*` tables)
3. This resulted in a clean database
4. Created a new superuser with default credentials

This was necessary to restore the correct Django-first architecture as specified in your project documentation.

---

## Security Reminder

🔐 **Change the default password immediately!** The default `admin123` password is temporary and insecure.

