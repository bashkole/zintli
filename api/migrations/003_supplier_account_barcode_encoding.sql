-- Add barcode encoding to supplier_accounts (EAN13, EAN8, CODE128)
ALTER TABLE supplier_accounts
ADD COLUMN IF NOT EXISTS barcode_encoding VARCHAR(20) DEFAULT 'CODE128';

COMMENT ON COLUMN supplier_accounts.barcode_encoding IS 'Barcode format for account number: EAN13, EAN8, or CODE128';
