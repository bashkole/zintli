#!/usr/bin/env bash
# Test FastAPI web backend endpoints with curl.
# Usage: ZINTLI_EMAIL=user@example.com ZINTLI_PASSWORD=secret ./test-web-endpoints.sh
#   or: ./test-web-endpoints.sh user@example.com secret
# Backend must be running (e.g. docker-compose up backend, or uvicorn on port 8000).

set -e
BASE_URL="${BASE_URL:-http://localhost:8018}"
API="${BASE_URL}/api/v1"
EMAIL="${ZINTLI_EMAIL:-$1}"
PASSWORD="${ZINTLI_PASSWORD:-$2}"

if [ -z "$EMAIL" ] || [ -z "$PASSWORD" ]; then
  echo "Usage: ZINTLI_EMAIL=... ZINTLI_PASSWORD=... $0"
  echo "   or: $0 user@example.com password"
  echo "Backend: $BASE_URL"
  exit 1
fi

echo "Testing FastAPI backend at $BASE_URL"
echo "========================================"

# 0. Pre-check health
HEALTH_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/health" 2>/dev/null || echo "000")
if [ "$HEALTH_CODE" != "200" ]; then
  echo "Pre-check: GET /health returned HTTP $HEALTH_CODE (expected 200)."
  echo "Ensure the FastAPI backend is running (e.g. docker-compose up backend, or uvicorn on port 8018)."
  echo "Override with: BASE_URL=http://your-host:8018 $0 ..."
  exit 1
fi

# 1. Health (no auth)
echo -e "\n[1] GET /health"
curl -s -w "\nHTTP %{http_code}\n" "$BASE_URL/health" | tail -2

# 2. Login
echo -e "\n[2] POST /api/v1/auth/login"
LOGIN_RESP=$(curl -s -w "\n%{http_code}" -X POST "$API/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
HTTP_CODE=$(echo "$LOGIN_RESP" | tail -1)
BODY=$(echo "$LOGIN_RESP" | sed '$d')
echo "HTTP $HTTP_CODE"
if [ "$HTTP_CODE" != "200" ]; then
  echo "$BODY" | head -5
  echo "Login failed. Check credentials and that backend has this user."
  exit 2
fi
TOKEN=$(echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tokens',{}).get('accessToken',''))" 2>/dev/null || true)
if [ -z "$TOKEN" ]; then
  TOKEN=$(echo "$BODY" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
fi
if [ -z "$TOKEN" ]; then
  echo "Could not extract accessToken from login response."
  echo "$BODY" | head -3
  exit 3
fi
echo "Token obtained (length ${#TOKEN})"

# 3. Auth me
echo -e "\n[3] GET /api/v1/auth/me"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/auth/me" | tail -2

# 4. Dashboard counts
echo -e "\n[4] GET /api/v1/dashboard/counts"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/dashboard/counts" | tail -2

# 5. Reports types
echo -e "\n[5] GET /api/v1/reports/types"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/reports/types" | tail -2

# 6. Reports summary
echo -e "\n[6] GET /api/v1/reports/summary"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/reports/summary" | tail -2

# 7. Reports orders-summary
echo -e "\n[7] GET /api/v1/reports/orders-summary"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/reports/orders-summary" | tail -2

# 8. Users list
echo -e "\n[8] GET /api/v1/users"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/users?limit=2" | tail -2

# 9. Users roles
echo -e "\n[9] GET /api/v1/users/roles"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/users/roles" | tail -2

# 10. Users locations
echo -e "\n[10] GET /api/v1/users/locations"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/users/locations" | tail -2

# 11. Ingredients list
echo -e "\n[11] GET /api/v1/ingredients"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/ingredients?limit=2" | tail -2

# 12. Ingredients units
echo -e "\n[12] GET /api/v1/ingredients/units"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/ingredients/units" | tail -2

# 13. Recipes list
echo -e "\n[13] GET /api/v1/recipes"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/recipes?limit=2" | tail -2

# 14. Shopping lists
echo -e "\n[14] GET /api/v1/shopping-lists"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/shopping-lists?limit=2" | tail -2

# 15. Suppliers list
echo -e "\n[15] GET /api/v1/suppliers"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/suppliers?limit=2" | tail -2

# 16. Orders list
echo -e "\n[16] GET /api/v1/orders"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/orders?limit=2" | tail -2

# 17. Settings organization
echo -e "\n[17] GET /api/v1/settings/organization"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/settings/organization" | tail -2

# 18. Settings profile
echo -e "\n[18] GET /api/v1/settings/profile"
curl -s -w "\nHTTP %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$API/settings/profile" | tail -2

echo -e "\n========================================"
echo "Done. All requests sent (check HTTP codes above)."
