-- Migration: Unique product name per organization in ingredient pool
-- Ensures one listing per ingredient: same (organization_id, name) cannot have
-- multiple active products. Multiple barcodes/suppliers attach to that single product.
--
-- Run with: psql $DATABASE_URL -f backend/migrations/014_products_unique_name_per_org.sql

-- Org-scoped: one active product per (organization_id, lower(name))
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_org_name_active
ON products (organization_id, lower(name))
WHERE organization_id IS NOT NULL AND is_active = true;

-- Global products: one active product per lower(name)
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_global_name_active
ON products (lower(name))
WHERE organization_id IS NULL AND is_active = true;

COMMENT ON INDEX uq_products_org_name_active IS 'Ingredient pool: one product per (org, name)';
COMMENT ON INDEX uq_products_global_name_active IS 'Ingredient pool: one global product per name';
