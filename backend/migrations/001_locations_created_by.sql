-- Add created_by to locations if missing (e.g. table created without it).
-- Run with: psql $DATABASE_URL -f backend/migrations/001_locations_created_by.sql

ALTER TABLE locations
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE RESTRICT;

COMMENT ON COLUMN locations.created_by IS 'User who created this location (nullable for existing rows).';
