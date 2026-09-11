-- Marketplace features: coupons/promo codes, refunds/returns,
-- admin audit logging, and low-stock tracking support.
-- (Builds on top of migration 012.)

-- ────────────────────────────────────────────────────────────────────
-- 1. Coupons / promo codes
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percent'
    CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_order NUMERIC(12,2) NOT NULL DEFAULT 0,
  max_discount NUMERIC(12,2),
  active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  usage_limit INTEGER,
  times_used INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(active);

-- ────────────────────────────────────────────────────────────────────
-- 2. Refund / return requests
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'approved', 'rejected', 'refunded')),
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  admin_note TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_refund_requests_order ON refund_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_refund_requests_user ON refund_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_refund_requests_status ON refund_requests(status);

-- ────────────────────────────────────────────────────────────────────
-- 3. Admin audit log
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin ON audit_logs(admin_user_id);

-- ────────────────────────────────────────────────────────────────────
-- 4. Order columns for discounts / invoices
-- ────────────────────────────────────────────────────────────────────
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;

-- Low-stock threshold per product (0 = use global default of 5).
ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5;

-- ────────────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────────────
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Coupons: admins manage everything; anyone authenticated can read active
-- coupons (so the client can validate a code at checkout).
CREATE POLICY "coupons_admin_all" ON coupons FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);
CREATE POLICY "coupons_select_active" ON coupons FOR SELECT TO authenticated USING (active = true);

-- Refunds: a customer manages their own requests; vendors can see requests
-- that involve their orders; admins manage all.
CREATE POLICY "refunds_select_own" ON refund_requests FOR SELECT TO authenticated USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    JOIN vendors v ON v.id = p.vendor_id
    WHERE oi.order_id = refund_requests.order_id AND v.user_id = auth.uid()
  )
);
CREATE POLICY "refunds_insert_own" ON refund_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "refunds_admin_all" ON refund_requests FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

-- Audit logs: admins only.
CREATE POLICY "audit_admin_all" ON audit_logs FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

-- ────────────────────────────────────────────────────────────────────
-- Helpers (SECURITY DEFINER)
-- ────────────────────────────────────────────────────────────────────
-- Validate a coupon code for a given order subtotal. Returns a JSON object
-- with the normalized discount, or NULL when the code is invalid/unusable.
CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text, p_subtotal numeric)
RETURNS jsonb AS $$
DECLARE v_coupon coupons%ROWTYPE; v_discount numeric;
BEGIN
  SELECT * INTO v_coupon FROM coupons WHERE lower(code) = lower(trim(p_code));
  IF NOT FOUND OR NOT v_coupon.active THEN RETURN NULL; END IF;
  IF v_coupon.starts_at IS NOT NULL AND now() < v_coupon.starts_at THEN RETURN NULL; END IF;
  IF v_coupon.expires_at IS NOT NULL AND now() > v_coupon.expires_at THEN RETURN NULL; END IF;
  IF v_coupon.min_order > 0 AND p_subtotal < v_coupon.min_order THEN RETURN NULL; END IF;
  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.times_used >= v_coupon.usage_limit THEN RETURN NULL; END IF;

  IF v_coupon.discount_type = 'percent' THEN
    v_discount := ROUND(p_subtotal * (v_coupon.discount_value / 100.0), 2);
    IF v_coupon.max_discount IS NOT NULL THEN
      v_discount := LEAST(v_discount, v_coupon.max_discount);
    END IF;
  ELSE
    v_discount := LEAST(v_coupon.discount_value, p_subtotal);
  END IF;

  RETURN jsonb_build_object(
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'discount', v_discount
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.increment_coupon_usage(p_code text)
RETURNS void AS $$
BEGIN
  UPDATE coupons SET times_used = times_used + 1 WHERE lower(code) = lower(trim(p_code));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a refund request; only allowed while the order is delivered.
CREATE OR REPLACE FUNCTION public.create_refund_request(
  p_order_id uuid, p_reason text, p_amount numeric DEFAULT 0
) RETURNS uuid AS $$
DECLARE v_user uuid; v_order orders%ROWTYPE; v_id uuid;
BEGIN
  SELECT user_id INTO v_user FROM orders WHERE id = p_order_id;
  IF v_user IS NULL OR v_user <> auth.uid() THEN
    RAISE EXCEPTION 'not_found';
  END IF;
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  IF v_order.status NOT IN ('delivered', 'shipped') THEN
    RAISE EXCEPTION 'not_eligible';
  END IF;
  INSERT INTO refund_requests (order_id, user_id, reason, amount, status)
  VALUES (p_order_id, v_user, p_reason, COALESCE(p_amount, v_order.total), 'requested')
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.process_refund(
  p_refund_id uuid, p_status text, p_admin_note text DEFAULT NULL
) RETURNS text AS $$
DECLARE v_refund refund_requests%ROWTYPE;
BEGIN
  IF p_status NOT IN ('approved', 'rejected', 'refunded') THEN RETURN 'invalid_status'; END IF;
  SELECT * INTO v_refund FROM refund_requests WHERE id = p_refund_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;

  UPDATE refund_requests
  SET status = p_status,
      admin_note = COALESCE(p_admin_note, admin_note),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = p_refund_id;

  IF p_status = 'refunded' THEN
    -- Mark the related payment as refunded and the order cancelled.
    UPDATE payments SET status = 'refunded', updated_at = now()
    WHERE order_id = v_refund.order_id AND status = 'completed';
    UPDATE orders SET payment_status = 'refunded', status = 'cancelled'
    WHERE id = v_refund.order_id;
  END IF;
  RETURN 'ok';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record an admin action. Called from client with the active admin's id.
CREATE OR REPLACE FUNCTION public.log_audit(
  p_admin_user_id uuid, p_action text, p_entity text, p_entity_id uuid, p_details jsonb DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO audit_logs (admin_user_id, action, entity, entity_id, details)
  VALUES (p_admin_user_id, p_action, p_entity, p_entity_id, p_details);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────
-- Grants
-- ────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_coupon_usage(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_refund_request(uuid, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.process_refund(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_audit(uuid, text, text, uuid, jsonb) TO authenticated;
GRANT ALL ON TABLE coupons TO authenticated;
GRANT ALL ON TABLE refund_requests TO authenticated;
GRANT ALL ON TABLE audit_logs TO authenticated;
