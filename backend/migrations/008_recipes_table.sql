-- Create recipes table.
-- Run with: psql $DATABASE_URL -f backend/migrations/008_recipes_table.sql
-- Safe to run multiple times (uses IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  location_id TEXT REFERENCES locations(id) ON DELETE RESTRICT,
  name VARCHAR(255) NOT NULL,
  description VARCHAR(2000),
  ingredients JSONB NOT NULL DEFAULT '[]',
  instructions JSONB NOT NULL DEFAULT '[]',
  servings INTEGER NOT NULL DEFAULT 1,
  prep_time INTEGER,
  cook_time INTEGER,
  difficulty VARCHAR(20),
  tags JSONB NOT NULL DEFAULT '[]',
  is_shared BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 1,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_recipes_organization_id ON recipes(organization_id);
CREATE INDEX IF NOT EXISTS idx_recipes_location_id ON recipes(location_id);
CREATE INDEX IF NOT EXISTS idx_recipes_created_by ON recipes(created_by);
