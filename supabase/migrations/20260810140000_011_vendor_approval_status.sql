-- Vendor approval status tracking and RLS fixes

-- Add status columns
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'));
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Update existing vendors
UPDATE vendors SET status = CASE WHEN is_approved THEN 'approved' ELSE 'pending' END WHERE status IS NULL;

-- Drop old vendor write policies and recreate with approval check
DROP POLICY IF EXISTS "vendors_own" ON vendors;
DROP POLICY IF EXISTS "products_vendor_write" ON products;

CREATE POLICY "vendors_own_read" ON vendors FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "vendors_own_update" ON vendors FOR UPDATE
  TO authenticated USING (user_id = auth.uid() AND is_approved = true AND status = 'approved')
  WITH CHECK (user_id = auth.uid() AND is_approved = true AND status = 'approved');

CREATE POLICY "products_vendor_write" ON products FOR ALL
  TO authenticated USING (
    vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid() AND is_approved = true AND status = 'approved')
    OR EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );