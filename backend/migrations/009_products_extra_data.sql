-- Add extra_data JSONB to products for barcode, variants, nutritional info, conversion, etc.
-- Run with: psql $DATABASE_URL -f backend/migrations/009_products_extra_data.sql

ALTER TABLE products ADD COLUMN IF NOT EXISTS extra_data JSONB;

COMMENT ON COLUMN products.extra_data IS 'Optional: barcode, tax_type, upc, package_variants, unit_equivalency, nutritional_info, pack_size, cost_per_pack, pack_unit, preferred_unit';
