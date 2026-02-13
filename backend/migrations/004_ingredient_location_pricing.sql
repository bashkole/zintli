-- Migration: Ingredient Location & Pricing Model
-- Adds location-based ingredient allocation and location-specific pricing

-- =============================================================================
-- STEP 1: Create location_products table
-- Links products to specific locations within an organization
-- =============================================================================
CREATE TABLE IF NOT EXISTS location_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id VARCHAR(36) NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    added_by UUID REFERENCES users(id) ON DELETE SET NULL,
    added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    is_active BOOLEAN NOT NULL DEFAULT true,
    notes TEXT,
    UNIQUE(location_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_location_products_location_id ON location_products(location_id);
CREATE INDEX IF NOT EXISTS idx_location_products_product_id ON location_products(product_id);
CREATE INDEX IF NOT EXISTS idx_location_products_organization_id ON location_products(organization_id);
CREATE INDEX IF NOT EXISTS idx_location_products_is_active ON location_products(is_active) WHERE is_active = true;

-- =============================================================================
-- STEP 2: Create supplier_product_pricings table
-- Location-specific pricing with history tracking
-- =============================================================================
CREATE TABLE IF NOT EXISTS supplier_product_pricings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id VARCHAR(36) REFERENCES locations(id) ON DELETE CASCADE,
    price NUMERIC(10, 4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 4) NOT NULL,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
    effective_until TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    source_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL', -- MANUAL, ORDER, CONTRACT, PROMO
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_supplier_pricings_supplier_id ON supplier_product_pricings(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_pricings_product_id ON supplier_product_pricings(product_id);
CREATE INDEX IF NOT EXISTS idx_supplier_pricings_location_id ON supplier_product_pricings(location_id);
CREATE INDEX IF NOT EXISTS idx_supplier_pricings_active_date ON supplier_product_pricings(supplier_id, product_id, location_id, effective_from, effective_until) 
    WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_supplier_pricings_source_type ON supplier_product_pricings(source_type);

-- =============================================================================
-- STEP 3: Add unique constraint to product_barcodes (after deduplication)
-- =============================================================================
-- NOTE: Run deduplication script before applying this constraint
-- ALTER TABLE product_barcodes ADD CONSTRAINT uq_product_barcodes_barcode UNIQUE (barcode);

-- =============================================================================
-- STEP 4: Create view for current pricing per location
-- =============================================================================
CREATE OR REPLACE VIEW current_location_pricing AS
SELECT DISTINCT ON (supplier_id, product_id, location_id)
    id,
    supplier_id,
    product_id,
    location_id,
    price,
    unit,
    quantity,
    unit_price,
    effective_from,
    source_type,
    created_by,
    created_at
FROM supplier_product_pricings
WHERE is_active = true
  AND (effective_until IS NULL OR effective_until > now())
ORDER BY supplier_id, product_id, location_id, effective_from DESC;

-- =============================================================================
-- STEP 5: Create function to auto-expire previous pricing on insert
-- =============================================================================
CREATE OR REPLACE FUNCTION expire_previous_pricing()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE supplier_product_pricings
    SET effective_until = NEW.effective_from,
        is_active = false,
        updated_at = now()
    WHERE supplier_id = NEW.supplier_id
      AND product_id = NEW.product_id
      AND location_id IS NOT DISTINCT FROM NEW.location_id
      AND id != NEW.id
      AND is_active = true
      AND (effective_until IS NULL OR effective_until > NEW.effective_from);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expire_previous_pricing
    AFTER INSERT ON supplier_product_pricings
    FOR EACH ROW
    EXECUTE FUNCTION expire_previous_pricing();

-- =============================================================================
-- STEP 6: Add comments for documentation
-- =============================================================================
COMMENT ON TABLE location_products IS 'Links products to specific locations within an organization. Locations start empty and products are allocated from the global pool.';
COMMENT ON TABLE supplier_product_pricings IS 'Location-specific supplier pricing with full history tracking. Supports manual updates, order-based updates, and promotional pricing.';
COMMENT ON COLUMN supplier_product_pricings.location_id IS 'NULL for global pricing applicable to all locations, specific location_id for location-specific pricing';