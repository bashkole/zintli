#!/bin/bash

# Quick endpoint test script
# This script tests basic endpoint accessibility

BASE_URL="${API_URL:-http://localhost:3000}"
echo "Testing endpoints at: $BASE_URL"
echo "=================================="

# Test health endpoint
echo -e "\n1. Testing /health endpoint..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/health"

# Test API docs endpoint
echo -e "\n2. Testing /api-docs endpoint..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api-docs"

# Test auth endpoints (should return 400/401 without proper data, but endpoint should exist)
echo -e "\n3. Testing /api/auth/login endpoint (should return 400/401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{}'

echo -e "\n4. Testing /api/auth/register endpoint (should return 400/401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{}'

# Test protected endpoints (should return 401 without token)
echo -e "\n5. Testing /api/users endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/users"

echo -e "\n6. Testing /api/organizations endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/organizations"

echo -e "\n7. Testing /api/locations endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/locations"

echo -e "\n8. Testing /api/recipes endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/recipes"

echo -e "\n9. Testing /api/roles endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/roles"

echo -e "\n10. Testing /api/suppliers endpoint (should return 401)..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$BASE_URL/api/suppliers"

echo -e "\n=================================="
echo "Endpoint testing complete!"
echo ""
echo "Expected results:"
echo "- /health: 200"
echo "- /api-docs: 200"
echo "- Auth endpoints: 400 or 401 (endpoint exists)"
echo "- Protected endpoints: 401 (authentication required)"
echo ""
echo "If you see 500 errors, there may be issues with the refactored code."
