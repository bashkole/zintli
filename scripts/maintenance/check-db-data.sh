#!/bin/bash
# Script to check if suppliers and ingredients exist in the database

echo "=========================================="
echo "Database Data Check"
echo "=========================================="
echo ""

# Check if we can connect to the database
echo "1. Checking database connection..."
echo ""

# Check suppliers (supermarkets)
echo "2. Checking Suppliers (cookbook_supermarket table):"
echo "   SELECT id, name, space_id FROM cookbook_supermarket ORDER BY id;"
echo ""

# Check ingredients (food)
echo "3. Checking Ingredients (cookbook_food table):"
echo "   SELECT id, name, space_id FROM cookbook_food ORDER BY id;"
echo ""

# Check spaces
echo "4. Checking Spaces (organizations):"
echo "   SELECT id, name FROM cookbook_space ORDER BY id;"
echo ""

# Check user spaces
echo "5. Checking User Spaces (active spaces):"
echo "   SELECT us.id, u.username, s.name as space_name, us.active FROM cookbook_userspace us JOIN auth_user u ON us.user_id = u.id JOIN cookbook_space s ON us.space_id = s.id WHERE us.active = true;"
echo ""

echo "=========================================="
echo "To run these queries, use:"
echo "docker-compose exec db psql -U djangouser -d djangodb -c \"<query>\""
echo "=========================================="

