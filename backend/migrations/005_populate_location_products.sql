-- Migration: Populate location_products from existing data
-- This links products to locations based on supplier accounts and existing orders

-- =============================================================================
-- Step 1: Populate location_products from products with organization_id
-- These are products that belong to an organization and should be available
-- at all locations in that organization
-- =============================================================================
INSERT INTO location_products (id, location_id, product_id, organization_id, added_by, added_at, is_active, notes)
SELECT 
    gen_random_uuid(),
    loc.id as location_id,
    p.id as product_id,
    p.organization_id,
    p.created_by as added_by,
    NOW() as added_at,
    true as is_active,
    'Auto-populated from existing product data' as notes
FROM products p
JOIN locations loc ON loc.organization_id = p.organization_id
WHERE p.is_active = true
  AND p.organization_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM location_products lp 
      WHERE lp.location_id = loc.id AND lp.product_id = p.id
  );

-- =============================================================================
-- Step 2: Populate from supplier_products linked via supplier_accounts
-- Products from suppliers that have accounts at specific locations
-- =============================================================================
INSERT INTO location_products (id, location_id, product_id, organization_id, added_by, added_at, is_active, notes)
SELECT 
    gen_random_uuid(),
    sa.location_id,
    sp.product_id,
    sa.organization_id,
    (SELECT id FROM users LIMIT 1) as added_by, -- System user or first available
    NOW() as added_at,
    true as is_active,
    'Auto-populated from supplier account linkage' as notes
FROM supplier_products sp
JOIN supplier_accounts sa ON sa.supplier_id = sp.supplier_id
WHERE sp.is_available = true
  AND NOT EXISTS (
      SELECT 1 FROM location_products lp 
      WHERE lp.location_id = sa.location_id AND lp.product_id = sp.product_id
  );

-- =============================================================================
-- Step 3: Populate from order lines (products that have been ordered)
-- These are products that are definitely used at those locations
-- =============================================================================
INSERT INTO location_products (id, location_id, product_id, organization_id, added_by, added_at, is_active, notes)
SELECT 
    gen_random_uuid(),
    o.location_id::varchar,
    ol.product_id,
    o.organization_id,
    o.requested_by as added_by,
    MIN(o.created_at) as added_at,
    true as is_active,
    'Auto-populated from order history' as notes
FROM order_lines ol
JOIN orders o ON o.id = ol.order_id
WHERE o.location_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM location_products lp 
      WHERE lp.location_id = o.location_id::varchar AND lp.product_id = ol.product_id
  )
GROUP BY o.location_id, ol.product_id, o.organization_id, o.requested_by;

-- =============================================================================
-- Step 4: Create a view to help debug what products are available where
-- =============================================================================
CREATE OR REPLACE VIEW location_product_summary AS
SELECT 
    lp.id,
    lp.location_id,
    loc.name as location_name,
    lp.product_id,
    p.name as product_name,
    p.category,
    lp.organization_id,
    org.name as organization_name,
    lp.is_active,
    lp.added_at,
    lp.notes
FROM location_products lp
JOIN locations loc ON loc.id = lp.location_id
JOIN products p ON p.id = lp.product_id
JOIN organizations org ON org.id = lp.organization_id;

-- =============================================================================
-- Step 5: Add comment for documentation
-- =============================================================================
COMMENT ON TABLE location_products IS 'Links products to locations. Populated initially from existing products, supplier accounts, and order history.';

-- Show counts
SELECT 'Location Products Created' as description, COUNT(*) as count FROM location_products;