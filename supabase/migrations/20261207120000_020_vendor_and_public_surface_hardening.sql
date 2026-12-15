-- Keep vendor onboarding available while preventing self-approval and
-- restricting public reads to storefront-safe fields. Apply after migration 019.

DROP POLICY IF EXISTS "vendors_select_public" ON public.vendors;

-- Public storefronts and product checks use the filtered view below; anonymous
-- clients do not need any direct access to the base vendor table.
REVOKE SELECT ON TABLE public.vendors FROM PUBLIC, anon;

-- Migration 011 added a default status before backfilling existing rows, which
-- could leave previously approved vendors marked pending. Align legacy state.
UPDATE public.vendors
SET status = 'approved'
WHERE is_approved IS TRUE AND status IS DISTINCT FROM 'approved';

CREATE OR REPLACE VIEW public.vendor_public_profiles
WITH (security_barrier = true)
AS
SELECT
  id,
  shop_name,
  shop_slug,
  description,
  logo_url,
  banner_url,
  location,
  city,
  is_approved,
  is_active,
  status,
  total_sales,
  total_orders,
  rating,
  review_count,
  created_at
FROM public.vendors
WHERE is_approved IS TRUE
  AND is_active IS TRUE
  AND status = 'approved';

REVOKE ALL ON public.vendor_public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.vendor_public_profiles TO anon, authenticated;

-- Authenticated buyers also need public products, but their base-table RLS
-- must not expose other vendors' private profile columns.
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT TO public
  USING (
    status = 'active'
    AND (vendor_id IS NULL OR EXISTS (
      SELECT 1 FROM public.vendor_public_profiles AS vendor
      WHERE vendor.id = products.vendor_id
    ))
  );

-- Do not expose variant details for drafts or products from inactive shops.
DROP POLICY IF EXISTS "variants_select_public" ON public.product_variants;
CREATE POLICY "variants_select_public" ON public.product_variants FOR SELECT TO public
  USING (EXISTS (
    SELECT 1 FROM public.products AS product
    WHERE product.id = product_variants.product_id
  ));

-- New vendor applications may be created as pending. Server-managed vendor
-- state and marketplace metrics are forced to safe defaults on insert and
-- cannot be changed by a vendor after approval.
DROP POLICY IF EXISTS "vendors_insert_pending_self" ON public.vendors;
CREATE POLICY "vendors_insert_pending_self" ON public.vendors FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND is_approved IS FALSE
    AND status = 'pending'
  );

CREATE OR REPLACE FUNCTION public.enforce_vendor_self_service_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- SQL migrations and service-role jobs have no end-user JWT. Admin actions
  -- are separately authorized through the admin_users table.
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
DROP TRIGGER IF EXISTS vendors_guard_self_service_fields ON public.vendors;
CREATE TRIGGER vendors_guard_self_service_fields
  BEFORE INSERT OR UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.enforce_vendor_self_service_fields();

-- One private row per buyer provides a database-backed hourly limit without
-- retaining inquiry text or an unbounded stream of event records.
CREATE TABLE IF NOT EXISTS public.vendor_inquiry_rate_limits (
  buyer_user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vendor_inquiry_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vendor_inquiry_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_vendor_inquiry(
  p_product_id uuid,
  p_contact text,
  p_message text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_buyer uuid := auth.uid();
  v_vendor_id uuid;
  v_vendor_user_id uuid;
  v_product_name text;
  v_recent_count integer;
BEGIN
  IF v_buyer IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;
  IF p_product_id IS NULL
    OR length(trim(coalesce(p_contact, ''))) < 3
    OR length(p_contact) > 254
    OR length(trim(coalesce(p_message, ''))) < 1
    OR length(p_message) > 2000 THEN
    RAISE EXCEPTION 'invalid_inquiry';
  END IF;

  SELECT vendor.id, vendor.user_id, product.name
  INTO v_vendor_id, v_vendor_user_id, v_product_name
  FROM public.products AS product
  JOIN public.vendors AS vendor ON vendor.id = product.vendor_id
  WHERE product.id = p_product_id
    AND product.status = 'active'
    AND product.stock > 0
    AND vendor.is_approved IS TRUE
    AND vendor.is_active IS TRUE
    AND vendor.status = 'approved'
    AND vendor.user_id <> v_buyer
  FOR UPDATE OF vendor;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'seller_unavailable';
  END IF;

  -- The conflict update serializes concurrent requests from the same buyer.
  INSERT INTO public.vendor_inquiry_rate_limits AS rate_limit
    (buyer_user_id, window_started_at, request_count, updated_at)
  VALUES (v_buyer, now(), 1, now())
  ON CONFLICT (buyer_user_id) DO UPDATE
  SET window_started_at = CASE
        WHEN rate_limit.window_started_at <= now() - interval '1 hour' THEN now()
        ELSE rate_limit.window_started_at
      END,
      request_count = CASE
        WHEN rate_limit.window_started_at <= now() - interval '1 hour' THEN 1
        ELSE rate_limit.request_count + 1
      END,
      updated_at = now()
  RETURNING request_count INTO v_recent_count;

  IF v_recent_count > 10 THEN
    RAISE EXCEPTION 'inquiry_rate_limited';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (
    v_vendor_user_id,
    'vendor_inquiry',
    left('Product inquiry: ' || coalesce(v_product_name, 'Product'), 200),
    left(trim(p_message) || E'\n\nBuyer contact: ' || trim(p_contact), 2400)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_vendor_inquiry(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_vendor_inquiry(uuid, text, text) TO authenticated;
