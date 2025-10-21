-- Fix SupplierAccount table schema by adding missing organization_id column
-- This addresses the error: column cookbook_supplieraccount.organization_id does not exist

-- Check if the column already exists before adding it
DO $$
BEGIN
    -- Add organization_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cookbook_supplieraccount' 
        AND column_name = 'organization_id'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD COLUMN organization_id INTEGER NULL;
        
        -- Add foreign key constraint
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT cookbook_supplieraccount_organization_id_fk 
        FOREIGN KEY (organization_id) REFERENCES cookbook_organization(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added organization_id column to cookbook_supplieraccount';
    ELSE
        RAISE NOTICE 'organization_id column already exists in cookbook_supplieraccount';
    END IF;
    
    -- Add site_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cookbook_supplieraccount' 
        AND column_name = 'site_id'
    ) THEN
        ALTER TABLE cookbook_supplieraccount 
        ADD COLUMN site_id INTEGER NULL;
        
        -- Add foreign key constraint
        ALTER TABLE cookbook_supplieraccount 
        ADD CONSTRAINT cookbook_supplieraccount_site_id_fk 
        FOREIGN KEY (site_id) REFERENCES cookbook_site(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added site_id column to cookbook_supplieraccount';
    ELSE
        RAISE NOTICE 'site_id column already exists in cookbook_supplieraccount';
    END IF;
END $$;
