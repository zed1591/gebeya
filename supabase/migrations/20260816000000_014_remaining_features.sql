-- Remaining marketplace features (code-only): support tickets, product
-- variants, bundles, and inventory history tracking.

-- ────────────────────────────────────────────────────────────────────
-- 1. Support / help-desk tickets
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'pending', 'resolved', 'closed')),
  priority TEXT NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  admin_reply TEXT,
  replied_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);

-- ────────────────────────────────────────────────────────────────────
-- 2. Product variants (size / color / etc.)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Option',   -- e.g. "Size"
  value TEXT NOT NULL,                    -- e.g. "Large"
  price_delta NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  sku TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);

ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS variant_label TEXT;
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2);

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_label TEXT;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2);

-- ────────────────────────────────────────────────────────────────────
-- 3. Bundles / deals
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bundles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  product_ids UUID[] NOT NULL DEFAULT '{}',
  discount_type TEXT NOT NULL DEFAULT 'percent'
    CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bundles_active ON bundles(active);

-- ────────────────────────────────────────────────────────────────────
-- 4. Inventory history (stock movement log)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT 'adjustment',
  remaining_stock INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_history_product ON inventory_history(product_id, created_at DESC);

-- ────────────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────────────
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tickets_select_own" ON support_tickets FOR SELECT TO authenticated USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);
CREATE POLICY "tickets_insert_own" ON support_tickets FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tickets_admin_all" ON support_tickets FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

-- Variants: public read; vendors manage their own product's variants.
CREATE POLICY "variants_select_public" ON product_variants FOR SELECT TO authenticated USING (true);
CREATE POLICY "variants_vendor_all" ON product_variants FOR ALL TO authenticated USING (
  product_id IN (SELECT id FROM products WHERE vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid()))
);
CREATE POLICY "variants_admin_all" ON product_variants FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

CREATE POLICY "bundles_select_active" ON bundles FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "bundles_admin_all" ON bundles FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

CREATE POLICY "inventory_admin_all" ON inventory_history FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);
CREATE POLICY "inventory_vendor_read" ON inventory_history FOR SELECT TO authenticated USING (
  product_id IN (SELECT id FROM products WHERE vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid()))
);

-- ────────────────────────────────────────────────────────────────────
-- Helpers (SECURITY DEFINER)
-- ────────────────────────────────────────────────────────────────────
-- Log a stock movement and return the remaining stock.
CREATE OR REPLACE FUNCTION public.record_inventory_change(
  p_product_id uuid, p_change integer, p_reason text DEFAULT 'adjustment'
) RETURNS integer AS $$
DECLARE v_remaining integer;
BEGIN
  UPDATE products SET stock = stock + p_change WHERE id = p_product_id
  RETURNING stock INTO v_remaining;
  INSERT INTO inventory_history (product_id, change, reason, remaining_stock)
  VALUES (p_product_id, p_change, p_reason, v_remaining);
  RETURN v_remaining;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Replace the legacy stock decrement so every change is audited.
CREATE OR REPLACE FUNCTION public.decrement_stock(p_product_id uuid, p_quantity integer)
RETURNS boolean AS $$
DECLARE v_remaining integer;
BEGIN
  UPDATE products SET stock = stock - p_quantity WHERE id = p_product_id AND stock >= p_quantity;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT stock INTO v_remaining FROM products WHERE id = p_product_id;
  INSERT INTO inventory_history (product_id, change, reason, remaining_stock)
  VALUES (p_product_id, -p_quantity, 'order', v_remaining);
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.increment_stock(p_product_id uuid, p_quantity integer)
RETURNS void AS $$
DECLARE v_remaining integer;
BEGIN
  UPDATE products SET stock = stock + p_quantity WHERE id = p_product_id;
  SELECT stock INTO v_remaining FROM products WHERE id = p_product_id;
  INSERT INTO inventory_history (product_id, change, reason, remaining_stock)
  VALUES (p_product_id, p_quantity, 'restock', v_remaining);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a support ticket.
CREATE OR REPLACE FUNCTION public.create_support_ticket(p_subject text, p_message text)
RETURNS uuid AS $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO support_tickets (user_id, subject, message) VALUES (auth.uid(), p_subject, p_message)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin reply to a ticket.
CREATE OR REPLACE FUNCTION public.reply_support_ticket(p_ticket_id uuid, p_reply text, p_status text DEFAULT 'resolved')
RETURNS void AS $$
BEGIN
  UPDATE support_tickets
  SET admin_reply = p_reply, status = p_status, replied_by = auth.uid(), updated_at = now()
  WHERE id = p_ticket_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────
-- Grants
-- ────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.record_inventory_change(uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_support_ticket(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reply_support_ticket(uuid, text, text) TO authenticated;
GRANT ALL ON TABLE support_tickets TO authenticated;
GRANT ALL ON TABLE product_variants TO authenticated;
GRANT ALL ON TABLE bundles TO authenticated;
GRANT ALL ON TABLE inventory_history TO authenticated;
