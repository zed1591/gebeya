-- Commerce integrity fixes:
-- 1. Credit vendor sales/orders only once per confirmed/paid order (never at unpaid checkout)
--    and roll them back when cancelled/refunded.
-- 2. Allow buyers to cancel their own pending/failed unpaid orders and restore inventory.
-- 3. Provide a server-only cleanup function for abandoned pending mobile-money orders.

CREATE TABLE IF NOT EXISTS public.vendor_order_metrics (
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  sales_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (order_id, vendor_id)
);

ALTER TABLE public.vendor_order_metrics ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vendor_order_metrics FROM PUBLIC, anon, authenticated;

-- Rebuild vendor counters accurately from existing confirmed/paid non-cancelled orders.
DELETE FROM public.vendor_order_metrics;
INSERT INTO public.vendor_order_metrics (order_id, vendor_id, sales_amount)
SELECT
  o.id,
  p.vendor_id,
  ROUND(SUM(oi.price * oi.quantity), 2)
FROM public.orders o
JOIN public.order_items oi ON oi.order_id = o.id
JOIN public.products p ON p.id = oi.product_id
WHERE p.vendor_id IS NOT NULL
  AND o.status <> 'cancelled'
  AND (
    o.payment_status = 'completed'
    OR (o.payment_method = 'cod' AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered'))
  )
GROUP BY o.id, p.vendor_id
ON CONFLICT (order_id, vendor_id) DO NOTHING;

UPDATE public.vendors v
SET total_sales = COALESCE(m.total_sales, 0),
    total_orders = COALESCE(m.total_orders, 0),
    updated_at = now()
FROM (
  SELECT
    v2.id AS vendor_id,
    COALESCE(SUM(vom.sales_amount), 0) AS total_sales,
    COUNT(vom.order_id)::integer AS total_orders
  FROM public.vendors v2
  LEFT JOIN public.vendor_order_metrics vom ON vom.vendor_id = v2.id
  GROUP BY v2.id
) m
WHERE v.id = m.vendor_id;

-- Allow trusted internal order-metrics trigger updates on vendor totals even when
-- an authenticated user session triggers an order transition, while continuing
-- to block direct client edits to any server-managed vendor column.
CREATE OR REPLACE FUNCTION public.enforce_vendor_self_service_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_allow_metrics_only boolean :=
    TG_OP = 'UPDATE'
    AND pg_trigger_depth() > 1
    AND current_setting('gebeya.syncing_vendor_metrics', true) = 'on';
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.user_id := auth.uid();
    NEW.is_approved := false;
    NEW.status := 'pending';
    NEW.is_active := true;
    NEW.commission_rate := 10.00;
    NEW.total_sales := 0;
    NEW.total_orders := 0;
    NEW.rating := 0;
    NEW.review_count := 0;
    NEW.rejected_at := NULL;
    NEW.rejection_reason := NULL;
    NEW.created_at := now();
    NEW.updated_at := now();
  ELSIF v_allow_metrics_only THEN
    IF ROW(
      NEW.id,
      NEW.user_id,
      NEW.is_approved,
      NEW.is_active,
      NEW.status,
      NEW.commission_rate,
      NEW.rating,
      NEW.review_count,
      NEW.rejected_at,
      NEW.rejection_reason,
      NEW.created_at
    ) IS DISTINCT FROM ROW(
      OLD.id,
      OLD.user_id,
      OLD.is_approved,
      OLD.is_active,
      OLD.status,
      OLD.commission_rate,
      OLD.rating,
      OLD.review_count,
      OLD.rejected_at,
      OLD.rejection_reason,
      OLD.created_at
    ) THEN
      RAISE EXCEPTION 'vendor_managed_fields';
    END IF;
  ELSE
    IF ROW(
      NEW.id,
      NEW.user_id,
      NEW.is_approved,
      NEW.is_active,
      NEW.status,
      NEW.commission_rate,
      NEW.total_sales,
      NEW.total_orders,
      NEW.rating,
      NEW.review_count,
      NEW.rejected_at,
      NEW.rejection_reason,
      NEW.created_at
    ) IS DISTINCT FROM ROW(
      OLD.id,
      OLD.user_id,
      OLD.is_approved,
      OLD.is_active,
      OLD.status,
      OLD.commission_rate,
      OLD.total_sales,
      OLD.total_orders,
      OLD.rating,
      OLD.review_count,
      OLD.rejected_at,
      OLD.rejection_reason,
      OLD.created_at
    ) THEN
      RAISE EXCEPTION 'vendor_managed_fields';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_vendor_self_service_fields() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_vendor_order_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_should_count boolean;
  rec RECORD;
BEGIN
  v_should_count :=
    NEW.status <> 'cancelled'
    AND (
      NEW.payment_status = 'completed'
      OR (NEW.payment_method = 'cod' AND NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered'))
    );

  IF v_should_count THEN
    PERFORM set_config('gebeya.syncing_vendor_metrics', 'on', true);
    BEGIN
      FOR rec IN
        WITH inserted AS (
          INSERT INTO public.vendor_order_metrics (order_id, vendor_id, sales_amount)
          SELECT
            NEW.id,
            p.vendor_id,
            ROUND(SUM(oi.price * oi.quantity), 2)
          FROM public.order_items oi
          JOIN public.products p ON p.id = oi.product_id
          WHERE oi.order_id = NEW.id AND p.vendor_id IS NOT NULL
          GROUP BY p.vendor_id
          ON CONFLICT (order_id, vendor_id) DO NOTHING
          RETURNING vendor_id, sales_amount
        )
        SELECT vendor_id, sales_amount FROM inserted
      LOOP
        UPDATE public.vendors
        SET total_sales = COALESCE(total_sales, 0) + rec.sales_amount,
            total_orders = COALESCE(total_orders, 0) + 1,
            updated_at = now()
        WHERE id = rec.vendor_id;
      END LOOP;
      PERFORM set_config('gebeya.syncing_vendor_metrics', 'off', true);
    EXCEPTION WHEN OTHERS THEN
      PERFORM set_config('gebeya.syncing_vendor_metrics', 'off', true);
      RAISE;
    END;
  ELSIF NEW.status = 'cancelled' OR NEW.payment_status = 'refunded' THEN
    PERFORM set_config('gebeya.syncing_vendor_metrics', 'on', true);
    BEGIN
      FOR rec IN
        DELETE FROM public.vendor_order_metrics
        WHERE order_id = NEW.id
        RETURNING vendor_id, sales_amount
      LOOP
        UPDATE public.vendors
        SET total_sales = GREATEST(0, COALESCE(total_sales, 0) - rec.sales_amount),
            total_orders = GREATEST(0, COALESCE(total_orders, 0) - 1),
            updated_at = now()
        WHERE id = rec.vendor_id;
      END LOOP;
      PERFORM set_config('gebeya.syncing_vendor_metrics', 'off', true);
    EXCEPTION WHEN OTHERS THEN
      PERFORM set_config('gebeya.syncing_vendor_metrics', 'off', true);
      RAISE;
    END;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_vendor_order_metrics() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_sync_vendor_order_metrics ON public.orders;
CREATE TRIGGER trg_sync_vendor_order_metrics
  AFTER INSERT OR UPDATE OF status, payment_status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.sync_vendor_order_metrics();

-- Replace create_checkout_order without premature per-item vendor metric inflation.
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
  IF p_phone !~ '^([+]?251|0)[79][0-9]{8}$' THEN RAISE EXCEPTION 'invalid_phone'; END IF;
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

-- Allow authenticated buyers to cancel their own pending/failed unpaid orders and restore stock.
CREATE OR REPLACE FUNCTION public.cancel_unpaid_order(p_order_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RETURN 'authentication_required'; END IF;
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR v_order.user_id <> v_user THEN RETURN 'order_not_found'; END IF;
  IF v_order.status = 'cancelled' THEN RETURN 'already_cancelled'; END IF;
  IF v_order.status <> 'pending' OR v_order.payment_status NOT IN ('pending', 'failed') THEN
    RETURN 'order_cannot_be_cancelled';
  END IF;

  UPDATE public.orders
  SET status = 'cancelled',
      payment_status = CASE WHEN payment_status = 'pending' THEN 'failed' ELSE payment_status END
  WHERE id = v_order.id;

  UPDATE public.payments
  SET status = 'cancelled',
      updated_at = now()
  WHERE order_id = v_order.id AND status IN ('pending', 'processing', 'failed');

  INSERT INTO public.order_tracking (order_id, status, note)
  VALUES (v_order.id, 'cancelled', 'Unpaid order cancelled by buyer.');

  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_unpaid_order(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_unpaid_order(uuid) TO authenticated;

-- Release inventory from abandoned mobile-money orders via scheduled/service_role execution.
CREATE OR REPLACE FUNCTION public.expire_stale_pending_orders(p_older_than interval DEFAULT interval '30 minutes')
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_count integer := 0;
BEGIN
  FOR v_order IN
    SELECT id
    FROM public.orders
    WHERE payment_method IN ('telebirr', 'cbebirr', 'mpesa')
      AND status = 'pending'
      AND payment_status IN ('pending', 'failed')
      AND created_at < now() - p_older_than
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.orders
    SET status = 'cancelled',
        payment_status = 'failed'
    WHERE id = v_order.id;

    UPDATE public.payments
    SET status = 'cancelled',
        updated_at = now()
    WHERE order_id = v_order.id AND status IN ('pending', 'processing', 'failed');

    INSERT INTO public.order_tracking (order_id, status, note)
    VALUES (v_order.id, 'cancelled', 'Unpaid mobile money order expired automatically.');

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_pending_orders(interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_pending_orders(interval) TO service_role;
