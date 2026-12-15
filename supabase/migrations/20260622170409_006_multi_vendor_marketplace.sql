-- Multi-vendor marketplace schema

-- Vendors table
CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  shop_slug TEXT UNIQUE NOT NULL,
  description TEXT,
  logo_url TEXT,
  banner_url TEXT,
  location TEXT,
  city TEXT DEFAULT 'Addis Ababa',
  phone TEXT,
  email TEXT,
  is_approved BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  commission_rate DECIMAL(5,2) DEFAULT 10.00, -- 10% platform fee
  total_sales DECIMAL(12,2) DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add vendor_id to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL;

-- Vendor payouts
CREATE TABLE vendor_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  payment_method TEXT,
  payment_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- Vendor bank details
CREATE TABLE vendor_bank_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID UNIQUE NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  bank_name TEXT,
  account_name TEXT,
  account_number TEXT,
  mobile_money_provider TEXT, -- Telebirr, CBE Birr, M-PESA
  mobile_money_number TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Update orders to track vendor earnings
ALTER TABLE orders ADD COLUMN IF NOT EXISTS vendor_earnings DECIMAL(12,2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS platform_fee DECIMAL(12,2) DEFAULT 0;

-- RLS Policies for vendors
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vendors_select_public" ON vendors FOR SELECT
  TO public USING (is_approved = true);

CREATE POLICY "vendors_own" ON vendors FOR ALL
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "vendors_admin" ON vendors FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- Vendor payouts policies
ALTER TABLE vendor_payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vendor_payouts_own" ON vendor_payouts FOR SELECT
  TO authenticated USING (
    vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid())
  );

-- Vendor bank details policies
ALTER TABLE vendor_bank_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vendor_bank_own" ON vendor_bank_details FOR ALL
  TO authenticated USING (
    vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid())
  );

-- Update products policies to include vendor ownership
CREATE POLICY "products_vendor_write" ON products FOR ALL
  TO authenticated USING (
    vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- Assign some products to a default vendor for demo
INSERT INTO vendors (user_id, shop_name, shop_slug, description, location, is_approved, rating, review_count)
SELECT 
  (SELECT id FROM auth.users LIMIT 1),
  'Addis Roasters',
  'addis-roasters',
  'Premium Ethiopian coffee roasters since 2015',
  'Addis Ababa',
  true,
  4.8,
  156
WHERE EXISTS (SELECT 1 FROM auth.users)
  AND NOT EXISTS (SELECT 1 FROM vendors);

-- Create default vendors
INSERT INTO vendors (user_id, shop_name, shop_slug, description, location, is_approved, rating, review_count)
SELECT 
  (SELECT id FROM auth.users LIMIT 1),
  'Tibeb Textiles',
  'tibeb-textiles',
  'Traditional handwoven Ethiopian textiles',
  'Bahir Dar',
  true,
  4.9,
  89
WHERE EXISTS (SELECT 1 FROM auth.users)
  AND NOT EXISTS (SELECT 1 FROM vendors WHERE shop_slug = 'tibeb-textiles');

INSERT INTO vendors (user_id, shop_name, shop_slug, description, location, is_approved, rating, review_count)
SELECT 
  (SELECT id FROM auth.users LIMIT 1),
  'Habesha Crafts',
  'habesha-crafts',
  'Authentic Ethiopian handicrafts and jewelry',
  'Gondar',
  true,
  4.7,
  234
WHERE EXISTS (SELECT 1 FROM auth.users)
  AND NOT EXISTS (SELECT 1 FROM vendors WHERE shop_slug = 'habesha-crafts');

-- Assign products to vendors
UPDATE products SET vendor_id = (SELECT id FROM vendors WHERE shop_slug = 'addis-roasters' LIMIT 1)
WHERE category_id = (SELECT id FROM categories WHERE name = 'Coffee');

UPDATE products SET vendor_id = (SELECT id FROM vendors WHERE shop_slug = 'tibeb-textiles' LIMIT 1)
WHERE category_id = (SELECT id FROM categories WHERE name = 'Traditional Clothing');

UPDATE products SET vendor_id = (SELECT id FROM vendors WHERE shop_slug = 'habesha-crafts' LIMIT 1)
WHERE category_id IN (SELECT id FROM categories WHERE name IN ('Handicrafts', 'Jewelry', 'Musical Instruments'));

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER vendors_updated_at
  BEFORE UPDATE ON vendors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
