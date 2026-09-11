-- Vendor profile columns referenced by the app (BecomeVendor / VendorDashboard)
-- but never added to the original schema. Safe to re-run.
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS business_type TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS years_in_business INTEGER;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS tax_id TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS website TEXT;
