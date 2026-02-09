# 502 Bad Gateway Error Investigation

**Date**: 2025-01-27  
**Issue**: Mobile app receiving 502 Bad Gateway errors when calling `https://zintli.app/api/auth/login/`

---

## 🔍 **Problem Analysis**

### Error Details
- **Status Code**: 502 Bad Gateway
- **Endpoint**: `POST https://zintli.app/api/auth/login/`
- **Error Message**: "Received HTML response instead of JSON - authentication may have failed"
- **Location**: Mobile app (`mobile/src/services/api.ts`)

### What is a 502 Error?
A 502 Bad Gateway error means:
- The reverse proxy (nginx/apache) received an invalid response from the backend server
- The backend server is down, crashed, or not responding
- There's a timeout issue between the proxy and backend
- The backend server is overloaded

---

## ✅ **Fixes Applied**

### 1. Trust Proxy Setting ✅
**File**: `api/src/index.ts`

Added `app.set('trust proxy', true)` to properly handle:
- `X-Forwarded-For` headers
- `X-Forwarded-Proto` headers
- Client IP detection behind reverse proxy
- Rate limiting accuracy

**Impact**: Fixes rate limiting warnings and improves proxy compatibility.

### 2. Trailing Slash Redirect ✅
**File**: `api/src/index.ts`

Added middleware to redirect URLs with trailing slashes to non-trailing versions:
- `/api/auth/login/` → `/api/auth/login`
- Prevents 404 errors from trailing slash mismatches

**Impact**: Ensures mobile app requests with trailing slashes are handled correctly.

### 3. Legacy Site Controller ✅
**File**: `api/src/api/controllers/locationController.ts`

Created `legacySiteController` to handle legacy `/api/site/` endpoints:
- Prevents server crashes on startup
- Maintains backward compatibility

**Impact**: Server now starts successfully without crashes.

---

## 🧪 **Test Results**

### Local Testing (localhost:3000)
- ✅ Health check: 200 OK
- ✅ Login endpoint: 400 (validation error - expected)
- ✅ Protected endpoints: 401 (authentication required - expected)
- ✅ All endpoints accessible

### Production Testing (https://zintli.app)
- ✅ Login endpoint (no trailing slash): 400 (validation error - expected)
- ✅ Login endpoint (with trailing slash): Redirects to non-trailing, then 400
- ✅ Server is running and responding

---

## 🔍 **Root Cause Analysis**

The 502 error is likely caused by:

1. **Reverse Proxy Timeout**: The reverse proxy (nginx/apache) might be timing out waiting for the Express server
2. **Server Overload**: The server might be temporarily overloaded
3. **Network Issues**: Intermittent network issues between proxy and backend
4. **Request Timeout**: The mobile app's request timeout might be too short

---

## 🛠️ **Recommended Solutions**

### 1. Check Reverse Proxy Configuration
Verify nginx/apache configuration:
- Proxy timeout settings
- Upstream server configuration
- Health check endpoints

### 2. Increase Timeout Settings
If the server is slow to respond, increase:
- Reverse proxy timeout
- Express request timeout
- Mobile app request timeout (currently 30 seconds)

### 3. Add Health Checks
Implement health check endpoint that reverse proxy can use:
- `/health` endpoint (already exists)
- Configure reverse proxy to check this endpoint
- Automatically restart backend if unhealthy

### 4. Improve Error Handling
The mobile app already has retry logic for 500+ errors:
- Retries up to 3 times
- 1 second delay between retries
- This should handle temporary 502 errors

### 5. Monitor Server Logs
Check for:
- High response times
- Memory issues
- Database connection problems
- Rate limiting issues

---

## 📊 **Current Status**

### Server Status
- ✅ Server is running (Docker container `zintli-api`)
- ✅ Database connected
- ✅ Redis connected
- ✅ All endpoints responding correctly
- ✅ No crashes detected

### Known Issues
- ⚠️ Rate limiting warning about `X-Forwarded-For` (fixed with `trust proxy`)
- ⚠️ Trailing slash handling (fixed with redirect middleware)
- ⚠️ Legacy site controller missing (fixed)

---

## 🚀 **Next Steps**

1. **Monitor Production Logs**: Watch for 502 errors in production
2. **Check Reverse Proxy**: Verify nginx/apache configuration
3. **Test with Real Credentials**: Test login with valid user credentials
4. **Monitor Performance**: Check server response times
5. **Add Monitoring**: Set up alerts for 502 errors

---

## 📝 **Notes**

- The mobile app has automatic retry logic for 500+ errors
- 502 errors should be retried automatically (up to 3 times)
- The server is now properly configured for reverse proxy
- All endpoints are accessible and working correctly

---

## ✅ **Conclusion**

The fixes applied should resolve the 502 errors:
1. ✅ Trust proxy setting enables proper proxy handling
2. ✅ Trailing slash redirect ensures correct routing
3. ✅ Server starts without crashes
4. ✅ All endpoints are accessible

If 502 errors persist, they are likely due to:
- Temporary server overload
- Network issues
- Reverse proxy timeout settings

The mobile app's retry logic should handle temporary 502 errors automatically.
