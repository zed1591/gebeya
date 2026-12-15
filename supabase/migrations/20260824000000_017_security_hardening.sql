-- Security hardening: remove browser-side privilege escalation and make
-- checkout, payment amounts, stock and coupon redemption server-authoritative.
-- Apply after migrations 001–016.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid() AND role = 'super_admin')
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- One order is created from the caller's current cart in a single transaction.
-- Client supplied unit_price, total and discount values are deliberately ignored.
CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_shipping_address text,
  p_city text,
  p_phone text,
  p_payment_method text,
  p_coupon_code text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_cart cart_items%ROWTYPE;
  v_product products%ROWTYPE;
  v_variant product_variants%ROWTYPE;
  v_coupon coupons%ROWTYPE;
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_delivery numeric(12,2);
  v_total numeric(12,2);
  v_price numeric(12,2);
  v_order_id uuid;
  v_reference text;
  v_payment_status text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  IF length(trim(coalesce(p_shipping_address, ''))) < 10 OR length(p_shipping_address) > 500 THEN
    RAISE EXCEPTION 'invalid_shipping_address';
  END IF;
  IF length(trim(coalesce(p_city, ''))) < 2 OR length(p_city) > 100 THEN RAISE EXCEPTION 'invalid_city'; END IF;
  IF p_phone !~ '^([+]251|0)9[0-9]{8}$' THEN RAISE EXCEPTION 'invalid_phone'; END IF;
  IF p_payment_method NOT IN ('telebirr', 'cbebirr', 'mpesa', 'cod', 'card') THEN
    RAISE EXCEPTION 'invalid_payment_method';
  END IF;

  -- Lock product (and variant, when selected) rows while calculating the order.
  FOR v_cart IN SELECT * FROM cart_items WHERE user_id = v_user ORDER BY created_at FOR UPDATE LOOP
    IF v_cart.quantity IS NULL OR v_cart.quantity < 1 OR v_cart.quantity > 100 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
    SELECT * INTO v_product FROM products WHERE id = v_cart.product_id FOR UPDATE;
    IF NOT FOUND OR v_product.stock < v_cart.quantity THEN RAISE EXCEPTION 'insufficient_stock'; END IF;

    v_price := v_product.price;
    IF nullif(trim(v_cart.variant_label), '') IS NOT NULL THEN
      SELECT * INTO v_variant FROM product_variants
      WHERE product_id = v_cart.product_id
        AND (name || ': ' || value) = v_cart.variant_label
      FOR UPDATE;
      IF NOT FOUND OR v_variant.stock < v_cart.quantity THEN RAISE EXCEPTION 'invalid_or_unavailable_variant'; END IF;
      v_price := v_price + v_variant.price_delta;
    END IF;
    IF v_price < 0 THEN RAISE EXCEPTION 'invalid_product_price'; END IF;
    v_subtotal := v_subtotal + ROUND(v_price * v_cart.quantity, 2);
  END LOOP;

  IF v_subtotal = 0 THEN RAISE EXCEPTION 'cart_is_empty'; END IF;

  IF nullif(trim(coalesce(p_coupon_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_coupon FROM coupons WHERE lower(code) = lower(trim(p_coupon_code)) FOR UPDATE;
    IF NOT FOUND OR NOT v_coupon.active
      OR (v_coupon.starts_at IS NOT NULL AND now() < v_coupon.starts_at)
      OR (v_coupon.expires_at IS NOT NULL AND now() > v_coupon.expires_at)
      OR (v_coupon.min_order > v_subtotal)
      OR (v_coupon.usage_limit IS NOT NULL AND v_coupon.times_used >= v_coupon.usage_limit) THEN
      RAISE EXCEPTION 'invalid_coupon';
    END IF;
    IF v_coupon.discount_type = 'percent' THEN
      v_discount := ROUND(v_subtotal * v_coupon.discount_value / 100.0, 2);
      IF v_coupon.max_discount IS NOT NULL THEN v_discount := LEAST(v_discount, v_coupon.max_discount); END IF;
    ELSE
      v_discount := LEAST(v_coupon.discount_value, v_subtotal);
    END IF;
  END IF;

  v_delivery := CASE WHEN v_subtotal - v_discount >= 2000 THEN 0 ELSE 150 END;
  v_total := ROUND(v_subtotal - v_discount + v_delivery, 2);
  v_payment_status := CASE WHEN p_payment_method = 'cod' THEN 'cod' ELSE 'pending' END;
  v_reference := CASE p_payment_method
    WHEN 'telebirr' THEN 'TEL-' WHEN 'cbebirr' THEN 'CBE-' WHEN 'mpesa' THEN 'MPE-'
    WHEN 'card' THEN 'CRD-' ELSE 'COD-'
  END || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  INSERT INTO orders (user_id, total, subtotal, discount, coupon_code, status, shipping_address, city, phone, payment_method, payment_status)
  VALUES (v_user, v_total, v_subtotal, v_discount, nullif(trim(p_coupon_code), ''), 'pending', trim(p_shipping_address), trim(p_city), p_phone, p_payment_method, v_payment_status)
  RETURNING id INTO v_order_id;

  FOR v_cart IN SELECT * FROM cart_items WHERE user_id = v_user ORDER BY created_at LOOP
    SELECT * INTO v_product FROM products WHERE id = v_cart.product_id FOR UPDATE;
    v_price := v_product.price;
    UPDATE products SET stock = stock - v_cart.quantity WHERE id = v_product.id;

    IF nullif(trim(v_cart.variant_label), '') IS NOT NULL THEN
      SELECT * INTO v_variant FROM product_variants
      WHERE product_id = v_cart.product_id AND (name || ': ' || value) = v_cart.variant_label FOR UPDATE;
      v_price := v_price + v_variant.price_delta;
      UPDATE product_variants SET stock = stock - v_cart.quantity WHERE id = v_variant.id;
    END IF;

    INSERT INTO order_items (order_id, product_id, quantity, price, variant_label, unit_price)
    VALUES (v_order_id, v_cart.product_id, v_cart.quantity, v_price, nullif(trim(v_cart.variant_label), ''), v_price);
    INSERT INTO inventory_history (product_id, change, reason, remaining_stock)
    SELECT v_product.id, -v_cart.quantity, 'order', stock FROM products WHERE id = v_product.id;
    IF v_product.vendor_id IS NOT NULL THEN
      UPDATE vendors
      SET total_sales = COALESCE(total_sales, 0) + ROUND(v_price * v_cart.quantity, 2),
          total_orders = COALESCE(total_orders, 0) + 1,
          updated_at = now()
      WHERE id = v_product.vendor_id;
    END IF;
  END LOOP;

  INSERT INTO order_tracking (order_id, status, note) VALUES (v_order_id, 'pending', 'Order placed');
  INSERT INTO payments (order_id, user_id, method, amount, status, provider_reference, metadata)
  VALUES (v_order_id, v_user, p_payment_method, v_total, 'pending', v_reference, jsonb_build_object('delivery_fee', v_delivery));
  IF v_coupon.id IS NOT NULL THEN UPDATE coupons SET times_used = times_used + 1 WHERE id = v_coupon.id; END IF;
  DELETE FROM cart_items WHERE user_id = v_user;

  RETURN jsonb_build_object('order_id', v_order_id, 'total', v_total, 'payment_status', v_payment_status, 'provider_reference', v_reference);
END;
$$;

REVOKE ALL ON FUNCTION public.create_checkout_order(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_checkout_order(text, text, text, text, text) TO authenticated;

-- Never let a customer or anonymous caller manufacture payment completion,
-- adjust inventory, redeem coupons, or write arbitrary notifications.
REVOKE ALL ON FUNCTION public.notify_user(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decrement_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_payment(uuid, text, numeric, text, text, jsonb) FROM PUBLIC, authenticated;
REVOKE ALL ON FUNCTION public.complete_payment(uuid, text) FROM PUBLIC, authenticated;
REVOKE ALL ON FUNCTION public.fail_payment(uuid, text) FROM PUBLIC, authenticated;
REVOKE ALL ON FUNCTION public.increment_coupon_usage(text) FROM PUBLIC, authenticated;
REVOKE ALL ON FUNCTION public.count_failed_attempts(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_auth_attempt(text, text, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.clear_auth_attempts(text, text) FROM PUBLIC, anon, authenticated;

-- Orders, line items, refunds and payout requests are financial records. They
-- may only be created through the checked RPCs above, not through PostgREST.
DROP POLICY IF EXISTS "orders_insert_own" ON orders;
DROP POLICY IF EXISTS "orders_update_own" ON orders;
DROP POLICY IF EXISTS "order_items_insert_own" ON order_items;
DROP POLICY IF EXISTS "payments_insert_own" ON payments;
DROP POLICY IF EXISTS "refunds_insert_own" ON refund_requests;
DROP POLICY IF EXISTS "vendor_payouts_own" ON vendor_payouts;
CREATE POLICY "vendor_payouts_select_own" ON vendor_payouts FOR SELECT TO authenticated
  USING (vendor_id IN (SELECT id FROM vendors WHERE user_id = auth.uid()));

-- Operational staff can add tracking updates; customers remain read-only.
DROP POLICY IF EXISTS "tracking_admin_all" ON order_tracking;
CREATE POLICY "tracking_admin_all" ON order_tracking FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Only super-admins may alter membership of the administrative role.
DROP POLICY IF EXISTS "admins_insert" ON admin_users;
DROP POLICY IF EXISTS "admins_update" ON admin_users;
DROP POLICY IF EXISTS "admins_delete" ON admin_users;
DROP POLICY IF EXISTS "super_admins_manage_admins" ON admin_users;
CREATE POLICY "super_admins_manage_admins" ON admin_users FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Payout and admin functions need an authorization check inside the definer
-- function; RLS is otherwise bypassed by the function owner.
CREATE OR REPLACE FUNCTION public.get_vendor_balance(p_vendor_id uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_earned numeric; v_paid numeric;
BEGIN
  IF NOT (public.is_admin() OR EXISTS (SELECT 1 FROM vendors WHERE id = p_vendor_id AND user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  SELECT COALESCE(sum(amount), 0) INTO v_earned FROM vendor_ledger WHERE vendor_id = p_vendor_id AND status = 'earned';
  SELECT COALESCE(sum(amount), 0) INTO v_paid FROM vendor_payouts
    WHERE vendor_id = p_vendor_id AND status IN ('pending', 'processing', 'completed');
  RETURN GREATEST(v_earned - v_paid, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.request_vendor_payout(p_vendor_id uuid, p_amount numeric, p_method text DEFAULT 'bank')
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_balance numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vendors WHERE id = p_vendor_id AND user_id = auth.uid() AND is_approved = true) THEN RETURN 'not_authorized'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 10000000 THEN RETURN 'amount_must_be_positive'; END IF;
  IF length(trim(coalesce(p_method, ''))) = 0 OR length(p_method) > 40 THEN RETURN 'invalid_method'; END IF;
  PERFORM 1 FROM vendors WHERE id = p_vendor_id FOR UPDATE;
  v_balance := public.get_vendor_balance(p_vendor_id);
  IF p_amount > v_balance THEN RETURN 'insufficient_balance'; END IF;
  INSERT INTO vendor_payouts (vendor_id, amount, status, payment_method) VALUES (p_vendor_id, p_amount, 'pending', trim(p_method));
  RETURN 'ok';
END;
$$;

CREATE OR REPLACE FUNCTION public.process_vendor_payout(p_payout_id uuid, p_status text, p_reference text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN RETURN 'not_authorized'; END IF;
  IF p_status NOT IN ('processing', 'completed', 'failed') THEN RETURN 'invalid_status'; END IF;
  UPDATE vendor_payouts SET status = p_status, payment_reference = NULLIF(trim(p_reference), ''), processed_at = now()
  WHERE id = p_payout_id AND status IN ('pending', 'processing');
  IF NOT FOUND THEN RETURN 'not_found_or_finalized'; END IF;
  RETURN 'ok';
END;
$$;

CREATE OR REPLACE FUNCTION public.process_refund(p_refund_id uuid, p_status text, p_admin_note text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_refund refund_requests%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN RETURN 'not_authorized'; END IF;
  IF p_status NOT IN ('approved', 'rejected', 'refunded') THEN RETURN 'invalid_status'; END IF;
  SELECT * INTO v_refund FROM refund_requests WHERE id = p_refund_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF v_refund.status IN ('rejected', 'refunded') THEN RETURN 'already_finalized'; END IF;
  UPDATE refund_requests SET status = p_status, admin_note = left(nullif(trim(p_admin_note), ''), 2000), reviewed_by = auth.uid(), reviewed_at = now()
  WHERE id = p_refund_id;
  IF p_status = 'refunded' THEN
    UPDATE payments SET status = 'refunded', updated_at = now() WHERE order_id = v_refund.order_id AND status = 'completed';
    UPDATE orders SET payment_status = 'refunded', status = 'cancelled' WHERE id = v_refund.order_id;
  END IF;
  RETURN 'ok';
END;
$$;

CREATE OR REPLACE FUNCTION public.reply_support_ticket(p_ticket_id uuid, p_reply text, p_status text DEFAULT 'resolved')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF p_status NOT IN ('open', 'pending', 'resolved', 'closed') OR length(trim(coalesce(p_reply, ''))) = 0 OR length(p_reply) > 5000 THEN
    RAISE EXCEPTION 'invalid_ticket_reply';
  END IF;
  UPDATE support_tickets SET admin_reply = trim(p_reply), status = p_status, replied_by = auth.uid(), updated_at = now() WHERE id = p_ticket_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_audit(p_admin_user_id uuid, p_action text, p_entity text, p_entity_id uuid, p_details jsonb DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() OR p_admin_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF length(trim(coalesce(p_action, ''))) = 0 OR length(p_action) > 100 OR length(trim(coalesce(p_entity, ''))) = 0 OR length(p_entity) > 100 THEN
    RAISE EXCEPTION 'invalid_audit_entry';
  END IF;
  INSERT INTO audit_logs (admin_user_id, action, entity, entity_id, details)
  VALUES (auth.uid(), trim(p_action), trim(p_entity), p_entity_id, p_details);
END;
$$;

REVOKE ALL ON FUNCTION public.get_vendor_balance(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.request_vendor_payout(uuid, numeric, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_vendor_payout(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_refund(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reply_support_ticket(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.log_audit(uuid, text, text, uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_vendor_balance(uuid), public.request_vendor_payout(uuid, numeric, text),
  public.process_vendor_payout(uuid, text, text), public.process_refund(uuid, text, text),
  public.reply_support_ticket(uuid, text, text), public.log_audit(uuid, text, text, uuid, jsonb) TO authenticated;

-- Repair the old "mark every ledger entry paid" behaviour. Completed payouts
-- are already deducted in get_vendor_balance, so ledger rows must remain earned.
UPDATE vendor_ledger SET status = 'earned' WHERE status = 'paid';

-- Earnings become withdrawable only after delivery, rather than when an
-- uncollected order line is inserted. One aggregate entry is kept per vendor
-- and order so retried status updates cannot duplicate a payout balance.
DROP TRIGGER IF EXISTS trg_credit_vendor_ledger ON order_items;
WITH aggregated AS (
  SELECT vendor_id, order_id, min(id::text)::uuid AS keep_id, sum(amount) AS total_amount
  FROM vendor_ledger
  WHERE order_id IS NOT NULL
  GROUP BY vendor_id, order_id
  HAVING count(*) > 1
)
UPDATE vendor_ledger ledger SET amount = aggregated.total_amount
FROM aggregated WHERE ledger.id = aggregated.keep_id;
WITH aggregated AS (
  SELECT vendor_id, order_id, min(id::text)::uuid AS keep_id
  FROM vendor_ledger
  WHERE order_id IS NOT NULL
  GROUP BY vendor_id, order_id
  HAVING count(*) > 1
)
DELETE FROM vendor_ledger ledger USING aggregated
WHERE ledger.vendor_id = aggregated.vendor_id
  AND ledger.order_id = aggregated.order_id
  AND ledger.id <> aggregated.keep_id;
CREATE UNIQUE INDEX IF NOT EXISTS idx_vendor_ledger_vendor_order ON vendor_ledger(vendor_id, order_id)
  WHERE order_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.release_vendor_earnings_on_delivery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'delivered' AND OLD.status IS DISTINCT FROM 'delivered' THEN
    INSERT INTO vendor_ledger (vendor_id, order_id, amount, status)
    SELECT p.vendor_id, NEW.id,
           ROUND(SUM(oi.price * oi.quantity * (1 - COALESCE(v.commission_rate, 10) / 100.0)), 2),
           'earned'
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    JOIN vendors v ON v.id = p.vendor_id
    WHERE oi.order_id = NEW.id AND p.vendor_id IS NOT NULL
    GROUP BY p.vendor_id
    ON CONFLICT (vendor_id, order_id) WHERE order_id IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_release_vendor_earnings_on_delivery ON orders;
CREATE TRIGGER trg_release_vendor_earnings_on_delivery
  AFTER UPDATE OF status ON orders
  FOR EACH ROW EXECUTE FUNCTION public.release_vendor_earnings_on_delivery();

-- Storage uploads are restricted to a caller-owned prefix. Existing public
-- read access remains intentional for product and shop imagery.
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "product_images_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "vendor_images_authenticated_insert" ON storage.objects;
CREATE POLICY "product_images_authenticated_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND name LIKE auth.uid()::text || '/%');
CREATE POLICY "vendor_images_authenticated_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vendor-images' AND name LIKE auth.uid()::text || '/%');
CREATE POLICY "product_images_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND name LIKE auth.uid()::text || '/%')
  WITH CHECK (bucket_id = 'product-images' AND name LIKE auth.uid()::text || '/%');
CREATE POLICY "vendor_images_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vendor-images' AND name LIKE auth.uid()::text || '/%')
  WITH CHECK (bucket_id = 'vendor-images' AND name LIKE auth.uid()::text || '/%');
CREATE POLICY "product_images_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND name LIKE auth.uid()::text || '/%');
CREATE POLICY "vendor_images_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vendor-images' AND name LIKE auth.uid()::text || '/%');

-- Support multiple selected variants of the same product in one cart.
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_product_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_product_variant
  ON cart_items (user_id, product_id, COALESCE(variant_label, ''));
