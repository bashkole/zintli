-- Add color column to suppliers for badge display (hex, e.g. #FF5733).
-- Run with: psql $DATABASE_URL -f backend/migrations/010_suppliers_color.sql

ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS color VARCHAR(7);

COMMENT ON COLUMN suppliers.color IS 'Hex color for supplier badge (e.g. #FF5733), web-safe 255 colors';
