# ⚠️ USER ACTION REQUIRED - Token Migration

## 🔴 CRITICAL: You Must Logout and Login Again

### Why?
You currently have an **old OAuth2 token** cached from the previous authentication system. The app has been upgraded to use **DRF Token authentication**, but your old token is incompatible.

**Error you're seeing:**
```
❌ Status: 401
❌ Response: {"detail": "Invalid token."}
```

---

## ✅ How to Fix (2 Steps)

### Step 1: Close and Restart the App
This triggers automatic cleanup of old tokens.

**What happens:**
- App checks `auth_version` in storage
- Sees it's not `v2_token_auth` (or missing)
- **Automatically clears ALL AsyncStorage**
- Shows login screen

**Console logs (expected):**
```
🔐 Checking for existing token...
⚠️ Old authentication version detected, clearing storage...
```

### Step 2: Login Again
Use the same credentials as before.

**What happens:**
- POST `/api/auth/login/` (new endpoint)
- Gets DRF Token (format: `559b4562b9e84c7b93e5a7d435119a78f866cfdb`)
- Stores with `auth_version: 'v2_token_auth'` marker
- Token saved to AsyncStorage
- Auto-navigates to main screen

**Console logs (expected):**
```
✅ Login successful
✅ DRF Token saved to AsyncStorage
🔑 Token (first 20): 559b4562b9e84c7b93...
```

---

## 🧪 After Logging In Again

Try creating:

### 1. Organization
```
🔑 Token loaded from storage
🔨 Creating organization (Space) in database: Test Org
✅ API Success: POST /api/space/
✅ Organization created!
```

### 2. Supplier
```
🔑 Token loaded from storage (cached)
🔨 Creating supplier (Supermarket) in database: Fresh Foods
✅ API Success: POST /api/supermarket/
✅ Supplier created!
```

### 3. Ingredient
```
🔑 Token loaded from storage (cached)
📦 Loading suppliers from database...
✅ Loaded suppliers: 1
🔨 Creating ingredient in database: Basil
✅ API Success: POST /api/food/
✅ Ingredient created!
```

**All should work perfectly!** ✅

---

## 🎯 What Was Fixed

### Backend Changes
1. ✅ Added `TokenAuthentication` to Django REST_FRAMEWORK
2. ✅ Container rebuilt with new settings
3. ✅ Login endpoint returns DRF tokens

### Mobile App Changes
1. ✅ Changed login endpoint: `/api-token-auth/` → `/api/auth/login/`
2. ✅ Added auth version check (`v2_token_auth`)
3. ✅ Auto-clears old OAuth2 tokens
4. ✅ Added `ensureToken()` to all API methods
5. ✅ Country selector expanded to 60+ countries
6. ✅ All 50 US states + 10 Canadian provinces

---

## 📊 New Features Available

### Country Selector
- **60+ countries** alphabetically sorted
- **Searchable dropdown** (type to filter)
- **US states**: All 50 states
- **Canada provinces**: All 10 provinces
- **Auto region selector** for US/Canada

**Test it:** Create Supplier → Tap Country field → See full list with search!

---

## 🔍 Troubleshooting

### Still Getting "Invalid token"?
1. **Force logout:** Settings → Logout
2. **Clear app data** (or close/restart app)
3. **Login again** with your credentials
4. **Check console** for "DRF Token saved" message

### Country selector not showing?
- Already fixed! Now shows 60+ countries
- Tap the Country field to see dropdown
- Type to search countries
- For US/Canada, region selector appears automatically

### Still having issues?
Check console logs for:
- `🔑 Token loaded from storage` - Token is being loaded
- `✅ API Success` - Request succeeded
- `❌ API Error` - Check status and error message

---

## 💡 Why This Happened

The app was upgraded from **OAuth2 authentication** to **DRF Token authentication** during Phase 1 implementation. Your app still had old OAuth2 tokens cached.

**Old system:**
- Endpoint: `/api-token-auth/`
- Token format: `tda_12345_abcd_efgh_...`
- Token type: OAuth2 AccessToken

**New system:**
- Endpoint: `/api/auth/login/`
- Token format: `559b4562b9e84c7b93e5a7d435119a78f866cfdb`
- Token type: DRF Token (simple, fast, mobile-friendly)

---

## ✅ Summary

**ACTION REQUIRED:**
1. Close and restart app (auto-clears old tokens)
2. Login again (gets new DRF token)
3. Everything will work!

**After that, you can:**
- ✅ Create organizations
- ✅ Create suppliers (with 60+ country dropdown)
- ✅ Create ingredients
- ✅ All database operations work

---

**Updated:** October 12, 2025  
**Commits:** 5 authentication-related fixes  
**Status:** ✅ **LOGOUT AND LOGIN AGAIN TO RESOLVE**

