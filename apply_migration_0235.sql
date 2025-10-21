-- Apply migration 0235: Add organization and site fields to SupplierAccount
-- This script handles the database schema changes needed for the SupplierAccount model

BEGIN;

-- Step 1: Create Organization table if it doesn't exist
CREATE TABLE IF NOT EXISTS cookbook_organization (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by_id INTEGER REFERENCES auth_user(id) ON DELETE SET NULL
);

-- Step 2: Create Site table if it doesn't exist
CREATE TABLE IF NOT EXISTS cookbook_site (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER NOT NULL REFERENCES cookbook_organization(id) ON DELETE CASCADE,
    space_id INTEGER REFERENCES cookbook_space(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) NOT NULL,
    region VARCHAR(100),
    address TEXT,
    tax_region_id INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by_id INTEGER REFERENCES auth_user(id) ON DELETE SET NULL
);

-- Step 3: Add organization_id column to SupplierAccount if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cookbook_supplieraccount' 
        AND column_name = 'organization_id'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD COLUMN organization_id INTEGER;
        
        RAISE NOTICE 'Added organization_id column to cookbook_supplieraccount';
    ELSE
        RAISE NOTICE 'organization_id column already exists in cookbook_supplieraccount';
    END IF;
END $$;

-- Step 4: Add site_id column to SupplierAccount if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cookbook_supplieraccount' 
        AND column_name = 'site_id'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD COLUMN site_id INTEGER;
        
        RAISE NOTICE 'Added site_id column to cookbook_supplieraccount';
    ELSE
        RAISE NOTICE 'site_id column already exists in cookbook_supplieraccount';
    END IF;
END $$;

-- Step 5: Create a default organization if none exists
DO $$
DECLARE
    default_org_id INTEGER;
    first_space_id INTEGER;
    first_user_id INTEGER;
BEGIN
    -- Check if any organizations exist
    IF NOT EXISTS (SELECT 1 FROM cookbook_organization LIMIT 1) THEN
        -- Get the first space and user
        SELECT id INTO first_space_id FROM cookbook_space ORDER BY id LIMIT 1;
        SELECT id INTO first_user_id FROM auth_user ORDER BY id LIMIT 1;
        
        -- Create default organization
        INSERT INTO cookbook_organization (name, description, is_active, created_at, created_by_id)
        VALUES ('Default Organization', 'Default organization for existing data', TRUE, NOW(), first_user_id)
        RETURNING id INTO default_org_id;
        
        RAISE NOTICE 'Created default organization with ID: %', default_org_id;
        
        -- Update existing SupplierAccounts to use the default organization
        UPDATE cookbook_supplieraccount 
        SET organization_id = default_org_id 
        WHERE organization_id IS NULL;
        
        RAISE NOTICE 'Updated existing SupplierAccounts to use default organization';
        
        -- Link the default organization to the first space
        IF first_space_id IS NOT NULL THEN
            UPDATE cookbook_space 
            SET organization_id = default_org_id 
            WHERE id = first_space_id AND organization_id IS NULL;
            
            RAISE NOTICE 'Linked default organization to space ID: %', first_space_id;
        END IF;
    ELSE
        RAISE NOTICE 'Organizations already exist, skipping default organization creation';
    END IF;
END $$;

-- Step 6: Add foreign key constraints
DO $$
BEGIN
    -- Add organization foreign key constraint if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'cookbook_supplieraccount_organization_id_fk'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT cookbook_supplieraccount_organization_id_fk 
        FOREIGN KEY (organization_id) REFERENCES cookbook_organization(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added organization foreign key constraint';
    ELSE
        RAISE NOTICE 'Organization foreign key constraint already exists';
    END IF;
    
    -- Add site foreign key constraint if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'cookbook_supplieraccount_site_id_fk'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT cookbook_supplieraccount_site_id_fk 
        FOREIGN KEY (site_id) REFERENCES cookbook_site(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added site foreign key constraint';
    ELSE
        RAISE NOTICE 'Site foreign key constraint already exists';
    END IF;
END $$;

-- Step 7: Add unique constraints
DO $$
BEGIN
    -- Add unique constraint for organization + supermarket + account_number if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'unique_account_per_supplier_org'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT unique_account_per_supplier_org 
        UNIQUE (organization_id, supermarket_id, account_number);
        
        RAISE NOTICE 'Added unique constraint for organization + supermarket + account_number';
    ELSE
        RAISE NOTICE 'Unique constraint for organization + supermarket + account_number already exists';
    END IF;
    
    -- Add unique constraint for site + supermarket + account_number if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'unique_account_per_supplier_site'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT unique_account_per_supplier_site 
        UNIQUE (site_id, supermarket_id, account_number);
        
        RAISE NOTICE 'Added unique constraint for site + supermarket + account_number';
    ELSE
        RAISE NOTICE 'Unique constraint for site + supermarket + account_number already exists';
    END IF;
END $$;

-- Step 8: Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_supplieraccount_organization_id ON cookbook_supplieraccount(organization_id);
CREATE INDEX IF NOT EXISTS idx_supplieraccount_site_id ON cookbook_supplieraccount(site_id);
CREATE INDEX IF NOT EXISTS idx_organization_name ON cookbook_organization(name);
CREATE INDEX IF NOT EXISTS idx_site_organization_id ON cookbook_site(organization_id);
CREATE INDEX IF NOT EXISTS idx_site_country ON cookbook_site(country);

COMMIT;

-- Verify the migration
SELECT 
    'Migration completed successfully' as status,
    (SELECT COUNT(*) FROM cookbook_organization) as organizations_count,
    (SELECT COUNT(*) FROM cookbook_site) as sites_count,
    (SELECT COUNT(*) FROM cookbook_supplieraccount WHERE organization_id IS NOT NULL) as supplier_accounts_with_org;
