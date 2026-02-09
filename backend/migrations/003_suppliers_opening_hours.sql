-- Add opening_hours JSONB to suppliers (e.g. {"monday": {"open": "08:00", "close": "17:00"}, ...}).
-- Run with: psql $DATABASE_URL -f backend/migrations/003_suppliers_opening_hours.sql

ALTER TABLE suppliers
ADD COLUMN IF NOT EXISTS opening_hours JSONB;

COMMENT ON COLUMN suppliers.opening_hours IS 'Opening hours by day: {"monday": {"open": "08:00", "close": "17:00"}, ...}';
