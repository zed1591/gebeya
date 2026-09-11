-- Missing features: payments, notifications, vendor earnings/payouts,
-- rate limiting, and an atomic stock-decrement helper.

-- ────────────────────────────────────────────────────────────────────
-- 1. Payments
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('telebirr','cbebirr','mpesa','cod','card')),
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','completed','failed','refunded','cancelled')),
  provider_reference TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending'
  CHECK (payment_status IN ('pending','processing','completed','failed','refunded','cod'));

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);

-- ────────────────────────────────────────────────────────────────────
-- 2. Notifications (in-app)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  body TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read, created_at DESC);

-- ────────────────────────────────────────────────────────────────────
-- 3. Vendor earnings ledger
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendor_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'earned' CHECK (status IN ('earned','paid')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_ledger_vendor ON vendor_ledger(vendor_id, status);

-- ────────────────────────────────────────────────────────────────────
-- 4. Auth / action rate limiting
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS auth_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,          -- email address or client key
  attempt_type TEXT NOT NULL,        -- login / signup / checkout / review
  success BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_attempts_lookup ON auth_attempts(identifier, attempt_type, created_at DESC);

-- ────────────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────────────
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments_select_own" ON payments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "payments_insert_own" ON payments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "payments_admin_all" ON payments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

CREATE POLICY "notifications_select_own" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "notifications_insert_own" ON notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "ledger_select_own" ON vendor_ledger FOR SELECT TO authenticated USING (
  vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid())
);
CREATE POLICY "ledger_admin_all" ON vendor_ledger FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

-- No direct table access; all reads/writes go through SECURITY DEFINER functions.
CREATE POLICY "auth_attempts_no_direct_access" ON auth_attempts FOR ALL USING (false);

-- Vendors may insert/update their own payout requests; admins manage all.
DROP POLICY IF EXISTS "vendor_payouts_own" ON vendor_payouts;
CREATE POLICY "vendor_payouts_own" ON vendor_payouts FOR ALL TO authenticated
  USING (vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid()))
  WITH CHECK (vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid()));

CREATE POLICY "vendor_payouts_admin" ON vendor_payouts FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

-- ────────────────────────────────────────────────────────────────────
-- Helpers (SECURITY DEFINER so clients can safely mutate)
-- ────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.notify_user(p_user_id uuid, p_type text, p_title text, p_body text)
RETURNS void AS $$
BEGIN
  INSERT INTO notifications (user_id, type, title, body)
  VALUES (p_user_id, p_type, p_title, p_body);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomically decrement stock; returns false if insufficient stock.
CREATE OR REPLACE FUNCTION public.decrement_stock(p_product_id uuid, p_quantity integer)
RETURNS boolean AS $$
BEGIN
  UPDATE products SET stock = stock - p_quantity
  WHERE id = p_product_id AND stock >= p_quantity;
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Rollback helper (used if order creation fails after stock was decremented).
CREATE OR REPLACE FUNCTION public.increment_stock(p_product_id uuid, p_quantity integer)
RETURNS void AS $$
BEGIN
  UPDATE products SET stock = stock + p_quantity WHERE id = p_product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record a payment for an order and update the order's payment_status.
CREATE OR REPLACE FUNCTION public.record_payment(
  p_order_id uuid,
  p_method text,
  p_amount numeric,
  p_status text DEFAULT 'pending',
  p_provider_ref text DEFAULT NULL,
  p_metadata jsonb DEFAULT NULL
) RETURNS uuid AS $$
DECLARE v_payment_id uuid; v_user uuid;
BEGIN
  SELECT user_id INTO v_user FROM orders WHERE id = p_order_id;
  INSERT INTO payments (order_id, user_id, method, amount, status, provider_reference, metadata)
  VALUES (p_order_id, v_user, p_method, p_amount, p_status, p_provider_ref, p_metadata)
  RETURNING id INTO v_payment_id;

  UPDATE orders SET payment_status = p_status WHERE id = p_order_id;
  RETURN v_payment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.complete_payment(
  p_order_id uuid,
  p_provider_ref text DEFAULT NULL
) RETURNS void AS $$
BEGIN
  UPDATE payments SET status = 'completed', provider_reference = COALESCE(p_provider_ref, provider_reference), updated_at = now()
  WHERE order_id = p_order_id AND status = 'pending';
  UPDATE orders SET payment_status = 'completed' WHERE id = p_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.fail_payment(p_order_id uuid, p_provider_ref text DEFAULT NULL)
RETURNS void AS $$
BEGIN
  UPDATE payments SET status = 'failed', provider_reference = COALESCE(p_provider_ref, provider_reference), updated_at = now()
  WHERE order_id = p_order_id AND status = 'pending';
  UPDATE orders SET payment_status = 'failed' WHERE id = p_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────
-- Rate limiting functions
-- ────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.count_failed_attempts(p_identifier text, p_type text, p_window_minutes integer DEFAULT 15)
RETURNS integer AS $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM auth_attempts
  WHERE identifier = p_identifier AND attempt_type = p_type AND success = false
    AND created_at > now() - (p_window_minutes * interval '1 minute');
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.record_auth_attempt(p_identifier text, p_type text, p_success boolean DEFAULT false)
RETURNS void AS $$
BEGIN
  INSERT INTO auth_attempts (identifier, attempt_type, success) VALUES (p_identifier, p_type, p_success);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.clear_auth_attempts(p_identifier text, p_type text)
RETURNS void AS $$
BEGIN
  DELETE FROM auth_attempts WHERE identifier = p_identifier AND attempt_type = p_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────
-- Vendor earnings & payouts
-- ────────────────────────────────────────────────────────────────────
-- Credit each vendor the net amount (order line minus commission) whenever an item is ordered.
CREATE OR REPLACE FUNCTION public.credit_vendor_ledger()
RETURNS trigger AS $$
DECLARE v_vendor uuid; v_commission numeric;
BEGIN
  SELECT vendor_id INTO v_vendor FROM products WHERE id = NEW.product_id;
  IF v_vendor IS NOT NULL THEN
    SELECT COALESCE(commission_rate, 10) INTO v_commission FROM vendors WHERE id = v_vendor;
    INSERT INTO vendor_ledger (vendor_id, order_id, amount)
    VALUES (v_vendor, NEW.order_id, ROUND(NEW.price * NEW.quantity * (1 - v_commission / 100.0), 2));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_credit_vendor_ledger ON order_items;
CREATE TRIGGER trg_credit_vendor_ledger
  AFTER INSERT ON order_items
  FOR EACH ROW EXECUTE FUNCTION public.credit_vendor_ledger();

-- Available balance = earned earnings - already-requested payouts.
CREATE OR REPLACE FUNCTION public.get_vendor_balance(p_vendor_id uuid)
RETURNS numeric AS $$
DECLARE v_earned numeric; v_paid numeric;
BEGIN
  SELECT COALESCE(sum(amount), 0) INTO v_earned FROM vendor_ledger
  WHERE vendor_id = p_vendor_id AND status = 'earned';
  SELECT COALESCE(sum(amount), 0) INTO v_paid FROM vendor_payouts
  WHERE vendor_id = p_vendor_id AND status IN ('pending','processing','completed');
  RETURN v_earned - v_paid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.request_vendor_payout(p_vendor_id uuid, p_amount numeric, p_method text DEFAULT 'bank')
RETURNS text AS $$
DECLARE v_balance numeric;
BEGIN
  IF p_amount <= 0 THEN RETURN 'amount_must_be_positive'; END IF;
  v_balance := public.get_vendor_balance(p_vendor_id);
  IF p_amount > v_balance THEN RETURN 'insufficient_balance'; END IF;
  INSERT INTO vendor_payouts (vendor_id, amount, status, payment_method)
  VALUES (p_vendor_id, p_amount, 'pending', p_method);
  RETURN 'ok';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.process_vendor_payout(p_payout_id uuid, p_status text, p_reference text DEFAULT NULL)
RETURNS text AS $$
BEGIN
  IF p_status NOT IN ('processing','completed','failed') THEN RETURN 'invalid_status'; END IF;
  UPDATE vendor_payouts SET status = p_status,
    payment_reference = COALESCE(p_reference, payment_reference),
    processed_at = now()
  WHERE id = p_payout_id;
  IF p_status = 'completed' THEN
    UPDATE vendor_ledger SET status = 'paid'
    WHERE vendor_id = (SELECT vendor_id FROM vendor_payouts WHERE id = p_payout_id) AND status = 'earned';
  END IF;
  RETURN 'ok';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────
-- Grants
-- ────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.notify_user(uuid, text, text, text) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.decrement_stock(uuid, integer) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.increment_stock(uuid, integer) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.record_payment(uuid, text, numeric, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_payment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fail_payment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_failed_attempts(text, text, integer) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.record_auth_attempt(text, text, boolean) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.clear_auth_attempts(text, text) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_vendor_balance(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_vendor_payout(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.process_vendor_payout(uuid, text, text) TO authenticated;

-- ────────────────────────────────────────────────────────────────────
-- Storage buckets (best-effort; buckets can also be created with the
-- management API / scripts/setup-storage.mjs)
-- ────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('product-images', 'product-images', true)
  ON CONFLICT (id) DO NOTHING;
EXCEPTION WHEN insufficient_privilege OR undefined_table THEN NULL;
END $$;

DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('vendor-images', 'vendor-images', true)
  ON CONFLICT (id) DO NOTHING;
EXCEPTION WHEN insufficient_privilege OR undefined_table THEN NULL;
END $$;

-- Public read on the upload buckets (best-effort).
DO $$
BEGIN
  INSERT INTO storage.objects (bucket_id, name, owner, created_at, updated_at, last_accessed_at, metadata)
  SELECT 'product-images', '', auth.uid(), now(), now(), now(), '{"eTag":null,"size":0,"mimetype":"inode/directory","cacheControl":"3600","lastModified":null,"contentLength":0,"httpStatusCode":200}'
  WHERE NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'product-images' AND name = '');
EXCEPTION WHEN insufficient_privilege OR undefined_table THEN NULL;
END $$;
