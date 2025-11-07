-- SQL queries to check if suppliers and ingredients exist in the database

-- 1. Check all suppliers (supermarkets)
SELECT 
    id, 
    name, 
    space_id,
    created_at
FROM cookbook_supermarket 
ORDER BY id;

-- 2. Check all ingredients (food)
SELECT 
    id, 
    name, 
    space_id,
    created_at
FROM cookbook_food 
ORDER BY id;

-- 3. Check spaces (organizations)
SELECT 
    id, 
    name,
    created_at
FROM cookbook_space 
ORDER BY id;

-- 4. Check user spaces (to see which space is active for users)
SELECT 
    us.id,
    u.username,
    s.name as space_name,
    us.active,
    us.created_at
FROM cookbook_userspace us
JOIN auth_user u ON us.user_id = u.id
JOIN cookbook_space s ON us.space_id = s.id
ORDER BY us.active DESC, u.username;

-- 5. Count summary
SELECT 
    'Suppliers' as table_name,
    COUNT(*) as count
FROM cookbook_supermarket
UNION ALL
SELECT 
    'Ingredients',
    COUNT(*)
FROM cookbook_food
UNION ALL
SELECT 
    'Spaces',
    COUNT(*)
FROM cookbook_space
UNION ALL
SELECT 
    'Active User Spaces',
    COUNT(*)
FROM cookbook_userspace
WHERE active = true;

