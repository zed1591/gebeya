-- Real, global site statistics (bypasses RLS) for the About page hero.
CREATE OR REPLACE FUNCTION public.get_site_stats()
RETURNS jsonb AS $$
DECLARE
  p integer; v integer; c integer;
BEGIN
  SELECT count(*) INTO p FROM products;
  SELECT count(*) INTO v FROM vendors WHERE is_approved = true;
  SELECT count(*) INTO c FROM auth.users;
  RETURN jsonb_build_object('products', p, 'vendors', v, 'customers', c);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_site_stats() TO anon, authenticated;
