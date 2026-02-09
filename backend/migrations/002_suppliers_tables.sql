-- Create suppliers and supplier_accounts if missing (e.g. backend DB never ran Prisma migrations).
-- Run with: psql $DATABASE_URL -f backend/migrations/002_suppliers_tables.sql
-- Safe to run multiple times (uses IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  address JSONB,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes VARCHAR(2000),
  description VARCHAR(2000),
  logo_uri VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- location_id: use TEXT if locations.id is text (Django/legacy), else UUID to match Prisma
CREATE TABLE IF NOT EXISTS supplier_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  location_id TEXT NOT NULL,
  account_number VARCHAR(100),
  credit_terms VARCHAR(255),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ,
  UNIQUE(supplier_id, location_id)
);
-- Optional: add FK if locations.id is UUID: ALTER TABLE supplier_accounts ADD CONSTRAINT supplier_accounts_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_suppliers_organization_id ON suppliers(organization_id);
CREATE INDEX IF NOT EXISTS idx_supplier_accounts_supplier_id ON supplier_accounts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_accounts_location_id ON supplier_accounts(location_id);
