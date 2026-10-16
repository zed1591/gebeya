-- Payment completion is a server-side action and can reconcile pending or
-- processing payment attempts only. Browser roles cannot execute these RPCs.
CREATE OR REPLACE FUNCTION public.complete_payment(
  p_order_id uuid,
  p_provider_ref text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_updated integer;
BEGIN
  UPDATE public.payments
  SET status = 'completed',
      provider_reference = COALESCE(p_provider_ref, provider_reference),
      updated_at = now()
  WHERE order_id = p_order_id AND status IN ('pending', 'processing');
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN RETURN; END IF;

  UPDATE public.orders SET payment_status = 'completed' WHERE id = p_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.fail_payment(
  p_order_id uuid,
  p_provider_ref text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_updated integer;
BEGIN
  UPDATE public.payments
  SET status = 'failed',
      provider_reference = COALESCE(p_provider_ref, provider_reference),
      updated_at = now()
  WHERE order_id = p_order_id AND status IN ('pending', 'processing');
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN RETURN; END IF;

  UPDATE public.orders SET payment_status = 'failed' WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_payment(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fail_payment(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_payment(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fail_payment(uuid, text) TO service_role;

-- Card checkout has no hosted processor in this release. Reject it at the
-- database boundary as well as omitting it from the customer checkout UI.
CREATE OR REPLACE FUNCTION public.reject_unavailable_card_payment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_method = 'card' THEN
    RAISE EXCEPTION 'payment_method_unavailable';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_unavailable_card_payment() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS reject_unavailable_card_payment ON public.orders;
CREATE TRIGGER reject_unavailable_card_payment
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.reject_unavailable_card_payment();
