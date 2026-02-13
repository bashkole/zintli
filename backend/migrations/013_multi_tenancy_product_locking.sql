-- Migration: Multi-tenancy, Product Locking, and Resource Sharing
-- Description: 
--   1. User-Organization many-to-many relationship
--   2. Product locking system
--   3. Multiple barcodes per product
--   4. Unit conversions
--   5. Product change history
--   6. Recipe ingredient usage tracking
--   7. Sub-recipes (recipes as ingredients)
--   8. Supplier type classification
--   9. Organization-specific product variants

-- Run with: psql $DATABASE_URL -f backend/migrations/013_multi_tenancy_product_locking.sql

-- ============================================================================
-- 1. USER-ORGANIZATION MANY-TO-MANY
-- ============================================================================

-- Remove organization_id from users (data will be migrated to junction table)
-- Note: This is a breaking change - existing code must be updated first

CREATE TABLE IF NOT EXISTS user_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(user_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_user_orgs_user_id ON user_organizations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_orgs_org_id ON user_organizations(organization_id);

-- Add is_super_admin to roles for super admin checking
ALTER TABLE roles 
ADD COLUMN IF NOT EXISTS is_super_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================================
-- 2. PRODUCT LOCKING SYSTEM
-- ============================================================================

-- Remove organization_id from products (move to ProductOrganization)
-- Add locking fields (allow NULL for created_by initially, then update)
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS base_unit VARCHAR(50),
ADD COLUMN IF NOT EXISTS is_global BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS locked_by UUID REFERENCES users(id),
ADD COLUMN IF NOT EXISTS locked_reason VARCHAR(500),
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

-- Migrate existing unit to base_unit
UPDATE products SET base_unit = unit WHERE base_unit IS NULL AND unit IS NOT NULL;

-- Set created_by to first admin user or NULL for now
UPDATE products SET created_by = (SELECT id FROM users WHERE email = 'admin@zintli.app' LIMIT 1) WHERE created_by IS NULL;

-- Make base_unit not nullable after migration
ALTER TABLE products ALTER COLUMN base_unit SET NOT NULL;

-- ============================================================================
-- 3. ORGANIZATION-SPECIFIC PRODUCT VARIANTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sku VARCHAR(100),
  barcode VARCHAR(100),
  preferred_unit VARCHAR(50),
  cost_per_pack DECIMAL(10,4),
  pack_unit VARCHAR(50),
  pack_size DECIMAL(12,4),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ,
  UNIQUE(product_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_product_orgs_product_id ON product_organizations(product_id);
CREATE INDEX IF NOT EXISTS idx_product_orgs_org_id ON product_organizations(organization_id);

-- Migrate existing product org relationships
INSERT INTO product_organizations (product_id, organization_id, sku, is_active, created_at)
SELECT id, organization_id, sku, is_active, created_at 
FROM products 
WHERE organization_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 4. MULTIPLE BARCODES PER PRODUCT
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_barcodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  barcode VARCHAR(100) NOT NULL,
  format VARCHAR(20) NOT NULL DEFAULT 'UPC_A' CHECK (format IN ('UPC_A', 'UPC_E', 'EAN_13', 'EAN_8', 'CODE_128', 'CODE_39', 'QR_CODE', 'GS1_128', 'ITF_14')),
  type VARCHAR(20) NOT NULL DEFAULT 'PRIMARY' CHECK (type IN ('PRIMARY', 'SECONDARY', 'CASE', 'PALLET', 'INTERNAL')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, organization_id, barcode)
);

CREATE INDEX IF NOT EXISTS idx_product_barcodes_product_id ON product_barcodes(product_id);
CREATE INDEX IF NOT EXISTS idx_product_barcodes_org_id ON product_barcodes(organization_id);
CREATE INDEX IF NOT EXISTS idx_product_barcodes_barcode ON product_barcodes(barcode);

-- Migrate existing barcodes from extra_data (if any were stored there)
-- Note: This requires knowing the JSON structure used for extra_data

-- ============================================================================
-- 5. UNIT CONVERSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_unit_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  from_unit VARCHAR(50) NOT NULL,
  to_unit VARCHAR(50) NOT NULL,
  factor DECIMAL(12,6) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, organization_id, from_unit, to_unit)
);

CREATE INDEX IF NOT EXISTS idx_product_conversions_product_id ON product_unit_conversions(product_id);

-- ============================================================================
-- 6. PRODUCT CHANGE HISTORY (AUDIT TRAIL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL REFERENCES users(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  field_changed VARCHAR(100) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  reason TEXT,
  ip_address INET
);

CREATE INDEX IF NOT EXISTS idx_product_history_product_id ON product_change_history(product_id);
CREATE INDEX IF NOT EXISTS idx_product_history_changed_at ON product_change_history(changed_at);

-- ============================================================================
-- 7. RECIPE INGREDIENT USAGE TRACKING & SUB-RECIPES
-- ============================================================================

-- Add recipe_type and sub-recipe fields to recipes
ALTER TABLE recipes 
ADD COLUMN IF NOT EXISTS recipe_type VARCHAR(20) NOT NULL DEFAULT 'MENU_ITEM' 
CHECK (recipe_type IN ('BATCH', 'MENU_ITEM', 'PREP'));

ALTER TABLE recipes
ADD COLUMN IF NOT EXISTS is_ingredient BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS yield_quantity DECIMAL(12,4),
ADD COLUMN IF NOT EXISTS yield_unit VARCHAR(50);

CREATE TABLE IF NOT EXISTS recipe_ingredient_usages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  quantity DECIMAL(12,4) NOT NULL,
  unit VARCHAR(50) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(product_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_recipe_usages_product_id ON recipe_ingredient_usages(product_id);
CREATE INDEX IF NOT EXISTS idx_recipe_usages_recipe_id ON recipe_ingredient_usages(recipe_id);

-- New: Sub-recipes (recipes used as ingredients in other recipes)
CREATE TABLE IF NOT EXISTS recipe_sub_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,  -- Parent recipe
  sub_recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,  -- Recipe used as ingredient
  quantity DECIMAL(12,4) NOT NULL,
  unit VARCHAR(50) NOT NULL,
  notes VARCHAR(500),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(recipe_id, sub_recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_sub_recipes_recipe_id ON recipe_sub_recipes(recipe_id);
CREATE INDEX IF NOT EXISTS idx_sub_recipes_sub_recipe_id ON recipe_sub_recipes(sub_recipe_id);

-- ============================================================================
-- 8. SUPPLIER CLASSIFICATION
-- ============================================================================

-- Remove organization_id from suppliers (make global)
-- Add supplier_type and is_global
ALTER TABLE suppliers 
ADD COLUMN IF NOT EXISTS is_global BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS supplier_type VARCHAR(20) NOT NULL DEFAULT 'EXTERNAL' 
CHECK (supplier_type IN ('EXTERNAL', 'INTERNAL', 'CONTRACT'));

-- Update supplier_accounts to include organization_id
ALTER TABLE supplier_accounts 
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);

-- Set default organization_id for existing accounts
UPDATE supplier_accounts 
SET organization_id = (
  SELECT organization_id::uuid FROM locations WHERE id::text = supplier_accounts.location_id::text
)
WHERE organization_id IS NULL;

-- Make organization_id not nullable
ALTER TABLE supplier_accounts ALTER COLUMN organization_id SET NOT NULL;

-- Update unique constraint
ALTER TABLE supplier_accounts 
DROP CONSTRAINT IF EXISTS supplier_accounts_supplier_id_location_id_key;

ALTER TABLE supplier_accounts 
ADD CONSTRAINT supplier_accounts_unique 
UNIQUE (supplier_id, organization_id, location_id);

-- ============================================================================
-- 9. CLEANUP (OPTIONAL - Run after code migration)
-- ============================================================================

-- After all code is updated to use new schema:
-- ALTER TABLE products DROP COLUMN IF EXISTS organization_id;
-- ALTER TABLE products DROP COLUMN IF EXISTS unit;
-- ALTER TABLE users DROP COLUMN IF EXISTS organization_id;
-- ALTER TABLE suppliers DROP COLUMN IF EXISTS organization_id;

-- ============================================================================
-- 10. FUNCTIONS FOR LOCKING LOGIC
-- ============================================================================

-- Function to check if product can be edited
CREATE OR REPLACE FUNCTION can_edit_product(
  p_product_id UUID,
  p_user_id UUID
) RETURNS TABLE(can_edit BOOLEAN, reason VARCHAR) AS $$
DECLARE
  v_is_locked BOOLEAN;
  v_is_super_admin BOOLEAN;
  v_supplier_type VARCHAR;
  v_has_non_batch_usage BOOLEAN;
BEGIN
  -- Get product lock status
  SELECT is_locked INTO v_is_locked 
  FROM products WHERE id = p_product_id;
  
  -- Check if user is super admin
  SELECT r.is_super_admin INTO v_is_super_admin
  FROM users u
  JOIN roles r ON u.role_id = r.id
  WHERE u.id = p_user_id;
  
  -- Super admins can always edit
  IF v_is_super_admin THEN
    RETURN QUERY SELECT TRUE, 'Super admin access'::VARCHAR;
    RETURN;
  END IF;
  
  -- Not locked - can edit
  IF NOT v_is_locked THEN
    RETURN QUERY SELECT TRUE, 'Product not locked'::VARCHAR;
    RETURN;
  END IF;
  
  -- Check if from internal supplier
  SELECT s.supplier_type INTO v_supplier_type
  FROM suppliers s
  JOIN supplier_products sp ON s.id = sp.supplier_id
  WHERE sp.product_id = p_product_id
  LIMIT 1;
  
  IF v_supplier_type = 'INTERNAL' THEN
    RETURN QUERY SELECT TRUE, 'Internal supplier - not shared'::VARCHAR;
    RETURN;
  END IF;
  
  -- Check if only used in batch recipes
  SELECT EXISTS (
    SELECT 1 FROM recipe_ingredient_usages riu
    JOIN recipes r ON riu.recipe_id = r.id
    WHERE riu.product_id = p_product_id 
    AND r.recipe_type != 'BATCH'
    AND riu.is_active = TRUE
  ) INTO v_has_non_batch_usage;
  
  IF NOT v_has_non_batch_usage THEN
    RETURN QUERY SELECT TRUE, 'Only used in batch recipes'::VARCHAR;
    RETURN;
  END IF;
  
  -- Locked and cannot edit
  RETURN QUERY SELECT FALSE, 'Product is locked. Contact super admin for changes.'::VARCHAR;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-lock product based on usage
CREATE OR REPLACE FUNCTION check_and_lock_product(
  p_product_id UUID
) RETURNS VOID AS $$
DECLARE
  v_has_non_batch_usage BOOLEAN;
  v_supplier_type VARCHAR;
BEGIN
  -- Check if used in non-batch recipes
  SELECT EXISTS (
    SELECT 1 FROM recipe_ingredient_usages riu
    JOIN recipes r ON riu.recipe_id = r.id
    WHERE riu.product_id = p_product_id 
    AND r.recipe_type != 'BATCH'
    AND riu.is_active = TRUE
  ) INTO v_has_non_batch_usage;
  
  -- Check supplier type
  SELECT s.supplier_type INTO v_supplier_type
  FROM suppliers s
  JOIN supplier_products sp ON s.id = sp.supplier_id
  WHERE sp.product_id = p_product_id
  LIMIT 1;
  
  -- Lock if: external supplier AND used in non-batch recipes
  IF v_has_non_batch_usage AND (v_supplier_type IS NULL OR v_supplier_type = 'EXTERNAL') THEN
    UPDATE products 
    SET is_locked = TRUE,
        locked_at = NOW()
    WHERE id = p_product_id 
    AND is_locked = FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-lock on recipe ingredient addition
CREATE OR REPLACE FUNCTION trigger_check_product_lock()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM check_and_lock_product(NEW.product_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_product_lock ON recipe_ingredient_usages;
CREATE TRIGGER trg_check_product_lock
  AFTER INSERT OR UPDATE ON recipe_ingredient_usages
  FOR EACH ROW
  EXECUTE FUNCTION trigger_check_product_lock();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

COMMENT ON TABLE user_organizations IS 'Junction table for many-to-many user-organization relationship';
COMMENT ON TABLE product_organizations IS 'Organization-specific product settings and variants';
COMMENT ON TABLE product_barcodes IS 'Multiple barcodes per product with format/type support';
COMMENT ON TABLE product_unit_conversions IS 'Unit conversion factors per product/organization';
COMMENT ON TABLE product_change_history IS 'Audit trail for product changes (especially locked products)';
COMMENT ON TABLE recipe_ingredient_usages IS 'Tracks which recipes use each ingredient for locking decisions';
COMMENT ON TABLE recipe_sub_recipes IS 'Tracks recipes used as ingredients in other recipes (sub-recipes)';
