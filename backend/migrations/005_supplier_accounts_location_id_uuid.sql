-- Align supplier_accounts.location_id with SQLAlchemy model (UUID).
-- Run with: psql $DATABASE_URL -f backend/migrations/005_supplier_accounts_location_id_uuid.sql
-- Safe to run once; idempotent checks avoid errors if already applied.

-- Drop FK if it was added as text (optional from 002 comment)
ALTER TABLE supplier_accounts DROP CONSTRAINT IF EXISTS supplier_accounts_location_id_fkey;

-- Change location_id from TEXT to UUID (requires existing values to be valid UUIDs)
ALTER TABLE supplier_accounts
  ALTER COLUMN location_id TYPE UUID USING location_id::uuid;

-- Add FK to locations only if locations.id is UUID (skip if locations uses TEXT id)
-- DO $$ BEGIN
--   ALTER TABLE supplier_accounts
--     ADD CONSTRAINT supplier_accounts_location_id_fkey
--     FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
-- EXCEPTION WHEN undefined_object OR invalid_foreign_key THEN NULL;
-- END $$;
