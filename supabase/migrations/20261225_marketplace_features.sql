-- MudayHub Marketplace Feature Expansion Migration
-- Adds:
--   1. B2B Request for Quote (rfq_requests)
--   2. Public Product Q&A (product_questions)
--   3. Safe Public Order Lookup RPC (track_order_public) for guests

-- 1. B2B Request for Quote (RFQ)
CREATE TABLE IF NOT EXISTS public.rfq_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  vendor_id uuid REFERENCES public.vendors(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_name text NOT NULL,
  buyer_contact text NOT NULL,
  quantity integer NOT NULL CHECK (quantity >= 1),
  target_unit_price numeric,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'quoted', 'accepted', 'closed')),
  vendor_reply text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rfq_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit RFQ" ON public.rfq_requests;
CREATE POLICY "Anyone can submit RFQ"
  ON public.rfq_requests FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Buyers and admins read RFQs" ON public.rfq_requests;
CREATE POLICY "Buyers and admins read RFQs"
  ON public.rfq_requests FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.vendors v
      WHERE v.id = rfq_requests.vendor_id AND v.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- 2. Public Product Q&A
CREATE TABLE IF NOT EXISTS public.product_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  question text NOT NULL,
  answer text,
  answered_by text,
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_questions_product_id ON public.product_questions(product_id);

ALTER TABLE public.product_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read product questions" ON public.product_questions;
CREATE POLICY "Public read product questions"
  ON public.product_questions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users ask product questions" ON public.product_questions;
CREATE POLICY "Authenticated users ask product questions"
  ON public.product_questions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "Vendors and admins answer product questions" ON public.product_questions;
CREATE POLICY "Vendors and admins answer product questions"
  ON public.product_questions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products pr
      JOIN public.vendors v ON v.id = pr.vendor_id
      WHERE pr.id = product_questions.product_id AND v.user_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products pr
      JOIN public.vendors v ON v.id = pr.vendor_id
      WHERE pr.id = product_questions.product_id AND v.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- 3. Public Order Lookup RPC (matches order ID + exact phone without exposing other orders)
CREATE OR REPLACE FUNCTION public.track_order_public(
  p_order_ref text,
  p_contact text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order record;
  v_events jsonb;
BEGIN
  IF nullif(trim(p_order_ref), '') IS NULL OR nullif(trim(p_contact), '') IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id, status, payment_status, payment_method, total, phone, created_at
    INTO v_order
  FROM public.orders
  WHERE (
    id::text = trim(p_order_ref)
    OR lower(left(id::text, 8)) = lower(trim(p_order_ref))
  )
  AND (
    lower(coalesce(phone, '')) = lower(trim(p_contact))
    OR replace(coalesce(phone, ''), ' ', '') = replace(trim(p_contact), ' ', '')
  )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', ot.id,
      'status', ot.status,
      'note', ot.note,
      'created_at', ot.created_at
    ) ORDER BY ot.created_at ASC
  ), '[]'::jsonb)
    INTO v_events
  FROM public.order_tracking ot
  WHERE ot.order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'total', v_order.total,
    'created_at', v_order.created_at,
    'events', v_events
  );
END;
$$;

REVOKE ALL ON FUNCTION public.track_order_public(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order_public(text, text) TO anon, authenticated;
