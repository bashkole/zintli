-- Default system roles used by mobile app (admin, chef, manager, etc.)
-- Run once: psql $DATABASE_URL -f backend/migrations/007_default_system_roles.sql
-- Safe to re-run: only inserts when role (name, organization_id) does not exist.

INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'admin', 'Organization administrator', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'admin' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'chef', 'Chef', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'chef' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'manager', 'Manager', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'manager' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'sous_chef', 'Sous chef', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'sous_chef' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'line_cook', 'Line cook', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'line_cook' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'prep_cook', 'Prep cook', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'prep_cook' AND organization_id IS NULL);
INSERT INTO roles (id, name, description, permissions, is_system_role, organization_id, created_at, updated_at)
SELECT gen_random_uuid(), 'viewer', 'View-only access', '[]', true, NULL, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'viewer' AND organization_id IS NULL);
