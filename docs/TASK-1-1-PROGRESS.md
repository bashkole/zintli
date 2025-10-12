# Task 1.1 Progress: Authentication Endpoints

**Status**: 🟡 IN PROGRESS - CSRF Issue  
**Time Spent**: ~1 hour  
**Date**: October 12, 2025

---

## What's Been Done ✅

### 1. Database Backup Created
- ✅ Backup created in `/backups/db_backup_20251012_094151.sql` (301K)
- ✅ Backup verified and safe

### 2. Authentication Code Implemented
- ✅ Created `MobileAuthLoginView` class in `zintli/cookbook/views/api.py`
- ✅ Created `mobile_auth_logout` function
- ✅ Created `mobile_auth_refresh` function
- ✅ Created `mobile_auth_profile` function
- ✅ Registered routes in `zintli/cookbook/urls.py`

### 3. Code Locations
**File**: `zintli/cookbook/views/api.py` (Lines ~2319-2440)
```python
class MobileAuthLoginView(APIView):
    permission_classes = []
    authentication_classes = [BasicAuthentication]
    
    def post(self, request):
        # Login logic implemented
        # Returns: {"token": "...", "user": {...}}
```

**File**: `zintli/cookbook/urls.py` (Lines 117-121)
```python
path('api/auth/login/', csrf_exempt(api.MobileAuthLoginView.as_view()), ...)
path('api/auth/logout/', api.mobile_auth_logout, ...)
path('api/auth/refresh/', api.mobile_auth_refresh, ...)
path('api/auth/profile/', api.mobile_auth_profile, ...)
```

---

## Current Issue ⚠️

### CSRF Protection Blocking Requests

**Problem**: Django's CSRF middleware is blocking POST requests to `/api/auth/login/` even with:
- `@csrf_exempt` decorator
- `csrf_exempt()` wrapper on URL
- `authentication_classes = [BasicAuthentication]` (no SessionAuthentication)
- Empty `permission_classes`

**Error**: `403 Forbidden - CSRF verification failed. Request aborted.`

**Root Cause**: 
Django REST Framework's default `SessionAuthentication` in `REST_FRAMEWORK` settings enforces CSRF on all endpoints unless explicitly overridden. The csrf_exempt approaches we tried aren't working because:
1. Method decorator doesn't apply to DRF APIView properly
2. URL wrapper gets overridden by DRF middleware
3. File watcher may not be picking up changes properly

---

## Solutions to Try

### Option A: Disable CSRF for Specific URLs in Settings
Add to `recipes/settings.py`:
```python
CSRF_EXEMPT_URLS = [r'^api/auth/.*']
```

Then create middleware to check these patterns.

### Option B: Use DRF TokenAuthentication Explicitly
Update REST_FRAMEWORK settings to use only:
```python
'DEFAULT_AUTHENTICATION_CLASSES': (
    'rest_framework.authentication.TokenAuthentication',
    'rest_framework.authentication.BasicAuthentication'
)
```
Remove SessionAuthentication entirely.

### Option C: Create Custom Authentication Class
```python
from rest_framework.authentication import SessionAuthentication

class CsrfExemptSessionAuthentication(SessionAuthentication):
    def enforce_csrf(self, request):
        return  # Do not enforce CSRF
```

### Option D: Use Function-Based View with Proper Decorators
```python
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes

@csrf_exempt
@api_view(['POST'])
@permission_classes([])
def login_view(request):
    # Implementation
```

But wrap it BEFORE adding to urls:
```python
path('api/auth/login/', login_view, ...) # Not .as_view()
```

---

## Next Steps

1. Try Option B (remove SessionAuthentication from settings)
2. If that doesn't work, try Option C (custom auth class)
3. Test with actual user credentials: `admin@zintli.app` / need to set password
4. Once login works, test logout, refresh, profile
5. Update task checklist

---

## Database Info

**Existing User**:
- Username: `admin`
- Email: `admin@zintli.app`
- ID: 1

**Password**: Need to verify - "admin" doesn't work with existing endpoint

---

## Files Modified

1. `zintli/cookbook/views/api.py` - Added 4 auth endpoints (~120 lines)
2. `zintli/cookbook/urls.py` - Registered 4 routes  
3. `backups/` - Created database backup

**All changes committed**: No (in progress)

---

**Next Action**: Resolve CSRF issue, then proceed to testing

